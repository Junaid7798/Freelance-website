/**
 * Plan wording shared by the landing page, /pricing and the audience pages, so the same offer is never described
 * two ways. Prices come from `catalog.ts` and the offer flags from `getPublicOffer`; this file only phrases them.
 * It is pure so it can be used from server and client components alike.
 */
export interface OfferCopyInput {
  readonly checkoutOpen: boolean;
  readonly analyticsAvailable: boolean;
  readonly freeLinkLimit: number;
  readonly freeSubscriberLimit: number;
}

/** What a page keeps once the 14-day trial is over (or, before checkout opens, what Free includes today). */
export function afterTrialFeatures(offer: OfferCopyInput, templateCount: number): string[] {
  return [
    offer.checkoutOpen ? 'Keep your chosen template and appearance' : `All ${templateCount} templates and customization`,
    offer.checkoutOpen ? 'Your page stays live with a small "Made with Flought" badge' : 'Publish a page and keep it live',
    'Edit your text and swap your photo',
    `Up to ${offer.freeLinkLimit} links`,
    `Up to ${offer.freeSubscriberLimit} subscribers`,
    'Linktree import and subscriber CSV export',
  ];
}

export function trialHeading(offer: OfferCopyInput): string {
  return offer.checkoutOpen ? '14-day trial' : 'Free, available now';
}

export function trialSummary(offer: OfferCopyInput): string {
  return offer.checkoutOpen
    ? 'Your first publish starts 14 days of Pro, with no card. If you do not subscribe, nothing is charged and your page stays up.'
    : 'Create and publish a page with the Free tools. Pro tools and paid checkout are coming soon.';
}

export function afterTrialHeading(offer: OfferCopyInput): string {
  return offer.checkoutOpen ? 'After the trial, without Pro' : 'Included on Free';
}

export function proAvailability(checkoutOpen: boolean): string {
  return checkoutOpen ? 'Available' : 'Coming soon';
}

export function proSummary(checkoutOpen: boolean): string {
  return checkoutOpen
    ? 'The same page, with the tools for running it as a business. Try it free for 14 days, no card.'
    : 'The same page, with Pro tools for running it as a business. Paid checkout is not open yet.';
}

export interface EarlyPriceInput {
  readonly checkoutOpen: boolean;
  /** Places left from the billing status, or null when no count is available. Never hard-code it. */
  readonly earlyRemaining: number | null;
  readonly earlyCap: number;
  readonly earlyAnnualPrice: string;
  readonly proAnnualPrice: string;
}

/** True only while a real, non-zero count of early-customer places is known. */
export function earlyPriceOpen(input: Pick<EarlyPriceInput, 'checkoutOpen' | 'earlyRemaining'>): boolean {
  return input.checkoutOpen && input.earlyRemaining !== null && input.earlyRemaining > 0;
}

/** The early-customer line under the annual price. It is null whenever the offer should not be mentioned. */
export function earlyPriceNote(input: EarlyPriceInput): string | null {
  if (!input.checkoutOpen) return null;
  if (earlyPriceOpen(input)) {
    return `Early-customer price: ${input.earlyRemaining} of ${input.earlyCap} places left. ${input.proAnnualPrice} a year after that. You keep ${input.earlyAnnualPrice} for as long as you stay subscribed.`;
  }
  if (input.earlyRemaining === null) {
    return `The first ${input.earlyCap} annual customers pay ${input.earlyAnnualPrice} a year while places last. Studio shows how many are left.`;
  }
  return null;
}
