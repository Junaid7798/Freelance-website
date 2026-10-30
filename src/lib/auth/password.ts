import { isRecord } from '../handles';

export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 72;
/** Existing accounts may still hold shorter passwords, so sign-in only checks this bound. */
const SIGN_IN_MIN_LENGTH = 8;

// One list for the server routes and the forms, so both sides give the same answer.
const COMMON_PASSWORDS: ReadonlySet<string> = new Set((
  'password passw0rd p@ssword p@ssw0rd password1 password12 password123 password1234 password12345 pass1234 mypassword mypassword1 mypassword123 '
  + 'letmein letmein1 letmein123 welcome welcome1 welcome123 welcome1234 admin admin123 admin1234 administrator adminadmin root rootroot toor '
  + 'qwerty qwerty1 qwerty12 qwerty123 qwerty1234 qwertyui qwertyuiop qwertyuiop1 qwertyuiop123 asdfghjk asdfghjkl asdfghjkl1 zxcvbnm zxcvbnm123 '
  + 'asdf1234 asdfasdf qazwsx qazwsxedc qazwsx123 1qaz2wsx 1q2w3e4r 1q2w3e4r5t 1qazxsw2 zaq12wsx q1w2e3r4 q1w2e3r4t5 qweasdzxc qweqweqwe '
  + '1234567890 123456789 12345678 1234567 123456 12345 1234 123123 123123123 1231231234 112233445566 111111111 1111111111 000000000 0000000000 '
  + 'abc123 abc12345 abc123456 abcd1234 abcd12345 abcdefgh abcdefghi abcdefghij abcdefg1 iloveyou iloveyou1 iloveyou123 iloveyou2 ilovemyself iloveu '
  + 'monkey monkey123 dragon dragon123 master master123 shadow shadow123 sunshine sunshine1 princess princess1 football football1 baseball baseball1 '
  + 'superman superman1 batman batman123 starwars starwars1 trustno1 freedom whatever whatever1 hello hello123 hello1234 helloworld hello12345 '
  + 'login login123 secret secret123 changeme changeme123 default guest guest123 test test123 test1234 testing testing123 tester temp temp123 temppass '
  + 'summer summer2020 summer2021 summer2022 summer2023 summer2024 summer2025 summer2026 winter winter2024 winter2025 winter2026 spring2025 spring2026 '
  + 'google google123 facebook facebook1 instagram twitter youtube netflix amazon apple apple123 microsoft samsung android iphone iphone123 '
  + 'flought flought123 flought1234 floughtpassword newpassword newpassword1 newpass123 oldpassword yourpassword '
  + 'michael jennifer jessica jordan jordan23 charlie daniel thomas robert andrew joshua matthew ashley nicole hunter hunter2 hunter123 '
  + 'killer killer123 ranger tigger buster soccer hockey cheese cheese123 computer computer1 internet internet1 pokemon pokemon1 minecraft fortnite '
  + 'liverpool chelsea arsenal barcelona realmadrid pakistan bismillah allah123 mohammed muhammad karachi lahore '
  + 'passwort motdepasse senha123 passpass passpass1 pass123456 access monster mustang harley jesus love love123 lovely forever angel angel123 '
  + 'cookie cookie123 flower flower123 ninja ninja123 purple orange banana chocolate passwd passwd123 p4ssword p4ssw0rd pa55word pa55w0rd pa$$word pa$$w0rd'
).split(' ').filter(Boolean));

const SEQUENCE_SOURCES = [
  '01234567890123456789', 'abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz', '1234567890qwertyuiopasdfghjklzxcvbnm',
  'qwertyuiopasdfghjklzxcvbnm', 'qazwsxedcrfvtgbyhnujmikolp', '1qaz2wsx3edc4rfv5tgb6yhn7ujm8ik9ol0p',
];
const SEQUENCES = SEQUENCE_SOURCES.flatMap(value => [value, [...value].reverse().join('')]);

function trivialShape(value: string): boolean {
  if (value.length < 4) return false;
  if (/^([\s\S]{1,4}?)\1+$/.test(value)) return true;
  return SEQUENCES.some(sequence => sequence.includes(value));
}

function emailMarkers(email: string): string[] {
  const trimmed = email.trim().toLowerCase();
  const at = trimmed.lastIndexOf('@');
  if (at < 1) return [];
  const local = trimmed.slice(0, at);
  return [...new Set([trimmed, local, local.split('+')[0] ?? '', local.replace(/[^a-z0-9]/g, '')])].filter(marker => marker.length >= 4);
}

/** A specific, user-facing reason when a new password is not allowed, otherwise null. Never applied to sign-in. */
export function passwordPolicyError(password: string, email = ''): string | null {
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) return `Use a password between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters.`;
  const lower = password.toLowerCase();
  if (email && emailMarkers(email).some(marker => lower.includes(marker))) return 'Use a password that does not contain your email address or the name part of it.';
  const stripped = withoutTrailingDigitsAndSymbols(lower);
  if (trivialShape(lower) || trivialShape(stripped)) return 'Use a password that is not a repeated or sequential pattern, such as 12345678 or abcdefgh.';
  if (COMMON_PASSWORDS.has(lower) || (stripped && COMMON_PASSWORDS.has(stripped))) return 'Use a password that is harder to guess. That one is on lists of commonly used passwords.';
  return null;
}

export function resetEmailRateLimitKey(body: unknown): string {
  if (!isRecord(body) || typeof body.email !== 'string') return '';
  return body.email.trim().toLowerCase();
}

export function readResetEmail(body: unknown): string {
  if (!isRecord(body) || typeof body.email !== 'string') throw new Error('Enter the email for your account.');
  const email = body.email.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
  return email;
}

export function readPasswordUpdate(body: unknown, email = ''): { password: string } {
  if (!isRecord(body) || typeof body.password !== 'string' || typeof body.confirm !== 'string') throw new Error('Enter and confirm your new password.');
  if (body.password !== body.confirm) throw new Error('The passwords do not match.');
  const problem = passwordPolicyError(body.password, email);
  if (problem) throw new Error(problem);
  return { password: body.password };
}

export function readPasswordChange(body: unknown, email = ''): { currentPassword: string; password: string } {
  if (!isRecord(body) || typeof body.currentPassword !== 'string' || body.currentPassword.length < SIGN_IN_MIN_LENGTH || body.currentPassword.length > PASSWORD_MAX_LENGTH) throw new Error('Enter your current password.');
  const update = readPasswordUpdate(body, email);
  if (update.password === body.currentPassword) throw new Error('Use a password that is different from your current one.');
  return { currentPassword: body.currentPassword, password: update.password };
}

function parseCredentials(body: unknown): { email: string; password: string } {
  if (!isRecord(body) || typeof body.email !== 'string' || typeof body.password !== 'string') throw new Error('Enter your email and password.');
  const email = body.email.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
  return { email, password: body.password };
}

/** Sign-in credentials. Only the length is checked, so accounts created under the older rules can still sign in. */
export function readPasswordCredentials(body: unknown): { email: string; password: string } {
  const credentials = parseCredentials(body);
  if (credentials.password.length < SIGN_IN_MIN_LENGTH || credentials.password.length > PASSWORD_MAX_LENGTH) throw new Error('Use a password between 8 and 72 characters.');
  return credentials;
}

/** Sign-up credentials: the sign-in shape, plus the new-password policy. */
export function readNewPasswordCredentials(body: unknown): { email: string; password: string } {
  const credentials = parseCredentials(body);
  const problem = passwordPolicyError(credentials.password, credentials.email);
  if (problem) throw new Error(problem);
  return credentials;
}

export function passwordAuthFailure(code: string, message: string, fallback: string): { status: number; message: string } {
  const normalized = message.toLowerCase();
  if (['invalid_credentials', 'email_not_confirmed', 'user_not_found', 'invalid_grant', 'email_exists'].includes(code)
    || normalized.includes('invalid login') || normalized.includes('email not confirmed') || normalized.includes('user not found') || normalized.includes('already been registered') || normalized.includes('already registered')) {
    return { status: 401, message: 'That email or password does not match.' };
  }
  if (code === 'weak_password') return { status: 400, message: 'Use a password that is harder to guess. Try a longer one made of several words.' };
  return { status: 503, message: fallback };
}

/** Drops trailing digits and symbols (one pass from the end), so 'password1!' is compared as 'password'. */
function withoutTrailingDigitsAndSymbols(value: string): string {
  let end = value.length;
  while (end > 0 && /[\d\W_]/u.test(value[end - 1])) end--;
  return value.slice(0, end);
}

/** The identity provider refuses a reset to the password the account already has; the password did not change. */
export function isSamePasswordError(error: { code?: unknown; message?: unknown } | null | undefined): boolean {
  if (!error) return false;
  return error.code === 'same_password' || (typeof error.message === 'string' && /different from the old password/i.test(error.message));
}

/** Provider refusals of the password itself (not an outage): the account's password did not change. */
export function isRejectedPasswordError(error: { code?: unknown; message?: unknown; status?: unknown } | null | undefined): boolean {
  if (!error) return false;
  return isSamePasswordError(error) || error.code === 'weak_password' || (error.status === 422 && typeof error.code === 'string' && /password/.test(error.code));
}
