export const ACCOUNT_PASSWORD_HINT = 'At least 10 characters, and not your email or a common password. Use the same email and password whenever you come back.';

export const ACCOUNT_CHECK_EMAIL = 'Check your email for the next step.';

export const ACCOUNT_FORGOT_PROMPT = 'Forgot password?';

export const ACCOUNT_RESET_EMAIL_HINT = 'Enter the email for your account. If it exists, we send a link to choose a new password.';

export const ACCOUNT_RESET_REQUEST_SUCCESS = 'If that email has an account, a reset link is on its way. Check your inbox and spam folder.';

export const ACCOUNT_RESET_EXPIRED = 'That reset link expired or was already used. Request a new link below or sign in with your password.';

export const ACCOUNT_RESET_PROOF_REQUIRED = 'That reset link expired. Request a new link from the account page.';

export const ACCOUNT_RESET_CALLBACK_EXPIRED = 'That password reset link expired. Use Forgot password on the account page to send a new one.';

export const ACCOUNT_RESET_NEW_PASSWORD_HINT = 'Choose a new password of 10 to 72 characters. Avoid common passwords and your email address.';

export const ACCOUNT_CREATE_STEPS = [
  ['Choose an email and a password.', 'We’ll send a confirmation link to your inbox.'],
  ['Confirm your email.', 'Open the link in the email we send you and tap confirm.'],
  ['Open Studio.', 'Your page stays with that email on any device.'],
] as const;

export const ACCOUNT_LINK_INVALID = 'That link is invalid or has expired. Request a new one below, or sign in with your email and password.';

export const ACCOUNT_SIGNIN_UNCONFIRMED_HINT = 'Just signed up? Open the confirmation email first, or request a new link below.';

export const ACCOUNT_RESEND_SENT = 'Sent. Check your inbox (and spam).';

export const ACCOUNT_RESEND_COOLDOWN_SECONDS = 60;
