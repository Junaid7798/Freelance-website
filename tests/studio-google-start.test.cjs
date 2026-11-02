const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

const start = fs.readFileSync('src/components/studio/StudioStart.tsx', 'utf8');
const button = fs.readFileSync('src/components/studio/StudioGoogleButton.tsx', 'utf8');

test('Studio start offers Google only when the account check says it is ready', () => {
  assert.match(button, /fetch\('\/api\/account'/);
  assert.match(button, /body\.googleEnabled === true/);
  assert.match(button, /useState\(false\)/, 'Google stays hidden until the server confirms it');
  assert.match(button, /if \(!enabled\) return null/);
});

test('Studio start sends Google users back to the page they were opening', () => {
  assert.match(button, /\/api\/auth\/google\?next=\$\{encodeURIComponent\(next\)\}/);
  assert.match(start, /<StudioGoogleButton next=\{safeReturn\} \/>/);
  assert.match(start, /const safeReturn = safeAuthReturn\(returnTo\)/);
});

test('Studio start keeps the email form and its recovery path next to Google', () => {
  assert.match(start, /id="studio-start-email"/);
  assert.match(start, /More sign-in and recovery options/);
  assert.match(start, /pendingEmail \? /);
});

test('Google button styles are scoped to Studio and use Studio tokens', () => {
  const css = fs.readFileSync('src/components/studio/studio.css', 'utf8');
  assert.match(css, /\.studio-start \.studio-google\{/);
  assert.match(css, /\.studio-start-divider\{/);
  assert.doesNotMatch(css, /--account-/);
});
