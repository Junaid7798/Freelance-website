import { isRecord } from '@/lib/handles';
import { validateProfile } from '@/lib/validation/profile';
import { apiError, assertSameOrigin, HttpError, ownerSession, privateJson, readJson } from '@/lib/server/http';
import { getEditorProfile, saveEditorProfile } from '@/lib/server/profiles';
import { requestOwner } from '@/lib/auth/identity';
import { assertWritesEnabled, dataBackend } from '@/lib/server/config';


export async function GET(request: Request): Promise<Response> {
  try {
    const session = ownerSession(request);
    const owner = await requestOwner(request, session.owner);
    const handle = new URL(request.url).searchParams.get('handle') ?? undefined;
    const result = await getEditorProfile(handle, owner);
    const recoveryScope = owner.startsWith('account:') ? owner : 'legacy';
    return privateJson({ ...result, recoveryScope }, request, recoveryScope === 'legacy' && session.fresh ? session.token : undefined);
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    assertWritesEnabled();
    const body = await readJson(request);
    if (!isRecord(body)) throw new HttpError(400, 'Invalid profile request.');
    let profile;
    try { profile = validateProfile(body.profile); }
    catch (error) { throw new HttpError(400, error instanceof Error ? error.message : 'Invalid profile.'); }
    if (!Number.isSafeInteger(body.revision) || Number(body.revision) < 0) throw new HttpError(400, 'Invalid profile revision.');
    const session = ownerSession(request);
    const owner = await requestOwner(request, session.owner);
    const recoveryScope = owner.startsWith('account:') ? owner : 'legacy';
    if (dataBackend() === 'supabase' && body.expectedRecoveryScope !== recoveryScope) throw new HttpError(409, 'Your account changed. Reopen Studio before saving.');
    const result = await saveEditorProfile(profile, owner, body.publish === true, Number(body.revision));
    return privateJson({ ...result, recoveryScope }, request, recoveryScope === 'legacy' ? session.token : undefined);
  } catch (error) { return apiError(error); }
}
