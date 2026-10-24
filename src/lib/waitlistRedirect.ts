import type { WaitlistAudience } from './waitlist';

// What the page shows after a plain-form post. The page maps each code to fixed copy, never to text from the URL.
export const WAITLIST_PROBLEMS = ['email', 'audience', 'handle', 'taken', 'busy', 'unavailable'] as const;
export type WaitlistProblem = (typeof WAITLIST_PROBLEMS)[number];

export const WAITLIST_PROBLEM_COPY: Record<WaitlistProblem, string> = {
  email: 'Enter a valid email address.',
  audience: 'Something went wrong with that form. Please try again.',
  handle: 'That handle cannot be used. Use letters, numbers, dots, underscores or hyphens, or leave it blank.',
  taken: 'That handle is already reserved. Choose another, or leave it blank.',
  busy: 'Too many attempts from this connection. Please wait a few minutes and try again.',
  unavailable: 'We could not save that just now. Please try again shortly.',
};

// Only the three audience pages host the form; any other audience returns home. The outcome travels in the
// fragment as well as the query, so a plain form post with JavaScript off can show it with CSS :target on a
// statically rendered page (a streamed server notice would stay hidden without scripts).
export function audienceRedirectPath(audience: WaitlistAudience, problem?: WaitlistProblem): string {
  const base = audience === 'general' ? '/' : `/for/${audience}`;
  return problem ? `${base}?joined=0&problem=${problem}#waitlist-problem-${problem}` : `${base}?joined=1#waitlist-joined`;
}
