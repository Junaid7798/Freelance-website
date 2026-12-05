const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function read(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function listSrcFiles(dir = path.join(ROOT, 'src')) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listSrcFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

test('source files have zero em-dashes or en-dashes', () => {
  for (const file of listSrcFiles()) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(content.includes('\u2014'), false, `Found em-dash in ${file}`);
    assert.equal(content.includes('\u2013'), false, `Found en-dash in ${file}`);
  }
});

test('kill-list phrases and fake claims are absent across all source copy', () => {
  const banned = [
    'time back',
    'move faster',
    'not an it department',
    'five ways',
    'built and shipped',
    'seamless',
    'leverage',
    'empower',
    'cutting-edge',
    'guaranteed roi',
    '10x revenue',
    '#1 agency',
    'trusted by 500+',
    '99.9%',
  ];

  for (const file of listSrcFiles()) {
    const lower = fs.readFileSync(file, 'utf8').toLowerCase();
    for (const phrase of banned) {
      assert.equal(lower.includes(phrase), false, `Found banned phrase "${phrase}" in ${file}`);
    }
  }
});

test('no uppercase tracking eyebrow labels remain in components or pages', () => {
  for (const file of listSrcFiles()) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(
      /uppercase\s+tracking-\[/.test(content),
      false,
      `Found uppercase tracking eyebrow pattern in ${file}`,
    );
  }
});

test('real product screenshots exist in public/work and AI-generated images are gone', () => {
  const expectedScreenshots = [
    'public/work/browsertoolset.png',
    'public/work/browsertoolset-tools.png',
    'public/work/khatalens.png',
    'public/work/khatalens-workflow.png',
    'public/work/flought-builder.webp',
    'public/work/flought-choose.webp',
  ];
  for (const rel of expectedScreenshots) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `Missing screenshot: ${rel}`);
  }
  assert.equal(fs.existsSync(path.join(ROOT, 'public/images')), false, 'Legacy AI public/images still exists');
});

test('facts stay specific and private builds stay private', () => {
  const site = read('src/content/site.ts');
  const assistant = read('src/lib/assistant.ts');
  assert.equal(site.includes('github.com'), false);
  assert.equal(assistant.includes('github.com'), false);
  assert.equal(site.includes('147'), false);
  assert.match(site, /142 free tools/);
  assert.match(site, /https:\/\/khatalens\.com/);
  assert.equal(site.includes('khatalense.com'), false);
  assert.match(site, /Private build, demo on request/);
  assert.match(site, /name: 'Junaid Khan'/);
  assert.equal(fs.existsSync(path.join(ROOT, 'src/app/process')), false);
  assert.equal(fs.existsSync(path.join(ROOT, 'src/app/services/[slug]')), false);
});

test('no visible TODO placeholders remain anywhere in src', () => {
  for (const file of listSrcFiles()) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(/\bTODO\b/.test(content), false, `Found TODO marker in ${file}`);
  }
});

test('supabase packages, workflow card, and legacy routes are removed', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.dependencies['@supabase/ssr'], undefined);
  assert.equal(pkg.dependencies['@supabase/supabase-js'], undefined);
  assert.ok(pkg.dependencies.motion);
  assert.ok(pkg.dependencies['@vercel/analytics']);

  const removed = [
    'supabase',
    'src/app/studio',
    'src/app/account',
    'src/app/admin',
    'src/app/pricing',
    'src/components/AutomationFlowDiagram.tsx',
    'src/components/HeroBackdrop.tsx',
  ];
  for (const rel of removed) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), false, `Removed file/dir still exists: ${rel}`);
  }
});

test('no postal address or hard-coded resend key in source', () => {
  const siteContent = read('src/content/site.ts');
  assert.match(siteContent, /India, working worldwide/);
  const actionsContent = read('src/app/contact/actions.ts');
  assert.equal(/re_[a-zA-Z0-9]{16,}/.test(actionsContent), false, 'Possible hard-coded Resend key');
  assert.match(actionsContent, /process\.env\.RESEND_API_KEY/);
});

test('particle shape buffers generate finite coordinates across all 5 formations', () => {
  const ts = require('typescript');
  const source = read('src/components/webgl/particleShapes.ts');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const mod = { exports: {} };
  const fn = new Function('exports', 'require', 'module', transpiled.outputText);
  fn(mod.exports, require, mod);
  const buffers = mod.exports.buildParticleBuffers(200);
  assert.equal(buffers.count, 200);
  for (const key of ['chaos', 'knot', 'pulse', 'streamlines', 'browser', 'randoms']) {
    assert.equal(buffers[key].length, 600);
    for (let i = 0; i < buffers[key].length; i++) {
      assert.equal(Number.isFinite(buffers[key][i]), true, `Non-finite float in ${key}[${i}]`);
    }
  }
});
