const { randomUUID } = require('node:crypto');

function createMemoryStore(loadTs) {
  const { normalizeHandle } = loadTs('src/lib/handles.ts');
  const { validateProfile } = loadTs('src/lib/validation/profile.ts');
  const { FLAGSHIP_PROFILES } = loadTs('src/lib/mockData.ts');
  const { HttpError } = loadTs('src/lib/server/http.ts');
  const { publicProfileDocument } = loadTs('src/lib/server/publicProjection.ts');
  const { presentPlan, assertFreeProfileChange, retainFreePaidFields } = loadTs('src/lib/server/entitlements.ts');
  const FLAGSHIP_USERNAMES = new Set(Object.values(FLAGSHIP_PROFILES).map((p) => p.username.toLowerCase()));

  const profiles = new Map();
  const proUsernames = new Set();
  const leads = [];
  const publishedAssets = new Set();
  const storage = new Map();

  function memoryProfileIsPro(handle) {
    const username = normalizeHandle(handle);
    return Boolean(username && proUsernames.has(username));
  }

  function storedProfile(value) {
    if (typeof value !== 'string') return null;
    try { return validateProfile(JSON.parse(value)); }
    catch { return null; }
  }

  function editorPayload(row, owner, raw) {
    const owns = row.owner === owner;
    const profile = storedProfile(raw);
    return {
      profile: profile ? presentPlan(profile) : null,
      revision: owns ? Number(row.revision) : 0,
      published: Boolean(row.published),
      isPublishedVersion: typeof row.published === 'string' && raw === row.published,
      canEdit: owns,
    };
  }

  function assertSingleFreePublication(owner, username, previousUsername, publishingNew, pro) {
    if (pro || !publishingNew) return;
    for (const [handle, row] of profiles) {
      if (row.owner === owner && row.published && handle !== username && handle !== (previousUsername || username)) {
        throw new HttpError(403, 'Your account already has a published Free profile. Upgrade this profile to publish it.');
      }
    }
  }

  function syncPublishedAssets(username, publishedProfile) {
    for (const key of [...publishedAssets]) {
      if (key.startsWith(username + ':')) publishedAssets.delete(key);
    }
    if (!publishedProfile) return;
    const avatar = publishedProfile.avatarUrl || '';
    const match = /\/api\/assets\/([a-f0-9-]{36})/i.exec(avatar);
    if (match) publishedAssets.add(`${username}:${match[1].toLowerCase()}`);
  }

  const profilesApi = {
    getPublishedProfile(handle) {
      const username = normalizeHandle(handle);
      if (!username) return null;
      const row = profiles.get(username);
      if (row?.published) {
        const published = storedProfile(row.published);
        return published ? publicProfileDocument(presentPlan(published)) : null;
      }
      const flagship = Object.values(FLAGSHIP_PROFILES).find((p) => p.username.toLowerCase() === username);
      return flagship ? publicProfileDocument(presentPlan(flagship)) : null;
    },
    listPublishedHandles(limit) {
      const capped = Math.min(Math.max(1, limit), 5000);
      return [...profiles.entries()]
        .filter(([, row]) => row.published)
        .sort((a, b) => String(b[1].updatedAt).localeCompare(String(a[1].updatedAt)))
        .slice(0, capped)
        .map(([username, row]) => ({ username, updatedAt: row.updatedAt }))
        .filter((row) => !FLAGSHIP_USERNAMES.has(row.username.toLowerCase()));
    },
    getEditorProfile(handle, owner) {
      const username = handle ? normalizeHandle(handle) : null;
      if (handle && !username) throw new HttpError(400, 'Choose a valid profile handle.');
      if (username) {
        const row = profiles.get(username);
        if (!row) return { profile: null, revision: 0, published: false, isPublishedVersion: false, canEdit: true };
        return editorPayload(row, owner, row.owner === owner ? row.draft : row.published);
      }
      let latest;
      for (const row of profiles.values()) {
        if (row.owner !== owner) continue;
        if (!latest || row.updatedAt > latest.updatedAt) latest = row;
      }
      if (!latest) return { profile: null, revision: 0, published: false, isPublishedVersion: false, canEdit: true };
      return editorPayload(latest, owner, latest.draft);
    },
    saveEditorProfile(profile, owner, publish, revision) {
      let clean = { ...validateProfile(profile), planStatus: 'free', isVerified: false };
      const target = profiles.get(clean.username);
      if (target && target.owner !== owner) throw new HttpError(403, 'This handle belongs to another creator. Choose a different handle.');
      const targetDraft = target ? storedProfile(target.draft) : null;
      if (target && !targetDraft) throw new HttpError(409, 'This profile could not be read. Reload before saving again.');
      if (targetDraft && targetDraft.id !== clean.id) throw new HttpError(409, 'This handle already has a page. Open that profile or choose another handle.');
      let previous = target;
      let previousUsername = target ? clean.username : null;
      if (!previous) {
        for (const [handle, row] of profiles) {
          if (row.owner === owner && storedProfile(row.draft)?.id === clean.id) {
            previous = row;
            previousUsername = handle;
            break;
          }
        }
      }
      const previousDraft = previous ? storedProfile(previous.draft) : null;
      if (previous && !previousDraft) throw new HttpError(409, 'This profile could not be read. Reload before saving again.');
      if (previous && Number(previous.revision) !== revision) throw new HttpError(409, 'This profile changed in another tab. Reload before saving again.');
      const pro = memoryProfileIsPro(clean.username) || Boolean(previousUsername && memoryProfileIsPro(previousUsername));
      // Parity scenarios use asFreeProfile (forced free); proUsernames stays empty unless a pro case is added later.
      clean = retainFreePaidFields(previousDraft, clean, pro);
      assertFreeProfileChange(previousDraft, clean, pro);
      assertSingleFreePublication(owner, clean.username, previousUsername, publish && !previous?.published, pro);
      const nextRevision = previous ? Number(previous.revision) + 1 : 1;
      const serialized = JSON.stringify(clean);
      const publishedDocument = previous?.published ? storedProfile(previous.published) : null;
      const existingPublication = publishedDocument ? { ...publishedDocument, username: clean.username } : null;
      const published = publish ? serialized : existingPublication ? JSON.stringify(existingPublication) : null;
      const updatedAt = new Date().toISOString();
      profiles.set(clean.username, { owner, draft: serialized, published, revision: nextRevision, updatedAt });
      if (previousUsername && previousUsername !== clean.username && profiles.get(previousUsername)?.owner === owner) {
        for (let index = leads.length - 1; index >= 0; index--) {
          if (leads[index].username === previousUsername) leads[index] = { ...leads[index], username: clean.username };
        }
        profiles.delete(previousUsername);
      }
      syncPublishedAssets(clean.username, published ? clean : null);
      if (previousUsername && previousUsername !== clean.username) syncPublishedAssets(previousUsername, null);
      return {
        profile: presentPlan(clean), revision: nextRevision, published: Boolean(published),
        isPublishedVersion: serialized === published, canEdit: true,
      };
    },
    isUsernameAvailable(handle, owner, profileId) {
      const username = normalizeHandle(handle);
      if (!username) return false;
      const row = profiles.get(username);
      if (row) {
        if (row.owner === owner && storedProfile(row.draft)?.id === profileId) return true;
        return false;
      }
      if (FLAGSHIP_USERNAMES.has(username.toLowerCase())) return false;
      return !this.getPublishedProfile(username);
    },
  };

  const subscribersApi = {
    async captureSubscriber(handle, address) {
      const username = normalizeHandle(handle);
      const email = address.trim().toLowerCase();
      if (!username || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new HttpError(400, 'Enter a valid email address.');
      }
      const row = profiles.get(username);
      if (!row?.published) throw new HttpError(404, 'This preview is not collecting subscribers yet.');
      if (leads.some((lead) => lead.username === username && lead.email === email)) return;
      if (leads.filter((lead) => lead.username === username).length >= 25) {
        throw new HttpError(403, 'This Free profile has reached its subscriber limit.');
      }
      leads.push({ id: randomUUID(), username, email, capturedAt: new Date().toISOString() });
    },
    async readSubscribers(handle, owner) {
      const username = normalizeHandle(handle);
      if (!username) throw new HttpError(400, 'Choose a valid profile.');
      const row = profiles.get(username);
      if (!row || row.owner !== owner) throw new HttpError(403, 'Only the profile owner can export subscribers.');
      return leads.filter((lead) => lead.username === username)
        .sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))
        .map((lead) => ({ id: lead.id, username: lead.username, email: lead.email, capturedAt: lead.capturedAt }));
    },
  };

  return { profiles, profilesApi, subscribersApi, leads, publishedAssets, storage, normalizeHandle, HttpError, randomUUID, syncPublishedAssets };
}

module.exports = { createMemoryStore };
