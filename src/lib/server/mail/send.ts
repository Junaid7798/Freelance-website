import type { MailMessage } from './outbox';

export async function sendResend(message: MailMessage): Promise<string> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM?.trim() || 'Flought <notices@flought.com>';
  if (!key) throw new Error('Resend is not configured.');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'Idempotency-Key': message.idempotencyKey },
    body: JSON.stringify({
      from, to: [message.to], subject: message.subject ?? 'Someone joined your page',
      text: message.text ?? 'A new subscriber joined your Flought page. Open your audience page to see the list.',
      ...(message.html ? { html: message.html } : {}),
    }),
  });
  if (!response.ok) throw new Error('Resend could not send the notice.');
  const data: unknown = await response.json();
  const id = data && typeof data === 'object' && 'id' in data && typeof data.id === 'string' ? data.id : '';
  return id || 'sent';
}
