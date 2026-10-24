// Template Engine v2 guard (docs/MASTER_PLAN_2026-10-24.md section 3.9). A page saved before the engine existed must keep
// its validated data and its rendered markup byte for byte, and the CSS that styles it must not change. Hashes were
// recorded on the commit before any engine work; they change only on purpose:
//   GOLDEN_UPDATE=1 node --test tests/engine-legacy-golden.test.cjs
// and the new golden file is then part of the review.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const legacyTemplateProfiles = require('./fixtures/engine-legacy-profiles.json');

const root = path.resolve(__dirname, '..');
const goldenFile = path.join(__dirname, 'fixtures', 'engine-golden.json');
const update = process.env.GOLDEN_UPDATE === '1';

const imageMocks = {
  SafeImage: (props) => props.src ? React.createElement('img', { src: props.src, alt: props.alt || '', className: props.className, width: props.width, height: props.height }) : React.createElement('div', { 'data-image-fallback': true }),
  BrandMark: () => null,
  ProductThumb: (props) => props.src ? React.createElement('img', { src: props.src, className: 'profile-thumb', alt: '' }) : null,
};
// A fixed clock keeps scheduled blocks deterministic.
const mocks = { '@/components/SafeImage': imageMocks, '@/lib/schedule': { useScheduleNow: () => Date.parse('2026-10-24T12:00:00Z') } };
const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', mocks);
const { validateProfile } = loadTs('src/lib/validation/profile.ts');
const { validateTheme } = loadTs('src/lib/validation/theme.ts');
const { THEME_PRESETS } = loadTs('src/lib/themePresetCatalog.ts');
const { PRESENTATIONS } = loadTs('src/lib/themeTypes.ts');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const { alex } = loadTs('src/lib/fixture-alex.ts');
const { bloom } = loadTs('src/lib/fixture-bloom.ts');
const { kavinsky } = loadTs('src/lib/fixture-kavinsky.ts');
const { sarah } = loadTs('src/lib/fixture-sarah.ts');

const sha = (text) => crypto.createHash('sha256').update(text).digest('hex');
// Line endings differ between checkouts on Windows and Linux; the hash must not.
const normalized = (text) => text.replace(/\r\n/g, '\n');
const LAYOUTS = ['bento', 'editorial', 'sonic', 'local'];
const MODES = { published: {}, preview: { preview: true }, interactive: { preview: true, interactivePreview: true },
  editing: { preview: true, editing: { onEdit: () => {}, selectedTarget: { kind: 'name' } } } };
const LEGACY_TEMPLATE_IDS = ['canvas', 'persona', 'journal', 'frame', 'sound', 'motion', 'corner', 'practice',
  'market', 'relay', 'gather', 'learn', 'index', 'press', 'table', 'club', 'resume', 'launch'];

function sampleProfile(theme) {
  return { ...createBlankProfile('golden'), id: 'golden-sample', timezone: 'UTC', displayName: 'Golden Sample', bio: 'A page used to prove old pages do not change.', avatarUrl: 'https://example.com/avatar.webp',
    themeConfig: theme, blocks: [
      { id: 'h', type: 'header_text', title: 'Selected work', sortOrder: 0, isActive: true },
      { id: 'w', type: 'bento_card', title: 'A project', thumbnailUrl: 'https://example.com/work.webp', destinationUrl: 'https://example.com/work', sortOrder: 1, isActive: true },
      { id: 'c', type: 'link', title: 'Contact', destinationUrl: 'https://example.com/contact', sortOrder: 2, isActive: true },
    ] };
}

function corpus() {
  const cases = [];
  const add = (name, profile, layout) => cases.push({ name, profile, layout: layout || profile.archetypeId || 'bento' });
  for (const [name, value] of Object.entries({ alex, bloom, kavinsky, sarah })) add(`fixture:${name}`, value);
  for (const [id, profile] of Object.entries(legacyTemplateProfiles)) add(`template:${id}`, profile);
  for (const preset of THEME_PRESETS) {
    add(`preset:${preset.id}`, sampleProfile(validateTheme(preset.config)), 'bento');
    for (const presentation of PRESENTATIONS) add(`preset:${preset.id}+${presentation}`, sampleProfile({ ...validateTheme(preset.config), presentation }), 'bento');
  }
  const base = validateTheme({});
  add('cover:absent', sampleProfile({ ...base, headerLayout: 'hero' }), 'bento');
  add('cover:cleared', sampleProfile({ ...base, headerLayout: 'hero', coverImageUrl: '' }), 'bento');
  add('cover:set', sampleProfile({ ...base, headerLayout: 'hero', coverImageUrl: 'https://example.com/cover.webp' }), 'bento');
  add('layout:absent', sampleProfile(base), 'bento');
  for (const contentLayout of ['stack', 'grid', 'editorial', 'directory', 'agenda']) add(`contentLayout:${contentLayout}`, sampleProfile({ ...base, contentLayout }), 'bento');
  add('glass:false-without-buttonStyle', sampleProfile({ ...base, glassmorphism: false, buttonStyle: undefined }), 'bento');
  add('animateEntrance', sampleProfile({ ...base, animateEntrance: true, visualEffect: 'none' }), 'bento');
  for (const layout of LAYOUTS) add(`layout:${layout}`, sampleProfile(base), layout);
  return cases;
}

function measure() {
  const cases = {};
  for (const { name, profile, layout } of corpus()) {
    const entry = { profile: sha(JSON.stringify(validateProfile(profile))) };
    for (const [mode, props] of Object.entries(MODES)) {
      entry[mode] = sha(renderToStaticMarkup(React.createElement(ProfilePage, { profile, layout, ...props })));
    }
    cases[name] = entry;
  }
  return cases;
}

const LEGACY_CSS = ['profile.css', 'compositions.css', 'preview-editing.css', 'presentation.css', 'presentation-headers.css', 'presentation-cards.css'];
function measureCss() {
  const css = {};
  for (const file of LEGACY_CSS) css[file] = sha(normalized(fs.readFileSync(path.join(root, 'src/components/profile', file), 'utf8')));
  return css;
}

function writeGolden() {
  fs.mkdirSync(path.dirname(goldenFile), { recursive: true });
  fs.writeFileSync(goldenFile, JSON.stringify({ css: measureCss(), cases: measure() }, null, 1) + '\n');
}

if (update) writeGolden();
const golden = JSON.parse(fs.readFileSync(goldenFile, 'utf8'));

test('the corpus is large enough to mean something', () => {
  const names = Object.keys(golden.cases);
  assert.ok(names.length >= 100, `only ${names.length} cases`);
  for (const group of ['fixture:', 'template:', 'preset:', 'cover:', 'contentLayout:', 'layout:']) assert.ok(names.some((name) => name.startsWith(group)), group);
  assert.equal(names.filter((name) => name.startsWith('template:')).length, LEGACY_TEMPLATE_IDS.length, 'every legacy template is in the corpus');
});

test('frozen profiles cover the original 18 templates and retain their validated hashes', () => {
  const ids = [...LEGACY_TEMPLATE_IDS].sort();
  assert.deepEqual(Object.keys(legacyTemplateProfiles).sort(), ids);
  assert.deepEqual(Object.keys(golden.cases).filter(name => name.startsWith('template:')).sort(), ids.map(id => `template:${id}`));
  for (const [id, profile] of Object.entries(legacyTemplateProfiles)) {
    assert.equal(profile.id, `template-preview-${id}`);
    assert.equal(sha(JSON.stringify(validateProfile(profile))), golden.cases[`template:${id}`].profile, id);
  }
});

test('validated data and rendered markup of old pages are unchanged in every mode', () => {
  const now = measure();
  assert.deepEqual(Object.keys(now).sort(), Object.keys(golden.cases).sort(), 'the set of cases changed');
  const changed = [];
  for (const [name, entry] of Object.entries(now)) {
    for (const [kind, hash] of Object.entries(entry)) if (golden.cases[name]?.[kind] !== hash) changed.push(`${name} [${kind}]`);
  }
  assert.deepEqual(changed, [], `${changed.length} hashes changed; first: ${changed.slice(0, 5).join(', ')}`);
});

test('the legacy CSS files are untouched', () => {
  assert.deepEqual(measureCss(), golden.css);
});

test('every engine rule is scoped to data-engine="2"', () => {
  const dir = path.join(root, 'src/components/profile/engine');
  if (!fs.existsSync(dir)) return;
  for (const file of fs.readdirSync(dir).filter((name) => name.endsWith('.css'))) {
    const source = normalized(fs.readFileSync(path.join(dir, file), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
    // Selector lists: the text before each "{" that is not an at-rule header or a keyframe step.
    const selectors = [...source.matchAll(/([^{}]+)\{/g)].map((match) => match[1].trim()).filter((text) => text && !text.startsWith('@') && !/^(from|to|\d+(\.\d+)?%)(\s*,\s*(from|to|\d+(\.\d+)?%))*$/.test(text));
    for (const list of selectors) {
      for (const selector of list.split(',').map((part) => part.trim()).filter(Boolean)) {
        assert.match(selector, /\[data-engine=["']?2["']?\]/, `${file}: unscoped selector "${selector}"`);
      }
    }
  }
});
