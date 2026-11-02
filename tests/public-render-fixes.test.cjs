const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { profile, render } = require('./engine-render-harness.cjs');

const read = file => fs.readFileSync(path.join(__dirname, '..', 'src/components', file), 'utf8').replace(/\r\n/g, '\n');
const rules = css => css.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map(rule => rule.trim()).filter(Boolean);

test('Persona never draws an empty arch when no portrait or cover is set', () => {
  const css = read('profile/engine/persona.css');
  for (const rule of rules(css)) {
    if (!/::after/.test(rule)) continue;
    assert.doesNotMatch(rule, /\.engine-persona-intro/, `a decorative empty frame returned: ${rule.slice(0, 120)}`);
    assert.doesNotMatch(rule, /999px 999px 0 0/, 'the arch shape returned');
  }
  // Without a cover the intro stays a single column rather than reserving a second, empty one.
  assert.doesNotMatch(css, /\.engine-persona-intro:not\(:has\(> \.engine-cover\)\) \{ grid-template-columns/);
  const markup = render(profile('persona'));
  assert.match(markup, /engine-persona-intro/);
  assert.doesNotMatch(markup, /engine-cover/, 'no cover element without an image');
});

test('Persona does not stack a double rule under the header in the Magazine arrangement', () => {
  const css = read('profile/engine/persona.css');
  assert.match(css, /\[data-template="persona"\]\[data-content-layout="editorial"\] \.engine-content-item\[data-first-link="true"\] \{ padding-top: 0; border-top: 0; \}/);
  // The generic rule that adds the double rule is unchanged, so every other template keeps it.
  assert.match(read('profile/engine/arrangements.css'), /\[data-first-link="true"\] \{ padding-top: 24px; border-top: 3px double/);
});

test('the phone-width back row belongs to the page, so no shell tint shows above it', () => {
  const css = read('navigation/navigation.css');
  const narrow = css.slice(css.indexOf('@media (max-width: 887.98px)'), css.indexOf('@media (min-width: 600px)'));
  assert.doesNotMatch(narrow, /\.profile-public-shell \{ padding-top/, 'the shell itself must not pad: its tint is a visible band');
  assert.match(narrow, /\.profile-public-shell :is\(\.profile-page, \.visual-profile, \[data-engine="2"\]\):not\(\[data-preview\]\) \{ padding-top: 4rem; \}/);
  assert.doesNotMatch(narrow, /min-height: calc\(100svh - 4rem\)/);
});
