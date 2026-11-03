import { isRecord } from '@/lib/handles';
import { validateProfile } from '@/lib/validation/profile';
import { normalizeHandle } from '@/lib/handles';
import { apiError, assertSameOrigin, clientAddress, HttpError, ownerSession, privateJson, readJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { getEditorProfile, isUsernameAvailable, saveEditorProfile } from '@/lib/server/profiles';
import { requestOwner } from '@/lib/auth/identity';
import { countFirstPublish, wasAlreadyPublished } from '@/lib/server/publishFunnel';
import { assertWritesEnabled, dataBackend } from '@/lib/server/config';
import { requestStudioWriterVersion, studioWriterRejection } from '@/lib/server/studioWriter';
import { assertLayoutCommerceWrite, builderLayoutCapability, layoutCommerceWritesEnabled, safeSourceHandle } from '@/lib/server/layoutCommerce';


export async function GET(request: Request): Promise<Response> {
  try {
    const session = ownerSession(request);
    const owner = await requestOwner(request, session.owner);
    const url = new URL(request.url);
    const check = url.searchParams.get('check');
    if (check !== null) {
      await assertRateLimit(`handle-check:${clientAddress(request)}`, 40, 60_000);
      const handle = normalizeHandle(check);
      const profileId = typeof url.searchParams.get('profileId') === 'string' ? url.searchParams.get('profileId')!.slice(0, 100) : '';
      const available = handle ? await isUsernameAvailable(handle, owner, profileId || 'unknown') : false;
      return privateJson({ available }, request);
    }
    const handle = url.searchParams.get('handle') ?? undefined;
    const result = await getEditorProfile(handle, owner);
    const recoveryScope = owner.startsWith('account:') ? owner : 'legacy';
    return privateJson({ ...result, recoveryScope, layoutCommerceWritesEnabled: layoutCommerceWritesEnabled(), builderLayout: await builderLayoutCapability() }, request, recoveryScope === 'legacy' && session.fresh ? session.token : undefined);
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const writerRejection = studioWriterRejection(request);
    if (writerRejection) return writerRejection;
    assertWritesEnabled();
    const body = await readJson(request);
    if (!isRecord(body)) throw new HttpError(400, 'Invalid profile request.');
    let profile;
    try { profile = validateProfile(body.profile); }
    catch (error) { throw new HttpError(400, error instanceof Error ? error.message : 'Invalid profile.'); }
    if (!Number.isSafeInteger(body.revision) || Number(body.revision) < 0) throw new HttpError(400, 'Invalid profile revision.');
    const sourceHandle = safeSourceHandle(body.sourceHandle);
    const session = ownerSession(request);
    const owner = await requestOwner(request, session.owner);
    const recoveryScope = owner.startsWith('account:') ? owner : 'legacy';
    if (dataBackend() === 'supabase' && body.expectedRecoveryScope !== recoveryScope) throw new HttpError(409, 'Your account changed. Reopen Studio before saving.');
    await assertLayoutCommerceWrite(profile, owner, Number(body.revision), sourceHandle, requestStudioWriterVersion(request));
    const asked = body.publish === true;
    const alreadyPublished = asked ? await wasAlreadyPublished(profile, owner, sourceHandle) : true;
    const result = await saveEditorProfile(profile, owner, asked, Number(body.revision));
    countFirstPublish(asked, alreadyPublished, result.published);
    return privateJson({ ...result, recoveryScope, layoutCommerceWritesEnabled: layoutCommerceWritesEnabled(), builderLayout: await builderLayoutCapability() }, request, recoveryScope === 'legacy' ? session.token : undefined);
  } catch (error) { return apiError(error); }
}
