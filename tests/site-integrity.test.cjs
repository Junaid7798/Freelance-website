const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function read(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('centralized content has zero em-dashes or en-dashes', () => {
  const siteContent = read('src/content/site.ts');
  assert.equal(siteContent.includes('\u2014'), false, 'Found forbidden em-dash in src/content/site.ts');
  assert.equal(siteContent.includes('\u2013'), false, 'Found forbidden en-dash in src/content/site.ts');
});

test('site content avoids banned hype claims and fake stats', () => {
  const siteContent = read('src/content/site.ts').toLowerCase();
  const forbiddenPhrases = [
    'guaranteed roi',
    '10x revenue',
    '#1 agency',
    'trusted by 500+',
    '99.9%',
  ];
  for (const phrase of forbiddenPhrases) {
    assert.equal(siteContent.includes(phrase), false, `Found forbidden claim: ${phrase}`);
  }
});

test('all shipped proof links and build images exist', () => {
  const siteContent = read('src/content/site.ts');
  assert.match(siteContent, /https:\/\/browsertoolset\.com/);
  assert.match(siteContent, /https:\/\/khatalense\.com/);
  assert.match(siteContent, /LocalFlow/);
  assert.match(siteContent, /Flought \(v1\)/);

  const expectedImages = [
    'public/images/work-browsertoolset.jpg',
    'public/images/work-khatalense.jpg',
    'public/images/work-localflow.jpg',
    'public/images/work-flought-v1.jpg',
  ];
  for (const imgPath of expectedImages) {
    assert.equal(fs.existsSync(path.join(ROOT, imgPath)), true, `Missing build image: ${imgPath}`);
  }
});

test('supabase packages and legacy routes are completely removed', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.dependencies['@supabase/ssr'], undefined);
  assert.equal(pkg.dependencies['@supabase/supabase-js'], undefined);
  assert.ok(pkg.dependencies.motion);
  assert.ok(pkg.dependencies['@vercel/analytics']);

  const removedPaths = ['supabase', 'src/app/studio', 'src/app/account', 'src/app/admin', 'src/app/pricing'];
  for (const rel of removedPaths) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), false, `Legacy path still exists: ${rel}`);
  }
});

test('no postal address or hard-coded resend key in source', () => {
  const siteContent = read('src/content/site.ts');
  assert.match(siteContent, /India, working worldwide/);
  const actionsContent = read('src/app/contact/actions.ts');
  assert.equal(/re_[a-zA-Z0-9]{16,}/.test(actionsContent), false, 'Possible hard-coded Resend key');
  assert.match(actionsContent, /process\.env\.RESEND_API_KEY/);
});
