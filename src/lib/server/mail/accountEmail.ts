type AccountEmailPurpose = 'signup' | 'recovery' | 'signin';
type AccountEmail = { subject: string; text: string; html: string };

const COPY: Record<AccountEmailPurpose, { subject: string; eyebrow: string; title: string; body: string; action: string; note: string }> = {
  signup: { subject: 'Confirm your Flought account', eyebrow: 'YOUR PAGE STARTS HERE', title: 'Confirm your email', body: 'Your space on the internet is almost ready. Confirm your email to continue setting up your Flought account.', action: 'Confirm email', note: 'If you didn’t request this, you can safely ignore this email.' },
  recovery: { subject: 'Reset your Flought password', eyebrow: 'ACCOUNT SECURITY', title: 'Reset your password', body: 'Continue to Flought to confirm this request and choose a new password.', action: 'Continue password recovery', note: 'If you didn’t request a password reset, you can safely ignore this email.' },
  signin: { subject: 'Sign in to Flought', eyebrow: 'YOUR FLOUGHT ACCOUNT', title: 'Welcome back', body: 'If you have a Flought account, continue to sign in. You can also reset your password from the account page.', action: 'Open your account', note: 'If you didn’t request this, you can safely ignore this email.' },
};

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function accountEmail(purpose: AccountEmailPurpose, destination: string): AccountEmail {
  const copy = COPY[purpose];
  const url = escapeHtml(destination);
  const text = `${copy.title}\n\n${copy.body}\n\n${copy.action}: ${destination}\n\n${copy.note}`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${copy.subject}</title></head>
<body style="margin:0;background:#f4f5f2;color:#172033;font-family:Arial,sans-serif"><div style="display:none;max-height:0;overflow:hidden">${copy.body}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f2"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e4e8ee;border-radius:16px"><tr><td style="padding:36px 32px">
<p style="margin:0 0 36px;color:#172033;font-size:22px;font-weight:700;letter-spacing:-1px">flought<span style="color:#2858d9">.</span></p>
<p style="margin:0 0 12px;color:#2858d9;font-size:11px;font-weight:700;letter-spacing:1.5px">${copy.eyebrow}</p>
<h1 style="margin:0 0 18px;font-size:30px;line-height:1.2;letter-spacing:-0.8px">${copy.title}</h1>
<p style="margin:0 0 28px;color:#42516a;font-size:16px;line-height:1.65">${copy.body}</p>
<p style="margin:0 0 30px"><a href="${url}" style="display:inline-block;padding:15px 22px;border-radius:10px;background:#2858d9;color:#ffffff;font-size:16px;font-weight:700;line-height:20px;text-decoration:none">${copy.action}</a></p>
<p style="margin:0;padding-top:24px;border-top:1px solid #e4e8ee;color:#526078;font-size:14px;line-height:1.6">${copy.note}</p>
</td></tr></table><p style="margin:20px 0 0;color:#526078;font-size:12px;line-height:1.5">A note from Flought · Your space online</p>
</td></tr></table></body></html>`;
  return { subject: copy.subject, text, html };
}
