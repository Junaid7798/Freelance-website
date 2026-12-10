const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');

function read(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function loadSeoModule() {
  const transpile = (relPath) =>
    ts.transpileModule(read(relPath), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;

  const siteMod = { exports: {} };
  new Function('exports', 'require', 'module', transpile('src/content/site.ts'))(
    siteMod.exports,
    require,
    siteMod,
  );

  const siteUrlMod = { exports: {} };
  const siteUrlRequire = (id) => (id === '@/content/site' ? siteMod.exports : require(id));
  new Function('exports', 'require', 'module', transpile('src/lib/siteUrl.ts'))(
    siteUrlMod.exports,
    siteUrlRequire,
    siteUrlMod,
  );

  const seoMod = { exports: {} };
  const seoRequire = (id) => {
    if (id === '@/content/site') return siteMod.exports;
    if (id === '@/lib/siteUrl') return siteUrlMod.exports;
    return require(id);
  };
  new Function('exports', 'require', 'module', transpile('src/lib/seo.ts'))(
    seoMod.exports,
    seoRequire,
    seoMod,
  );
  return seoMod.exports;
}

const { serializeJsonLd } = loadSeoModule();

test('serializeJsonLd escapes < characters as \\u003c to prevent script breakout', () => {
  const payload = {
    name: 'Test </script><script>alert(1)</script>',
    nested: { html: '<b>bold</b>' },
  };
  const serialized = serializeJsonLd(payload);
  assert.equal(serialized.includes('<'), false);
  assert.match(serialized, /\\u003c\/script>/);
  assert.deepEqual(JSON.parse(serialized), payload);
});

test('all JSON-LD script tags use serializeJsonLd instead of raw JSON.stringify', () => {
  const jsonLdFiles = [
    'src/app/layout.tsx',
    'src/app/services/page.tsx',
    'src/app/services/[slug]/page.tsx',
    'src/app/process/page.tsx',
    'src/app/work/[slug]/page.tsx',
  ];
  for (const rel of jsonLdFiles) {
    const content = read(rel);
    assert.match(content, /serializeJsonLd\(/, `Expected serializeJsonLd in ${rel}`);
    assert.equal(
      /dangerouslySetInnerHTML=\{\{\s*__html:\s*JSON\.stringify\(/.test(content),
      false,
      `Found unescaped JSON.stringify in dangerouslySetInnerHTML in ${rel}`,
    );
  }
});

test('keyboard focus-visible styles are preserved on work gallery and work list links', () => {
  const gallery = read('src/components/WorkHorizontalGallery.tsx');
  assert.match(gallery, /TransitionLink[\s\S]*?href=\{`\/work\/\$\{featured\.slug\}`\}[\s\S]*?focus-visible:ring-2/);
  assert.match(gallery, /TransitionLink[\s\S]*?href=\{`\/work\/\$\{build\.slug\}`\}[\s\S]*?focus-visible:ring-2/);

  const workPage = read('src/app/work/page.tsx');
  assert.match(workPage, /TransitionLink[\s\S]*?href=\{`\/work\/\$\{build\.slug\}`\}[\s\S]*?focus-visible:ring-2/);
});

test('upgraded homepage architecture uses HeroShowcase, AudienceOutcomesBento, and ProcessStrip', () => {
  const home = read('src/app/page.tsx');
  assert.match(home, /HeroShowcase/);
  assert.match(home, /AudienceOutcomesBento/);
  assert.match(home, /ProcessStrip/);

  const hero = read('src/components/HeroShowcase.tsx');
  assert.match(hero, /role="tablist"/);
  assert.match(hero, /machined-shell/);
  assert.match(hero, /focus-visible:ring-2/);
});

test('ContactForm supports resetting after success via Send another inquiry button', () => {
  const form = read('src/components/ContactForm.tsx');
  assert.match(form, /key=\{resetKey\}/);
  assert.match(form, /Send another inquiry/);
});

test('LiveAssistantDemo lead form contains relative positioning and accessible honeypot', () => {
  const demo = read('src/components/LiveAssistantDemo.tsx');
  assert.match(demo, /<form onSubmit=\{handleLeadSubmit\} className="relative space-y-4">/);
  assert.match(demo, /name="companyFax"/);
  assert.match(demo, /aria-label="Leave this field empty"/);
});

test('error.tsx renders a clickable mailto link for direct contact', () => {
  const err = read('src/app/error.tsx');
  assert.match(err, /href=\{`mailto:\$\{SITE_CONFIG\.email\}`\}/);
});

test('globals.css layers base focus rules and interactive fields preserve keyboard focus rings', () => {
  const css = read('src/styles/globals.css');
  assert.match(css, /@layer base\s*\{[\s\S]*?:focus-visible\s*\{/);
  assert.match(css, /@layer components\s*\{[\s\S]*?\.machined-shell[\s\S]*?\.machined-core/);

  const frame = read('src/components/BrowserFrame.tsx');
  assert.match(frame, /focus-visible:ring-2\s+focus-visible:ring-inset\s+focus-visible:ring-\[var\(--focus-ring\)\]/);

  const contact = read('src/components/ContactForm.tsx');
  assert.match(contact, /focus-visible:ring-2\s+focus-visible:ring-\[var\(--focus-ring\)\]/);

  const demo = read('src/components/LiveAssistantDemo.tsx');
  assert.match(demo, /id="lead-name"[\s\S]*?focus-visible:ring-2/);

  const transition = read('src/components/PageTransition.tsx');
  assert.match(transition, /href\.split\('#'\)\[0\]\.split\('\?'\)\[0\]/);

  const navbar = read('src/components/Navbar.tsx');
  assert.match(navbar, /restoreFocusRef/);
});
