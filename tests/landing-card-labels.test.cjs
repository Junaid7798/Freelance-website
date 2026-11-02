const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const { dropRedundantCardLabels } = loadTs('src/components/landing/cardLabels.ts');

function card(label, text) {
  const attributes = new Map(label === null ? [] : [['aria-label', label]]);
  return { getAttribute: name => attributes.get(name) ?? null, removeAttribute: name => attributes.delete(name), textContent: text, attributes };
}

test('a card label that only repeats the visible words is dropped', () => {
  const same = card('The art of taking it slow: A field guide to my weekend.', 'The art of taking it slow\n\nA field guide to my weekend.');
  const extra = card('Book a table: sold out', 'Book a table');
  const none = card(null, 'Plain card');
  const root = { querySelectorAll: () => [same, extra, none] };
  assert.equal(dropRedundantCardLabels(root), 1);
  assert.equal(same.attributes.has('aria-label'), false);
  assert.equal(extra.attributes.has('aria-label'), true, 'a label with more information than the card shows stays');
});
