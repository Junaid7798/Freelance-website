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
    'public/work/khatalense.png',
    'public/work/khatalens-workflow.png',
    'public/work/localflow.png',
    'public/work/localflow-dictionary.png',
    'public/work/flought-builder.webp',
    'public/work/flought-choose.webp',
  ];
  for (const rel of expectedScreenshots) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `Missing screenshot: ${rel}`);
  }
  assert.equal(fs.existsSync(path.join(ROOT, 'public/images')), false, 'Legacy AI public/images still exists');
});

test('no visible TODO placeholders remain anywhere in src', () => {
  for (const file of listSrcFiles()) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(/\bTODO\b/.test(content), false, `Found TODO marker in ${file}`);
  }
});

test('supabase packages, legacy routes, and removed scroll-pin canvases are absent', () => {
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
    'src/components/ChaosStorySection.tsx',
    'src/components/webgl/ChaosToSignalCanvas.tsx',
    'src/components/webgl/FooterWordmarkCanvas.tsx',
    'src/components/webgl/particleShapes.ts',
  ];
  for (const rel of removed) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), false, `Removed file/dir still exists: ${rel}`);
  }
});

test('no postal address or hard-coded resend key in source and founder identity is present', () => {
  const siteContent = read('src/content/site.ts');
  assert.match(siteContent, /India, working worldwide/);
  assert.match(siteContent, /name:\s*'Junaid'/);
  const actionsContent = read('src/app/contact/actions.ts');
  assert.equal(/re_[a-zA-Z0-9]{16,}/.test(actionsContent), false, 'Possible hard-coded Resend key');
  assert.match(actionsContent, /process\.env\.RESEND_API_KEY/);
});

test('upgraded typography drops mixed Newsreader serif and uses unified grotesk stack', () => {
  const layout = read('src/app/layout.tsx');
  assert.equal(layout.includes('Newsreader'), false, 'Legacy Newsreader mixed serif font still imported');
  assert.match(layout, /Space_Grotesk/);
  assert.match(layout, /Geist/);
});

test('brand SVGs use Signal Orange palette and legacy google-g asset is removed', () => {
  for (const rel of [
    'public/flought-mark.svg',
    'public/assets/brand/flought-lockup.svg',
    'public/assets/brand/flought-lockup-reverse.svg',
  ]) {
    const svg = read(rel);
    assert.match(svg, /#FF5B1F/);
    assert.equal(/#6F8CFF|#3155E7/i.test(svg), false, `Legacy blue found in ${rel}`);
  }
  assert.equal(fs.existsSync(path.join(ROOT, 'public/assets/brand/google-g.png')), false);
});
