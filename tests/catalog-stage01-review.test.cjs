const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { VisualProfilePage, profile } = require('./visual-renderer-harness.cjs');
const { getTemplateDefinition } = loadTs('src/lib/templates/model.ts', { __globals: { structuredClone } });
const { pageDisclosure } = loadTs('src/lib/commerce/disclosure.ts');
const { resetAppearanceSection } = loadTs('src/lib/studio/themeReset.ts', { __globals: { structuredClone } });
const { restyleWithVisualDesign } = loadTs('src/lib/visualDesigns/restyle.ts');
const { pushThemeHistory, popThemeHistory } = loadTs('src/lib/studio/themeHistory.ts');

function elements(tree, predicate) {
  if (!tree || typeof tree !== 'object') return [];
  return [...(predicate(tree) ? [tree] : []), ...React.Children.toArray(tree.props?.children).flatMap(child => elements(child, predicate))];
}
function hookState() {
  const slots = [];
  let index = 0;
  const hooks = { ...React, useState(initial) {
    const slot = index++;
    if (!(slot in slots)) slots[slot] = typeof initial === 'function' ? initial() : initial;
    return [slots[slot], value => { slots[slot] = typeof value === 'function' ? value(slots[slot]) : value; }];
  }, useEffect() {}, useRef: () => ({ current: null }) };
  return { hooks, render(callback) { index = 0; return callback(); } };
}

const productBlock = (relationship, extra = {}) => ({ id: relationship, type: 'link', title: 'Piece', destinationUrl: 'https://example.com/item', sortOrder: 0, isActive: true,
  metadata: { product: { v: 1, relationship, merchant: 'Studio' } }, ...extra });

test('Appearance forwards every visual Try button without changing commerce content', () => {
  const tries = [];
  const applied = [];
  const { AppearancePanel } = loadTs('src/components/studio/AppearancePanel.tsx', { __globals: { structuredClone } });
  const source = { themeConfig: getTemplateDefinition('canvas').themeConfig, blocks: [productBlock('affiliate')], pageLayout: { enabled: true, sections: [{ id: 'shop' }] } };
  const tree = AppearancePanel({ profile: source, entry: 'templates', tryingTemplateId: null, appearanceLocked: false, canUndoTheme: false,
    onEntryChange() {}, onTryTemplate() {}, onTryVisualDesign: (revision, layout) => tries.push([revision, layout]), applyTheme: theme => applied.push(theme),
    applyAppearance() {}, undoTheme() {}, beginAppearanceEdit() {}, endAppearanceEdit() {} });
  const panel = elements(tree, node => node.type?.name === 'TemplateRestylePanel')[0];
  assert.equal(typeof panel.props.onTryVisualDesign, 'function');
  const buttons = elements(panel.type(panel.props), node => node.type === 'button' && node.props['data-visual-design-id']);
  assert.equal(buttons.length, 8);
  for (const button of buttons) button.props.onClick({ currentTarget: { id: button.props['data-visual-design-id'] } });
  assert.equal(tries.length, 8);
  assert.deepEqual(tries.map(item => item[0]).sort(), ['lens:v1', 'lens:v1', 'mallow:v1', 'mallow:v1', 'relief:v1', 'relief:v1', 'signal:v1', 'signal:v1']);
  assert.equal(applied.length, 0);
  assert.equal(source.blocks[0].metadata.product.relationship, 'affiliate');
  assert.equal(source.pageLayout.enabled, true);
});

test('visual design restyle keeps products, custom layout and shop display', () => {
  const source = { ...profile('signal:v1'), blocks: [productBlock('sponsored')], pageLayout: { enabled: true, sections: [{ id: 'shop' }] },
    themeConfig: { ...profile('signal:v1').themeConfig, productView: 'compact', catalogDensity: 'compact' } };
  const next = restyleWithVisualDesign('relief:v1', source, 'directory');
  assert.equal(next.blocks[0].metadata.product.relationship, 'sponsored');
  assert.equal(next.pageLayout.sections[0].id, 'shop');
  assert.equal(next.themeConfig.productView, 'compact');
  assert.equal(next.themeConfig.catalogDensity, 'compact');
  assert.equal(next.themeConfig.designRevision, 'relief:v1');
});

test('Styles Reset section restores a visual design color and undo returns the creator color', () => {
  const state = hookState();
  const { InspectorPanel } = loadTs('src/components/studio/inspector/InspectorPanel.tsx', { react: state.hooks, __globals: { structuredClone },
    './InspectorFocus': { useInspectorFocusRequest: () => ({ pending: null, acknowledge() {} }) } });
  const theme = { designRevision: 'signal:v1', bgColor: '#123456', titleColor: '#17171A', fontFamily: 'inter', coverImageUrl: 'https://example.com/cover.webp' };
  const applied = [];
  const props = { profile: { id: 'mine', blocks: [], themeConfig: theme }, applyTheme(next) { applied.push(next); }, beginAppearanceEdit() {}, endAppearanceEdit() {} };
  const panel = state.render(() => InspectorPanel(props));
  // Colour is always open: its group renders without a click first.
  const colour = elements(panel, node => node.type?.name === 'InspectorColour')[0];
  elements(colour.props.group('colors'), node => node.props.className === 'studio-style-reset')[0].props.onClick();
  assert.equal(applied.at(-1).bgColor, '#F7F1D0');
  assert.equal(applied.at(-1).coverImageUrl, 'https://example.com/cover.webp');
  const history = pushThemeHistory([], { archetypeId: 'bento', themeConfig: theme });
  const undone = popThemeHistory(history);
  assert.equal(undone.restored.themeConfig.bgColor, '#123456');
  assert.equal(resetAppearanceSection({ ...theme, coverImageUrl: '' }, ['coverImageUrl']).coverImageUrl, '');
});

test('visual profiles render one page-level product disclosure', () => {
  const render = (blocks, extra = {}) => renderToStaticMarkup(React.createElement(VisualProfilePage, { profile: { ...profile('signal:v1', extra), blocks }, layout: 'bento' }));
  const affiliate = render([productBlock('affiliate')]);
  assert.match(affiliate, /data-product-disclosure="true"/);
  assert.match(affiliate, /affiliate links/);
  assert.equal(affiliate.match(/data-product-disclosure/g).length, 1);
  assert.match(render([productBlock('sponsored')]), /sponsored or were gifted/);
  assert.match(render([productBlock('affiliate'), productBlock('sponsored')]), /affiliate or sponsored/);
  assert.match(render([productBlock('affiliate')], { }), /affiliate links/);
  const custom = render([productBlock('affiliate')]);
  assert.match(custom, /data-shop-view|visual-profile/);
  const withCustom = { ...profile('signal:v1'), blocks: [productBlock('affiliate')], commerce: { disclosureText: 'Creator disclosure for this page.' } };
  assert.match(renderToStaticMarkup(React.createElement(VisualProfilePage, { profile: withCustom, layout: 'bento' })), /Creator disclosure for this page/);
  assert.doesNotMatch(render([productBlock('affiliate', { isActive: false })]), /data-product-disclosure/);
  assert.doesNotMatch(render([productBlock('own')]), /data-product-disclosure/);
  const now = Date.parse('2026-10-24T12:00:00Z');
  const future = productBlock('affiliate', { scheduleStart: '2026-11-01T00:00:00Z' });
  const expired = productBlock('sponsored', { scheduleEnd: '2026-10-01T00:00:00Z' });
  assert.equal(pageDisclosure({ blocks: [future] }, now), undefined);
  assert.equal(pageDisclosure({ blocks: [expired] }, now), undefined);
  const marked = render([productBlock('affiliate')]);
  assert.match(marked, /data-shop-density|visual-signal/);
});

test('visual pages without shop fields keep the existing lead form id', () => {
  const { VisualProfilePage: Page } = loadTs('src/components/profile/visual/VisualProfilePage.tsx');
  const page = { id: 'x', username: 'shop', displayName: 'Shop', socials: [], themeConfig: { designRevision: 'signal:v1' },
    blocks: [{ id: 'lead', type: 'lead_capture', title: 'Join', sortOrder: 0, isActive: true }] };
  const html = renderToStaticMarkup(React.createElement(Page, { profile: page, layout: 'bento' }));
  assert.equal(html.match(/<input id="([^"]+)"/)?.[1], '_R_1b_');
  assert.doesNotMatch(html, /data-product-disclosure|data-shop-/);
});

test('visual pages carry shop density for the shared compact spacing rules', () => {
  const html = renderToStaticMarkup(React.createElement(VisualProfilePage, {
    profile: profile('signal:v1', { catalogDensity: 'compact', productView: 'compact' }), layout: 'bento' }));
  assert.match(html, /data-shop-density="compact"/);
  assert.match(html, /data-shop-view="compact"/);
});
