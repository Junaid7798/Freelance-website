export interface GiftRedemption { handle: string; at: string }
export interface GiftCodeRow { id: string; code: string; label: string; redeemed: number; max: number; revoked: boolean; createdAt: string; redeemedBy: GiftRedemption[] }
export interface AdminPageRow { id: string; handle: string; published: boolean; plan: 'pro' | 'free'; source: string | null; endsAt: string | null; owner: string | null }
export interface GiftOverview { counts: { pages: number; published: number; pro: number; openCodes: number }; codes: GiftCodeRow[]; pages: AdminPageRow[] }

export function giftDate(value: string | null): string {
  if (!value) return 'No end date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}
