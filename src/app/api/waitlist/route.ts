import { isRecord } from '@/lib/handles';
import { apiError, assertSameOrigin, clientAddress, HttpError, readJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { assertWritesEnabled } from '@/lib/server/config';
import { captureWaitlist } from '@/lib/server/waitlist';
import { recordFunnel } from '@/lib/server/funnel';
import { audienceRedirectPath, type WaitlistProblem } from '@/lib/waitlistRedirect';
import { isWaitlistAudience, parseWaitlistInput } from '@/lib/waitlist';

const MAX_FORM_BYTES = 10_000;

function isFormPost(request: Request): boolean {
  const type = request.headers.get('content-type')?.toLowerCase() || '';
  return type.startsWith('application/x-www-form-urlencoded') || type.startsWith('multipart/form-data');
}

function field(form: FormData, name: string): string | undefined {
  const value = form.get(name);
  return typeof value === 'string' ? value : undefined;
}

function redirect(audience: unknown, problem?: WaitlistProblem): Response {
  const target = audienceRedirectPath(isWaitlistAudience(audience) ? audience : 'general', problem);
  return new Response(null, { status: 303, headers: { Location: target, 'Cache-Control': 'no-store' } });
}

async function limit(request: Request): Promise<void> {
  await assertRateLimit('waitlist:' + clientAddress(request), 12, 10 * 60 * 1000);
}

// The form posts from a page that works without JavaScript, so every outcome is a redirect back to it.
async function handleForm(request: Request): Promise<Response> {
  if (Number(request.headers.get('content-length') || 0) > MAX_FORM_BYTES) throw new HttpError(413, 'That request is too large.');
  const data = await request.formData().catch(() => null);
  if (!data) throw new HttpError(400, 'The request could not be read.');
  const audience = field(data, 'audience');
  try {
    await limit(request);
    // A hidden field no person sees. A bot that fills it is thanked and nothing is stored.
    if ((field(data, 'website') || '').trim() !== '') return redirect(audience);
    const parsed = parseWaitlistInput({ email: field(data, 'email'), audience, handle: field(data, 'handle'), source: field(data, 'source') });
    if (!parsed.ok) return redirect(audience, parsed.field);
    await captureWaitlist(parsed.value);
    recordFunnel('waitlist_joined', parsed.value.audience);
    return redirect(parsed.value.audience);
  } catch (error) {
    if (error instanceof HttpError) return redirect(audience, error.status === 409 ? 'taken' : error.status === 429 ? 'busy' : 'unavailable');
    console.error('Flought waitlist failed:', error instanceof Error ? error.message : 'Unknown error');
    return redirect(audience, 'unavailable');
  }
}

async function handleJson(request: Request): Promise<Response> {
  await limit(request);
  const body = await readJson(request);
  if (!isRecord(body)) throw new HttpError(400, 'Enter a valid email address.');
  const parsed = parseWaitlistInput(body);
  if (!parsed.ok) throw new HttpError(400, parsed.message);
  await captureWaitlist(parsed.value);
  recordFunnel('waitlist_joined', parsed.value.audience);
  // The same answer for a new address and a repeated one.
  return Response.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    assertWritesEnabled();
    return isFormPost(request) ? await handleForm(request) : await handleJson(request);
  } catch (error) { return apiError(error); }
}
