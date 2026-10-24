export interface GiftRedemption { handle: string; at: string }
export interface GiftCodeRow { id: string; code: string; label: string; redeemed: number; max: number; revoked: boolean; createdAt: string; redeemedBy: GiftRedemption[] }
export type PlanGrantLabel = 'paid' | 'trial' | 'gift' | 'free';
export interface AdminPageRow {
  id: string; handle: string; displayName: string; published: boolean; publishedAt: string | null;
  plan: 'pro' | 'free'; grant: PlanGrantLabel; source: string | null; endsAt: string | null; owner: string | null;
  revision: number; createdAt: string | null; updatedAt: string | null; blocks: number; leads: number; assets: number; views7: number; clicks7: number;
}
export interface AdminAccountRow { email: string; confirmed: boolean; createdAt: string; lastSignInAt: string | null; pages: number }
export interface AdminLeadRow { email: string; handle: string; at: string }
export interface AdminMailRow { handle: string | null; status: string; attempts: number; error: string | null; at: string }
export interface AdminCheckoutRow { handle: string | null; product: string; amountCents: number; status: string; environment: string; at: string }
export interface AdminDomainRow { hostname: string; handle: string | null; hostnameStatus: string; sslStatus: string; updatedAt: string }
export interface AdminOperations { billingEnvironment: string; quotaEnforcement: boolean; analyticsEnabled: boolean; trialsEnabled: boolean }
export interface GiftOverview {
  counts: { pages: number; published: number; pro: number; openCodes: number; accounts: number; leads: number; assets: number; views7: number; clicks7: number; mailWaiting: number; checkouts: number; founderClaimed: number; domains: number };
  operations: AdminOperations; accounts: AdminAccountRow[]; codes: GiftCodeRow[]; pages: AdminPageRow[];
  leads: AdminLeadRow[]; mail: AdminMailRow[]; checkouts: AdminCheckoutRow[]; domains: AdminDomainRow[];
}

export function giftDate(value: string | null): string {
  if (!value) return 'No end date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}

export function giftMoney(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

export function planLabel(page: { plan: string; grant?: string | null }): string {
  if (page.plan !== 'pro') return 'Free';
  if (page.grant === 'paid') return 'Paid Pro';
  if (page.grant === 'trial') return 'Trial';
  if (page.grant === 'gift') return 'Gift Pro';
  return 'Pro';
}
