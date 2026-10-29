const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('account emails include an accessible action and retain the exact link in plain text', () => {
  const { accountEmail } = loadTs('src/lib/server/mail/accountEmail.ts');
  const url = 'https://flought.com/account/confirm?token_hash=opaque&type=signup&next=%2Fstudio';
  for (const purpose of ['signup', 'recovery', 'signin']) {
    const email = accountEmail(purpose, url);
    assert.ok(email.text.includes(url));
    assert.ok(email.html.includes('href="https://flought.com/account/confirm?token_hash=opaque&amp;type=signup&amp;next=%2Fstudio"'));
    assert.match(email.html, /<html lang="en">/);
    assert.match(email.html, /role="presentation"/);
    assert.match(email.text, /ignore this email/);
  }
});

test('account email attributes escape unsafe characters', () => {
  const { accountEmail } = loadTs('src/lib/server/mail/accountEmail.ts');
  const email = accountEmail('signup', 'https://flought.com/?value="<test>"');
  assert.ok(email.html.includes('value=&quot;&lt;test&gt;&quot;'));
});

test('mail transport includes optional HTML without dropping plain text', async () => {
  const bodies = [];
  const originalKey = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = 'test-key';
  try {
    const { sendResend } = loadTs('src/lib/server/mail/send.ts', { __globals: { fetch: async (_url, init) => {
      bodies.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ id: 'test' }), { status: 200 });
    } } });
    await sendResend({ to: 'test@example.test', idempotencyKey: 'test', text: 'Plain text', html: '<p>HTML</p>' });
    await sendResend({ to: 'test@example.test', idempotencyKey: 'legacy' });
    assert.equal(bodies[0].text, 'Plain text');
    assert.equal(bodies[0].html, '<p>HTML</p>');
    assert.equal('html' in bodies[1], false);
  } finally {
    if (originalKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalKey;
  }
});
