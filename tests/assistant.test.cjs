const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function loadAssistant() {
  const sitePath = path.resolve(__dirname, '../src/content/site.ts');
  const assistantPath = path.resolve(__dirname, '../src/lib/assistant.ts');
  const siteCode = fs.readFileSync(sitePath, 'utf8');
  const assistantCode = fs.readFileSync(assistantPath, 'utf8');

  const transpile = (src) =>
    ts.transpileModule(src, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;

  const siteMod = { exports: {} };
  new Function('exports', 'require', 'module', transpile(siteCode))(siteMod.exports, require, siteMod);

  const customRequire = (id) => (id === '@/content/site' ? siteMod.exports : require(id));
  const assistantMod = { exports: {} };
  new Function('exports', 'require', 'module', transpile(assistantCode))(
    assistantMod.exports,
    customRequire,
    assistantMod,
  );
  return assistantMod.exports;
}

const { buildAssistantSystemPrompt, validateChatMessages, deterministicFallbackReply } = loadAssistant();

test('assistant system prompt stays grounded and avoids prices and em-dashes', () => {
  const prompt = buildAssistantSystemPrompt();
  assert.match(prompt, /BrowserToolset\.com/);
  assert.match(prompt, /hello@flought\.com/);
  assert.equal(prompt.includes('\u2014'), false);
  assert.equal(/\$\d+/.test(prompt), false);
});

test('validateChatMessages enforces valid roles, length, and last-user rule', () => {
  assert.equal(validateChatMessages([]).ok, false);
  assert.equal(validateChatMessages([{ role: 'assistant', content: 'Hi' }]).ok, false);
  assert.equal(validateChatMessages([{ role: 'user', content: '   ' }]).ok, false);
  assert.equal(validateChatMessages([{ role: 'user', content: 'x'.repeat(601) }]).ok, false);

  const ok = validateChatMessages([
    { role: 'assistant', content: 'Hello' },
    { role: 'user', content: 'Tell me about automation' },
  ]);
  assert.equal(ok.ok, true);
  assert.equal(ok.messages.length, 2);
});

test('deterministic fallback replies accurately without prices or em-dashes', () => {
  const samples = [
    'How much does a website cost?',
    'Tell me about incident management consulting',
    'What can you automate for an HVAC shop?',
    'What have you built before?',
  ];
  for (const q of samples) {
    const reply = deterministicFallbackReply(q);
    assert.ok(reply.length > 30);
    assert.equal(reply.includes('\u2014'), false);
    assert.equal(/\$\d+/.test(reply), false);
  }
});
