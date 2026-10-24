import { formatUsdCents } from '../../pricing/catalog';

export interface RenewalReminder { id: string; recipient: string; renewsAt: string; product: string; amountCents: number }

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });

export function parseRenewalReminders(value: unknown): RenewalReminder[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const row = item as Record<string, unknown>;
    if (typeof row.id !== 'string' || typeof row.recipient !== 'string' || typeof row.renewsAt !== 'string' || typeof row.product !== 'string'
      || typeof row.amountCents !== 'number' || !Number.isFinite(Date.parse(row.renewsAt))) return [];
    return [{ id: row.id, recipient: row.recipient, renewsAt: row.renewsAt, product: row.product, amountCents: row.amountCents }];
  });
}

/** The mail for one annual renewal. The account page is where the customer cancels, in two clicks. */
export function renewalReminderMessage(reminder: RenewalReminder, siteOrigin: string): { to: string; idempotencyKey: string; subject: string; text: string } {
  const amount = formatUsdCents(reminder.amountCents);
  const date = DATE_FORMAT.format(new Date(reminder.renewsAt));
  return {
    to: reminder.recipient,
    // The outbox row id: the provider will not send the same reminder twice if a retry follows a crash.
    idempotencyKey: reminder.id,
    subject: `Your Flought Pro plan renews around ${date}`,
    text: [
      `Your Flought Pro annual plan renews around ${date}. The card on file will be charged ${amount} plus any applicable tax then.`,
      '',
      `To cancel before then, open ${siteOrigin}/account, choose Cancel subscription and confirm. You keep Pro until the end of the period you have paid for, and your page stays live.`,
      '',
      'You do not need to do anything to keep your plan.',
    ].join('\n'),
  };
}
