const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { mocks: engineMocks, block: engineBlock, profile: engineProfile, render: renderEngine } = require('./engine-render-harness.cjs');

const globals = { __globals: { crypto, structuredClone } };
const legacyMocks = { ...engineMocks, '@/components/SafeImage': { ...engineMocks['@/components/SafeImage'], ProductThumb: props => props.src ? React.createElement('img', { src: props.src, alt: '', className: 'profile-thumb' }) : null } };
const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', legacyMocks);
const { fullWidthGridCards, pairHalves, resolveBlockShape } = loadTs('src/components/profile/presentation.ts');
const { appearanceScope } = loadTs('src/lib/studio/appearanceScope.ts');
const { SHAPE_COPY, SHAPE_OPTIONS, shapeGate, shownShape, shapeNeedsImage, supportsShape } = loadTs('src/lib/studio/blockShapes.ts');
const { createBlankProfile, duplicateBlock } = loadTs('src/lib/studio/model.ts', globals);
const { validateBlocks } = loadTs('src/lib/validation/blocks.ts');
const { recordContent, undoContent, EMPTY_CONTENT_HISTORY } = loadTs('src/lib/studio/contentHistory.ts', globals);
const { PRESENTATIONS } = loadTs('src/lib/themeTypes.ts');

const IMAGE = 'https://example.com/photo.webp';
const link = (id, extra = {}, metadata) => ({ id, type: 'link', title: id, destinationUrl: `https://example.com/${id}`, sortOrder: 0, isActive: true, ...(metadata ? { metadata } : {}), ...extra });
const half = (id, extra = {}) => link(id, extra, { layout: 'half' });
const ids = set => [...set].sort();

function page(blocks, theme = {}, extra = {}) {
  return { ...createBlankProfile('shapes'), id: 'shapes', timezone: 'UTC', displayName: 'Shapes', themeConfig: theme, blocks: blocks.map((block, index) => ({ ...block, sortOrder: index })) , ...extra };
}
const html = (own, props = {}) => renderToStaticMarkup(React.createElement(ProfilePage, { profile: own, layout: 'bento', ...props }));
const stripLayout = blocks => blocks.map(block => {
  if (!block.metadata) return block;
  const metadata = { ...block.metadata };
  delete metadata.layout;
  return { ...block, metadata };
});

test('pairHalves pairs consecutive halves and leaves a lone half unpaired', () => {
  assert.deepEqual(ids(pairHalves([half('a'), half('b')])), []);
  assert.deepEqual(ids(pairHalves([half('a'), half('b'), half('c')])), ['c'], 'an odd last half takes the row');
  assert.deepEqual(ids(pairHalves([half('a')])), ['a']);
  assert.deepEqual(ids(pairHalves([])), []);
});

test('pairHalves restarts after any block that is not a half', () => {
  const header = { id: 'h', type: 'header_text', title: 'h', sortOrder: 0, isActive: true };
  assert.deepEqual(ids(pairHalves([half('a'), link('row'), half('b'), half('c')])), ['a']);
  assert.deepEqual(ids(pairHalves([half('a'), header, half('b'), half('c'), half('d')])), ['a', 'd']);
  assert.deepEqual(ids(pairHalves([link('x'), half('a'), half('b'), link('y')])), []);
  const spotlight = half('s', { isSpotlight: true });
  assert.deepEqual(ids(pairHalves([spotlight, half('b')])), [], 'a spotlight still pairs');
});

test('pairHalves ignores hidden blocks, so neighbours pair across them', () => {
  assert.deepEqual(ids(pairHalves([half('a'), half('gone', { isActive: false }), half('b')])), []);
  assert.deepEqual(ids(pairHalves([half('gone', { isActive: false }), half('a')])), ['a']);
});

test('pairHalves uses the resolver it is given', () => {
  assert.deepEqual(ids(pairHalves([link('a'), link('b'), link('c')], () => 'half')), ['c']);
  assert.deepEqual(ids(pairHalves([half('a'), half('b')], () => undefined)), []);
});

test('fullWidthGridCards keeps its recorded output', () => {
  const visual = (id, extra = {}, metadata) => link(id, { thumbnailUrl: IMAGE, ...extra }, metadata);
  const plain = [link('a'), link('b'), link('c')];
  assert.deepEqual([...fullWidthGridCards(plain)], [], 'no presentation, no full-width cards');
  assert.deepEqual([...fullWidthGridCards(plain, 'portrait')], ['c']);
  assert.deepEqual([...fullWidthGridCards([link('a'), link('b')], 'portrait')], []);
  const mixed = [visual('v'), link('a'), link('b'), link('c', { isSpotlight: true }), link('d'), { id: 'h', type: 'header_text', title: 'h', sortOrder: 0, isActive: true }, link('e')];
  assert.deepEqual([...fullWidthGridCards(mixed, 'portrait')], ['v', 'c', 'd', 'e']);
  assert.deepEqual([...fullWidthGridCards([visual('v'), link('a'), link('b')], 'portfolio')], ['v', 'a', 'b']);
  assert.deepEqual([...fullWidthGridCards([link('a', {}, { colSpan: 2 }), link('b')], 'media')], ['a', 'b']);
});

test('resolveBlockShape honours stack only and falls back to a row without a picture', () => {
  const wanted = (layout, extra = {}, type = 'link') => link('x', { type, ...extra }, { layout });
  assert.equal(resolveBlockShape(wanted('half'), undefined), 'half');
  assert.equal(resolveBlockShape(wanted('half'), 'stack'), 'half');
  for (const arrangement of ['grid', 'editorial', 'directory', 'agenda']) assert.equal(resolveBlockShape(wanted('half'), arrangement), undefined, arrangement);
  assert.equal(resolveBlockShape(link('x'), 'stack'), undefined);
  assert.equal(resolveBlockShape(wanted('thumbnail'), 'stack'), 'list');
  assert.equal(resolveBlockShape(wanted('feature'), 'stack'), 'list');
  assert.equal(resolveBlockShape(wanted('feature', { thumbnailUrl: IMAGE }), 'stack'), 'feature');
  assert.equal(resolveBlockShape(wanted('thumbnail', { thumbnailUrl: IMAGE }, 'bento_card'), 'stack'), 'thumbnail');
  assert.equal(resolveBlockShape(wanted('half', {}, 'map_location'), 'stack'), undefined, 'only links and cards take a shape');
});

test('markup carries no shape attribute when no block has a layout (legacy output is unchanged)', () => {
  const blocks = [link('a', { thumbnailUrl: IMAGE }), link('b', { isSpotlight: true }), { ...link('c', { type: 'bento_card', thumbnailUrl: IMAGE }), metadata: { colSpan: 2 } }];
  for (const presentation of [undefined, ...PRESENTATIONS]) for (const contentLayout of [undefined, 'stack', 'grid']) {
    const theme = { ...(presentation ? { presentation } : {}), ...(contentLayout ? { contentLayout } : {}) };
    const markup = html(page(blocks, theme));
    assert.doesNotMatch(markup, /data-block-layout|data-block-shapes|data-unpaired/, `${presentation} ${contentLayout}`);
  }
});

test('a layout that cannot apply leaves the markup identical to the page without layouts', () => {
  const withLayouts = [half('a', { thumbnailUrl: IMAGE }), half('b'), link('c', { thumbnailUrl: IMAGE }, { layout: 'feature' })];
  for (const contentLayout of ['grid', 'editorial', 'directory', 'agenda']) {
    for (const mode of [{}, { preview: true }]) {
      const theme = { contentLayout, presentation: 'portrait' };
      assert.equal(html(page(withLayouts, theme), mode), html(page(stripLayout(withLayouts), theme), mode), contentLayout);
    }
  }
});

test('attributes appear only when a layout is set', () => {
  const markup = html(page([half('a', { thumbnailUrl: IMAGE }), half('b'), half('c'), link('d', { thumbnailUrl: IMAGE }, { layout: 'feature' }), link('e', {}, { layout: 'thumbnail' }), link('f')]));
  assert.match(markup, /<div class="profile-blocks" data-block-shapes="half">/);
  const item = id => markup.split('<div class="profile-content-item"').find(part => part.includes(`>${id}</h2>`)) || '';
  assert.match(item('a'), /data-block-layout="half"/);
  assert.doesNotMatch(item('a'), /data-unpaired/);
  assert.doesNotMatch(item('b'), /data-unpaired/);
  assert.match(item('c'), /data-block-layout="half" data-unpaired="true"/);
  assert.match(item('d'), /data-block-layout="feature"/);
  assert.match(item('e'), /data-block-layout="list"/, 'a thumbnail layout without a picture is a plain row');
  assert.doesNotMatch(item('f'), /data-block-layout/);
  const flow = html(page([link('a', {}, { layout: 'list' })]));
  assert.match(flow, /data-block-shapes="flow"/);
  assert.doesNotMatch(flow, /data-unpaired/);
});

test('an explicit layout replaces the card size for the wide card and data-featured', () => {
  const card = (layout, colSpan, extra = {}) => ({ ...link('wide', { type: 'bento_card', thumbnailUrl: IMAGE, ...extra }), metadata: { colSpan, ...(layout ? { layout } : {}) } });
  const legacy = html(page([card(undefined, 2)]));
  assert.match(legacy, /profile-featured/);
  assert.match(legacy, /data-featured="true"/);
  assert.match(legacy, /profile-card-cover/);
  const row = html(page([card('list', 2)]));
  assert.doesNotMatch(row, /profile-featured|data-featured|profile-card-cover/, 'Row overrides a wide card');
  const feature = html(page([card('feature', 1)]));
  assert.match(feature, /profile-featured/);
  assert.match(feature, /data-featured="true"/);
  assert.match(feature, /profile-card-cover/);
  const plainLink = html(page([link('wide', { thumbnailUrl: IMAGE }, { layout: 'feature' })]));
  assert.match(plainLink, /profile-card-cover/, 'a link can take the big image');
  assert.match(html(page([card('list', 1, { isSpotlight: true })])), /data-featured="true"/, 'a spotlight still combines with Row');
  assert.match(html(page([card('half', 1, { isSpotlight: true })])), /profile-spotlight/);
});

test('shape treatments follow the presentation and fall back without a picture', () => {
  const cover = html(page([link('x', { thumbnailUrl: IMAGE }, { layout: 'feature' })], { presentation: 'portfolio' }));
  assert.match(cover, /data-card-treatment="image"/);
  const thumb = html(page([link('x', { thumbnailUrl: IMAGE }, { layout: 'thumbnail' })], { presentation: 'portfolio' }));
  assert.match(thumb, /data-card-treatment="row"/, 'a thumbnail shape wins over an image-led presentation');
  assert.doesNotMatch(thumb, /profile-card-cover/);
  assert.match(thumb, /class="profile-thumb"/);
  const text = html(page([link('x', {}, { layout: 'feature' })], { presentation: 'portfolio' }));
  assert.doesNotMatch(text, /profile-card-cover|data-card-treatment="image"/);
  const base = html(page([link('x', { thumbnailUrl: IMAGE })], { presentation: 'portfolio' }));
  assert.match(base, /data-card-treatment="image"/, 'no layout keeps the presentation look');
});

test('the Template Engine renderer ignores the field', () => {
  const blocks = (layout, extra = {}) => [engineBlock('one', 'link', { thumbnailUrl: IMAGE, ...(layout ? { metadata: { layout } } : {}), ...extra }), engineBlock('two', 'link', layout ? { metadata: { layout } } : {})];
  for (const template of ['canvas', 'journal', 'market']) {
    const without = renderEngine({ ...engineProfile(template), blocks: blocks() });
    for (const layout of ['list', 'thumbnail', 'feature', 'half']) {
      const markup = renderEngine({ ...engineProfile(template), blocks: blocks(layout) });
      assert.equal(markup, without, `${template} ${layout}`);
      assert.doesNotMatch(markup, /data-block-layout|data-block-shapes|data-unpaired/);
    }
  }
});

test('appearanceScope.blockShapes needs the older renderer and the single-column arrangement', () => {
  const scope = theme => appearanceScope(theme).blockShapes;
  assert.equal(scope({}), true, 'no arrangement set is the single column');
  assert.equal(scope({ contentLayout: 'stack' }), true);
  for (const contentLayout of ['grid', 'editorial', 'directory', 'agenda']) assert.equal(scope({ contentLayout }), false, contentLayout);
  assert.equal(scope({ composition: 'canvas:v2' }), false);
  assert.equal(scope({ composition: 'canvas:v2', contentLayout: 'stack' }), false);
  assert.equal(scope({ composition: 'journal:v2', contentLayout: 'editorial' }), false);
});

test('the strip gate and its copy match the spec', () => {
  assert.equal(shapeGate({}), 'ready');
  assert.equal(shapeGate({ contentLayout: 'stack' }), 'ready');
  assert.equal(shapeGate({ contentLayout: 'grid' }), 'arrangement');
  assert.equal(shapeGate({ composition: 'canvas:v2' }), 'engine');
  assert.equal(shapeGate({ composition: 'canvas:v2', contentLayout: 'grid' }), 'engine');
  assert.equal(SHAPE_COPY.engine, 'Your template arranges items itself.');
  assert.equal(SHAPE_COPY.arrangement, 'Shapes work with the Stack arrangement.');
  assert.equal(SHAPE_COPY.switched, 'Arrangement changed to Stack. Undo it in Appearance.');
  assert.equal(SHAPE_COPY.needsImage, 'Add a thumbnail below to show the image. Until then it appears as a row.');
  assert.deepEqual(JSON.parse(JSON.stringify(SHAPE_OPTIONS.map(option => [option.value, option.label]))), [['list', 'Row'], ['thumbnail', 'Thumbnail'], ['feature', 'Big image'], ['half', 'Half width']]);
});

test('the strip shows the right default and hint', () => {
  assert.equal(shownShape(link('a')), 'list');
  assert.equal(shownShape({ ...link('a', { type: 'bento_card' }), metadata: { colSpan: 2 } }), 'feature');
  assert.equal(shownShape({ ...link('a'), metadata: { colSpan: 2 } }), 'list', 'only bento cards default to a big image');
  assert.equal(shownShape(link('a', {}, { layout: 'half' })), 'half');
  assert.equal(shapeNeedsImage(link('a', {}, { layout: 'thumbnail' })), true);
  assert.equal(shapeNeedsImage(link('a', { thumbnailUrl: IMAGE }, { layout: 'thumbnail' })), false);
  assert.equal(shapeNeedsImage(link('a', {}, { layout: 'half' })), false);
  assert.equal(supportsShape(link('a')), true);
  assert.equal(supportsShape({ ...link('a'), type: 'bento_card' }), true);
  for (const type of ['header_text', 'media_embed', 'social_strip', 'map_location', 'whatsapp_chat', 'lead_capture']) assert.equal(supportsShape({ ...link('a'), type }), false, type);
});

test('the strip is wired into the open row editor, shown first and hiding Card size', () => {
  const editor = fs.readFileSync(path.join(__dirname, '..', 'src/components/studio/BlockEditor.tsx'), 'utf8');
  assert.ok(editor.indexOf('<BlockLayoutStrip') < editor.indexOf('label={block.type === \'header_text\''), 'the strip comes before the first field');
  assert.match(editor, /Card size/);
  assert.match(editor, /showsCardSize\(block, strip\?\.gate\)/);
  const strip = fs.readFileSync(path.join(__dirname, '..', 'src/components/studio/BlockLayoutStrip.tsx'), 'utf8');
  assert.match(strip, /role="radiogroup"/);
  assert.match(strip, /type="radio"/);
  assert.match(strip, /<fieldset disabled=\{disabled\}/);
  assert.match(strip, /Switch to Stack/);
  const panel = fs.readFileSync(path.join(__dirname, '..', 'src/components/studio/ContentPanel.tsx'), 'utf8');
  assert.match(panel, /commitBlocks\('shape'/);
  assert.match(panel, /onReveal\(block\.id\)/);
});

test('a shape change is one content-history step and undo restores the old layout', () => {
  const before = { blocks: [link('a'), link('b', {}, { layout: 'thumbnail', colSpan: 1 })], socials: [] };
  const after = { blocks: before.blocks.map(item => item.id === 'b' ? { ...item, metadata: { ...item.metadata, layout: 'half' } } : item), socials: [] };
  const state = recordContent(EMPTY_CONTENT_HISTORY, before, 'shape', 'b');
  assert.equal(state.history.length, 1);
  const step = undoContent(state, after);
  assert.equal(step.entry.action, 'shape');
  assert.equal(step.snapshot.blocks[1].metadata.layout, 'thumbnail');
  assert.equal(step.snapshot.blocks[1].metadata.colSpan, 1, 'other metadata survives');
});

test('layout survives duplication and validation', () => {
  const original = [link('a', { thumbnailUrl: IMAGE }, { layout: 'half', colSpan: 2 })];
  const copy = duplicateBlock(original, 'a')[1];
  assert.equal(copy.metadata.layout, 'half');
  assert.equal(copy.metadata.colSpan, 2);
  copy.metadata.layout = 'list';
  assert.equal(original[0].metadata.layout, 'half', 'the copy owns its metadata');
  const round = validateBlocks(JSON.parse(JSON.stringify(original)));
  assert.equal(round[0].metadata.layout, 'half');
  assert.equal(validateBlocks([{ ...original[0], metadata: { layout: 'giant' } }])[0].metadata.layout, undefined, 'unknown layouts are dropped');
});

test('shape CSS is a separate file, scoped away from engine pages and never touches the legacy files', () => {
  const root = path.join(__dirname, '..', 'src/components/profile');
  const css = fs.readFileSync(path.join(root, 'block-shapes.css'), 'utf8');
  const rules = css.split('\n').filter(line => line.trim() && !line.startsWith('/*') && !line.startsWith(' ') && !line.startsWith('}') && !line.startsWith('@'));
  assert.ok(rules.length > 8);
  for (const line of rules) assert.match(line, /^:where\(\.profile-page:not\(\[data-engine="2"\]\)\)/, line.slice(0, 80));
  assert.match(css, /data-block-layout=half\]:not\(\[data-unpaired\]\)/);
  assert.match(fs.readFileSync(path.join(root, 'ProfilePage.tsx'), 'utf8'), /import '\.\/block-shapes\.css';/);
  for (const line of rules) assert.match(line, /data-block-layout|data-block-shapes/, `needs a shape attribute: ${line.slice(0, 80)}`);
  assert.match(css, /feature\] \.profile-card \.profile-card-row \{ padding: 16px var\(--shape-pad\)/, 'feature text follows the card padding');
  for (const [query, pad] of [['min-width: 500px', '22px'], ['max-width: 340px', '14px']]) assert.match(css, new RegExp(`@container \\(${query}\\) \\{\\s*[^}]*--shape-pad: ${pad}`), query);
  assert.match(css, /profile-density-compact \.profile-content-item\[data-block-layout\] \{ --shape-pad: 12px/);
  assert.match(css, /\[data-block-layout=half\]\[data-unpaired\]\) \.profile-card \.profile-thumb \{ width: 88px/, 'a lone half is drawn as a thumbnail row');
  assert.match(css, /half\]:not\(\[data-unpaired\]\) \.profile-card-arrow \{ display: block/, 'a paired half keeps its arrow');
  assert.match(css, /half\]:not\(\[data-unpaired\]\) \.profile-card \.profile-card-title \{[^}]*font-weight: 600/, 'one title weight inside a pair');
  for (const file of ['profile.css', 'compositions.css', 'preview-editing.css', 'presentation.css', 'presentation-headers.css', 'presentation-cards.css']) {
    assert.doesNotMatch(fs.readFileSync(path.join(root, file), 'utf8'), /data-block-layout|data-block-shapes/, file);
  }
});
