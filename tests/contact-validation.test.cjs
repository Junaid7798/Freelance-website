const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function loadTsModule(relPath) {
  const fullPath = path.resolve(__dirname, '..', relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const mod = { exports: {} };
  const fn = new Function('exports', 'require', 'module', transpiled.outputText);
  fn(mod.exports, require, mod);
  return mod.exports;
}

const {
  validateContactSubmission,
  escapeHtml,
  sanitizeHeaderText,
  createRateLimiter,
  normalizeWebsiteUrl,
} = loadTsModule('src/lib/contact.ts');

test('validates clean contact form submission', () => {
  const result = validateContactSubmission({
    name: '  Taylor Reid ',
    email: 'TAYLOR@EXAMPLE.COM ',
    businessWebsite: 'example-hvac.com',
    service: 'AI automation and AI agents',
    budgetRange: '2500-5000',
    message: 'Looking to automate after-hours lead replies and calendar booking.',
    honeypot: '',
  });

  assert.equal(result.ok, true);
  assert.equal(result.normalized.name, 'Taylor Reid');
  assert.equal(result.normalized.email, 'taylor@example.com');
  assert.equal(result.normalized.businessWebsite, 'https://example-hvac.com/');
});

test('flags honeypot submissions as spam', () => {
  const result = validateContactSubmission({
    name: 'Bot',
    email: 'bot@example.com',
    businessWebsite: '',
    service: 'Website or redesign',
    budgetRange: '',
    message: 'Automated spam message content here.',
    honeypot: 'http://spam.example',
  });

  assert.equal(result.ok, false);
  assert.equal(result.isSpam, true);
});

test('rejects invalid email and short message', () => {
  const result = validateContactSubmission({
    name: 'A',
    email: 'not-an-email',
    businessWebsite: 'javascript:alert(1)',
    service: '',
    budgetRange: '',
    message: 'Hi',
    honeypot: '',
  });

  assert.equal(result.ok, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.email);
  assert.ok(result.errors.businessWebsite);
  assert.ok(result.errors.service);
  assert.ok(result.errors.message);
});

test('normalizes optional website URLs safely', () => {
  assert.deepEqual(normalizeWebsiteUrl(''), { valid: true, value: '' });
  assert.deepEqual(normalizeWebsiteUrl('flought.com'), { valid: true, value: 'https://flought.com/' });
  assert.equal(normalizeWebsiteUrl('javascript:alert(1)').valid, false);
});

test('escapes HTML entities in email template fields', () => {
  assert.equal(
    escapeHtml('<script>alert("xss")</script> & \'quote\''),
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;quote&#39;',
  );
});

test('rate limiter enforces window cap and resets after expiry', () => {
  const check = createRateLimiter({ windowMs: 1000, maxRequests: 2 });
  assert.equal(check('ip-1', 100).allowed, true);
  assert.equal(check('ip-1', 200).allowed, true);
  const blocked = check('ip-1', 300);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSeconds, 1);
  assert.equal(check('ip-1', 1200).allowed, true);
});

test('sanitizeHeaderText strips CR/LF and control characters', () => {
  assert.equal(sanitizeHeaderText("Alex\r\nBcc: attacker@evil.com\x00"), 'Alex Bcc: attacker@evil.com');
});
