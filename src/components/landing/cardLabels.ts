// Letters and digits only: the title and description are separate blocks with no space between them in the text content.
const letters = (text: string): string => text.toLowerCase().replaceAll(/[^\p{L}\p{N}]+/gu, '');

interface LabelledNode { getAttribute: (name: string) => string | null; removeAttribute: (name: string) => void; textContent: string | null; }

/**
 * Link cards in the example page carry an aria-label that joins their title and description with a colon. The same words are
 * already visible inside the card, and some assistive tools and checkers do not match them to the colon version, so the label
 * is dropped and the card is named by its visible text. A label that says something the card does not show is kept.
 */
export function dropRedundantCardLabels(root: { querySelectorAll: (selector: string) => Iterable<LabelledNode> }): number {
  let dropped = 0;
  for (const card of root.querySelectorAll('a.engine-link-card[aria-label]')) {
    const label = letters(card.getAttribute('aria-label') ?? '');
    if (label && label === letters(card.textContent ?? '')) { card.removeAttribute('aria-label'); dropped += 1; }
  }
  return dropped;
}
