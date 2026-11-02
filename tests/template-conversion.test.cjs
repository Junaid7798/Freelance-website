const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements, studioExpand } = require('./studio-hook-harness.cjs');
const expandPreview = tree => studioExpand(tree, ['TrialActions']);
const { builderProfile } = require('./builder-profile-fixture.cjs');

const globals = { crypto, structuredClone, window: { addEventListener() {}, removeEventListener() {}, requestAnimationFrame: callback => callback(), matchMedia: () => ({ matches: false }), scrollY: 0, scrollTo() {} },
  document: { querySelector: () => null, getElementById: () => ({ focus() {} }) } };
const conversion = loadTs('src/lib/templates/conversion.ts', { __globals: globals });
const { convertToTemplate, canConvertProfile, conversionBlockedReason, getTemplateConversion, TEMPLATE_CONVERSIONS, groupRuns, resolveFidelity, centralLoss } = conversion;
const { validateProfile } = loadTs('src/lib/validation/profile.ts', { __globals: globals });
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const { TEMPLATES } = loadTs('src/lib/templates/catalog.ts', { __globals: globals });
const { TEMPLATE_IDS } = loadTs('src/lib/templates/identifiers.ts', { __globals: globals });
const { seedPageLayout } = loadTs('src/lib/studio/pageLayout.ts', { __globals: globals });

const FULL = { layoutWrites: true, builderLayout: true };
const NO_BUILDER = { layoutWrites: true, builderLayout: false };
const PAUSED = { layoutWrites: false, builderLayout: false };
const plain = value => JSON.parse(JSON.stringify(value));
const IMAGE = 'https://images.example.com/photo.jpg';

const product = (id, extra = {}, relationship = 'own') => ({ id, type: 'link', title: `Product ${id}`, subtitle: `About ${id}`, destinationUrl: `https://shop.example.com/${id}`, thumbnailUrl: IMAGE,
  sortOrder: 0, isActive: true, metadata: { product: { v: 1, relationship, price: { amount: 24, currency: 'USD' }, merchant: relationship === 'own' ? undefined : 'Partner shop', cta: 'Buy now' }, ...extra } });
const link = (id, extra = {}) => ({ id, type: 'link', title: `Link ${id}`, destinationUrl: `https://example.com/${id}`, sortOrder: 0, isActive: true, ...extra });
const heading = (id, title) => ({ id, type: 'header_text', title, subtitle: 'A few words', sortOrder: 0, isActive: true });
const ordered = blocks => blocks.map((block, index) => ({ ...block, sortOrder: index }));
const base = (overrides = {}) => ({ ...createBlankProfile('convert-me'), id: 'convert-me', displayName: 'Maker', bio: 'I make things.', ...overrides });

/** Content states: minimal, finished (an engine page with products, an affiliate product and a hidden one) and creator-owned styling. */
const STATES = {
  minimal: () => base({ blocks: [] }),
  noProducts: () => base({ blocks: ordered([heading('h1', 'Links'), link('l1'), link('l2')]) }),
  finished: () => base({ avatarUrl: IMAGE, socials: [{ platform: 'instagram', url: 'https://instagram.com/maker', handle: 'maker' }],
    commerce: { disclosureText: 'Some links earn me a commission.' },
    themeConfig: { ...createBlankProfile('x').themeConfig, composition: 'market:v2', presentation: 'commerce', contentLayout: 'grid', coverImageUrl: IMAGE, logoUrl: IMAGE, badgeEnabled: false },
    blocks: ordered([heading('h1', 'Shop'), product('p1'), product('p2', { price: '$24' }, 'affiliate'), product('p3', {}, 'sponsored'), { ...product('hidden'), isActive: false },
      heading('h2', 'Elsewhere'), link('l1'), { ...link('l2'), scheduleStart: '2099-01-01T00:00:00.000Z' }]) }),
  customLayout: () => seedPageLayout(base({ blocks: ordered([heading('h1', 'Start'), link('l1'), product('p1'), product('p2'), heading('h2', 'More'), link('l2')]) })),
  manyProducts: () => base({ blocks: ordered(Array.from({ length: 60 }, (_, index) => product(`p${index}`))) }),
  alternating: () => base({ blocks: ordered(Array.from({ length: 30 }, (_, index) => index % 2 ? link(`l${index}`) : product(`p${index}`))) }),
};

const without = (blocks, drop = ['section']) => blocks.map(block => {
  const metadata = { ...block.metadata };
  drop.forEach(key => delete metadata[key]);
  const { metadata: _unused, ...rest } = block;
  void _unused;
  return Object.keys(metadata).length ? { ...rest, metadata } : rest;
});
const nonLayout = profile => { const { themeConfig, archetypeId, pageLayout, blocks, ...rest } = profile; void themeConfig; void archetypeId; void pageLayout; void blocks; return rest; };

test('the registry has one entry for each of the 20 catalog templates; only Shelf and Ledger are convertible and the rest explain why not', () => {
  assert.deepEqual(plain(TEMPLATE_CONVERSIONS.map(entry => entry.id)), plain(TEMPLATES.map(template => template.id)));
  assert.deepEqual(plain([...TEMPLATE_CONVERSIONS.map(entry => entry.id)].sort()), plain([...TEMPLATE_IDS].sort()));
  assert.equal(new Set(TEMPLATE_CONVERSIONS.map(entry => entry.id)).size, 20);
  assert.deepEqual(plain(TEMPLATE_CONVERSIONS.filter(entry => entry.status === 'convertible').map(entry => entry.id)), ['shelf', 'ledger']);
  const reasons = TEMPLATE_CONVERSIONS.filter(entry => entry.status === 'unavailable').map(entry => entry.reason);
  assert.equal(reasons.length, 18);
  assert.ok(reasons.every(reason => reason.length > 60 && /Editable sections/.test(reason)), 'each reason is specific and creator-readable');
  assert.equal(new Set(reasons).size, 18, 'no two templates share a reason');
  for (const entry of TEMPLATE_CONVERSIONS) assert.equal(getTemplateConversion(entry.id), entry);
});

test('an unavailable template changes nothing and explains itself, whatever the page or capabilities', () => {
  const profile = STATES.finished();
  const before = JSON.stringify(profile);
  for (const entry of TEMPLATE_CONVERSIONS.filter(item => item.status === 'unavailable')) {
    for (const choice of ['use', 'keep']) {
      const result = convertToTemplate(profile, entry.id, choice, FULL);
      assert.equal(result.ok, false);
      assert.equal(result.reason, entry.reason);
    }
  }
  assert.equal(convertToTemplate(profile, 'nonexistent', 'use', FULL).ok, false);
  assert.equal(JSON.stringify(profile), before, 'nothing is mutated');
});

for (const id of ['shelf', 'ledger']) {
  for (const [name, make] of Object.entries(STATES)) {
    for (const [capabilityName, capabilities] of [['builder on', FULL], ['builder off', NO_BUILDER]]) {
      test(`${id} ${name} (${capabilityName}): Use template layout makes a valid page and keeps every block, order, field and setting`, () => {
        const source = make();
        const before = JSON.stringify(source);
        const result = convertToTemplate(source, id, 'use', capabilities);
        assert.equal(result.ok, true, result.reason);
        assert.equal(JSON.stringify(source), before, 'pure: the input is untouched');
        validateProfile(result.profile);
        assert.equal(result.profile.pageLayout.enabled, true);
        assert.equal(result.profile.pageLayout.version, capabilities.builderLayout ? 2 : 1);
        assert.equal(result.layoutVersion, result.profile.pageLayout.version);
        assert.deepEqual(plain(without(result.profile.blocks)), plain(without(source.blocks)), 'ids, order, text, media, product details, schedules and visibility are unchanged apart from the section');
        assert.deepEqual(plain(nonLayout(result.profile)), plain(nonLayout(source)), 'identity, socials, settings and disclosure are unchanged');
        const sectionIds = new Set(result.profile.pageLayout.sections.map(section => section.id));
        assert.ok(result.profile.blocks.every(block => sectionIds.has(block.metadata.section)), 'every block belongs to a real section');
        assert.ok(result.profile.pageLayout.sections.length >= 1 && result.profile.pageLayout.sections.length <= 12);
        assert.deepEqual(plain(convertToTemplate(source, id, 'use', capabilities)), plain(result), 'deterministic');
      });
    }
  }
}

test('Shelf and Ledger take the template look, keep the creator\'s media and report the product view they apply', () => {
  const source = STATES.finished();
  const shelf = convertToTemplate(source, 'shelf', 'use', FULL);
  assert.equal(shelf.profile.themeConfig.composition, 'shelf:v2');
  assert.equal(shelf.profile.themeConfig.productView, 'compact');
  assert.equal(shelf.profile.themeConfig.accentColor, '#3159D8');
  assert.equal(shelf.profile.themeConfig.coverImageUrl, IMAGE, 'the creator\'s cover is kept');
  assert.equal(shelf.profile.themeConfig.logoUrl, IMAGE);
  assert.equal(shelf.profile.themeConfig.badgeEnabled, false);
  const ledger = convertToTemplate(source, 'ledger', 'use', FULL);
  assert.equal(ledger.profile.themeConfig.productView, 'price-list');
  assert.equal(ledger.profile.themeConfig.catalogImageMode, 'hide');
  assert.equal(ledger.profile.themeConfig.titleFontFamily, 'instrument-serif');
  const blank = convertToTemplate(base({ themeConfig: { ...createBlankProfile('x').themeConfig, coverImageUrl: '', reduceEffects: true } }), 'shelf', 'use', FULL);
  assert.equal(blank.profile.themeConfig.coverImageUrl, '', 'an explicitly cleared cover stays cleared');
  assert.equal(blank.profile.themeConfig.reduceEffects, true);
});

test('products group into one section per run, blocks never reorder, and headings travel with what follows them', () => {
  const blocks = ordered([heading('h1', 'A'), link('l1'), heading('h2', 'B'), product('p1'), product('p2'), link('l2'), heading('h3', 'trailing')]);
  assert.deepEqual(plain(groupRuns(blocks).map(run => [run.role, run.ids])), [['more', ['h1', 'l1']], ['products', ['h2', 'p1', 'p2']], ['more', ['l2', 'h3']]]);
  const result = convertToTemplate(base({ blocks }), 'shelf', 'use', FULL);
  assert.equal(result.sections, 3);
  assert.deepEqual(plain(result.profile.blocks.map(block => block.id)), blocks.map(block => block.id));
  assert.deepEqual(plain(result.profile.pageLayout.sections.map(section => section.name)), ['More', 'Products', 'More']);
  assert.equal(result.reassigned, 7);
  const ledger = convertToTemplate(base({ blocks }), 'ledger', 'use', FULL);
  assert.equal(ledger.profile.pageLayout.sections[1].name, 'Price list');
});

test('more than 12 alternating groups stay in one section in the original order and the report says so', () => {
  const source = STATES.alternating();
  const result = convertToTemplate(source, 'shelf', 'use', FULL);
  assert.equal(result.ok, true);
  assert.equal(result.sections, 1);
  assert.deepEqual(plain(result.profile.blocks.map(block => block.id)), source.blocks.map(block => block.id));
  const sections = result.fidelity.items.find(item => item.feature === 'Sections');
  assert.equal(sections.status, 'approximated');
  assert.match(sections.note, /more than 12/);
});

test('a page at the 60-block limit styles every product and still validates', () => {
  const result = convertToTemplate(STATES.manyProducts(), 'ledger', 'use', FULL);
  assert.equal(result.ok, true, result.reason);
  assert.equal(result.profile.pageLayout.appearance.blocks.length, 60);
  validateProfile(result.profile);
  assert.equal(result.fidelity.items.find(item => item.feature === 'Open rows').status, 'approximated');
});

test('appearance uses only the closed vocabulary and is attached only to real product blocks', () => {
  const result = convertToTemplate(STATES.finished(), 'shelf', 'use', FULL);
  const { appearance } = result.profile.pageLayout;
  assert.deepEqual(plain(appearance.blocks.map(entry => entry.blockId)), ['p1', 'p2', 'p3', 'hidden']);
  assert.deepEqual(plain(appearance.blocks[0].style), { surface: 'card', radius: 'm', borderWeight: 'hairline', titleFont: 'display', titleScale: 'm' });
  assert.equal(appearance.header, undefined, 'header styling is not rendered yet, so it is not claimed');
  const ledger = convertToTemplate(STATES.finished(), 'ledger', 'use', FULL).profile.pageLayout.appearance.blocks[0].style;
  assert.deepEqual(plain(ledger), { surface: 'none', radius: 'none', borderWeight: 'none', shadow: 'none', titleFont: 'display', titleScale: 'xl' });
});

test('with no products the page converts, styles nothing and says the styling applies once products exist', () => {
  const result = convertToTemplate(STATES.noProducts(), 'shelf', 'use', FULL);
  assert.equal(result.ok, true);
  assert.equal(result.profile.pageLayout.appearance, undefined);
  assert.match(result.fidelity.items.find(item => item.feature === 'Product card frame').note, /no products yet/);
  const empty = convertToTemplate(STATES.minimal(), 'ledger', 'use', FULL);
  assert.equal(empty.ok, true);
  assert.equal(empty.profile.pageLayout.sections.length, 1, 'a layout always has a section for the next block');
  validateProfile(empty.profile);
});

test('fidelity reports are complete: every item is exact, approximated or missing, and the header is never claimed as exact', () => {
  for (const id of ['shelf', 'ledger']) {
    for (const capabilities of [FULL, NO_BUILDER]) {
      const result = convertToTemplate(STATES.finished(), id, 'use', capabilities);
      const { fidelity } = result;
      assert.ok(fidelity.items.length >= 8);
      assert.ok(fidelity.items.every(item => ['exact', 'approximated', 'missing'].includes(item.status) && item.feature && item.note));
      assert.equal(fidelity.exact + fidelity.approximated + fidelity.missing, fidelity.items.length);
      assert.equal(fidelity.items.find(item => item.feature === 'Header').status, 'approximated');
      assert.equal(fidelity.items.find(item => item.feature === 'Page width').status, 'approximated');
      assert.equal(fidelity.items.find(item => item.feature === 'Product details and disclosures').status, 'exact');
      assert.equal(fidelity.items.find(item => item.feature === 'Colours and fonts').status, 'exact');
      assert.equal(fidelity.items.some(item => item.status === 'missing' && item.central), false);
    }
  }
  const ledger = convertToTemplate(STATES.finished(), 'ledger', 'use', FULL).fidelity.items;
  assert.equal(ledger.find(item => item.feature === 'Rules between items').status, 'missing', 'Ledger\'s rules cannot be represented and are reported');
  assert.equal(ledger.find(item => item.feature === 'Price-list product rows').status, 'exact');
});

test('a missing central feature makes a template unavailable instead of flattening it', () => {
  const items = [{ feature: 'Colours', status: 'exact', note: 'ok' }, { feature: 'Numbered tiles', status: 'missing', note: 'No numbered tiles.', central: true }, { feature: 'Rules', status: 'missing', note: 'No rules.' }];
  assert.equal(centralLoss('Canvas', items), 'Canvas cannot be converted faithfully: No numbered tiles.');
  assert.equal(centralLoss('Canvas', items.filter(item => !item.central)), null, 'a non-central loss is reported, not blocking');
  assert.deepEqual(plain(resolveFidelity(items)), { items, exact: 1, approximated: 0, missing: 2 });
});

test('capability off: no layout writes means no conversion, and the entry is hidden', () => {
  const profile = STATES.finished();
  assert.equal(conversionBlockedReason(profile, PAUSED), 'Layout changes are paused on this server, so a converted layout could not be saved.');
  assert.equal(canConvertProfile(profile, PAUSED), false);
  assert.equal(canConvertProfile(profile, NO_BUILDER), true);
  for (const choice of ['use', 'keep']) assert.equal(convertToTemplate(profile, 'shelf', choice, PAUSED).ok, false);
  const freeform = builderProfile();
  assert.equal(canConvertProfile(freeform, NO_BUILDER), false, 'a freeform page cannot be saved here, so conversion is not offered');
  assert.match(convertToTemplate(freeform, 'shelf', 'use', NO_BUILDER).reason, /freeform placement/);
  assert.equal(canConvertProfile(freeform, FULL), true);
});

test('builder capability off: a layout without styling is produced and the loss is reported rather than failing', () => {
  for (const choice of ['use', 'keep']) {
    const source = choice === 'keep' ? STATES.customLayout() : STATES.finished();
    const result = convertToTemplate(source, 'shelf', choice, NO_BUILDER);
    assert.equal(result.ok, true);
    assert.equal(result.layoutVersion, 1);
    assert.equal(result.stylingApplied, false);
    assert.equal('appearance' in result.profile.pageLayout, false);
    assert.equal('canvas' in result.profile.pageLayout, false);
    const loss = result.fidelity.items.find(item => item.feature === 'Fine card styling');
    assert.equal(loss.status, 'missing');
    assert.match(loss.note, /cannot be saved on this server/);
    assert.equal(result.fidelity.items.find(item => item.feature === 'Product card frame').status, 'approximated');
  }
});

test('Keep my layout changes only the look and styling: blocks and sections are deep-equal', () => {
  for (const id of ['shelf', 'ledger']) {
    const source = STATES.customLayout();
    const result = convertToTemplate(source, id, 'keep', FULL);
    assert.equal(result.ok, true, result.reason);
    validateProfile(result.profile);
    assert.deepEqual(plain(result.profile.blocks), plain(source.blocks), 'blocks, including their sections, are untouched');
    assert.deepEqual(plain(result.profile.pageLayout.sections), plain(source.pageLayout.sections));
    assert.equal(result.profile.pageLayout.version, 2);
    assert.equal(result.reassigned, 0);
    assert.deepEqual(plain(nonLayout(result.profile)), plain(nonLayout(source)));
    assert.equal(result.profile.themeConfig.productView, id === 'shelf' ? 'compact' : 'price-list');
    assert.deepEqual(plain(result.profile.pageLayout.appearance.blocks.map(entry => entry.blockId)), ['p1', 'p2']);
    assert.equal(result.fidelity.items.find(item => item.feature === 'Sections').status, 'exact');
  }
  const own = STATES.customLayout();
  const noBuilder = convertToTemplate(own, 'shelf', 'keep', NO_BUILDER);
  assert.deepEqual(plain(noBuilder.profile.pageLayout), plain(own.pageLayout), 'without the capability the layout is exactly the creator\'s');
});

test('Keep my layout needs an enabled custom layout; Use template layout does not', () => {
  for (const make of [STATES.finished, STATES.minimal]) {
    const keep = convertToTemplate(make(), 'shelf', 'keep', FULL);
    assert.equal(keep.ok, false);
    assert.match(keep.reason, /custom layout/);
    assert.equal(convertToTemplate(make(), 'shelf', 'use', FULL).ok, true);
  }
  const dormant = STATES.customLayout();
  dormant.pageLayout = { ...dormant.pageLayout, enabled: false };
  assert.equal(convertToTemplate(dormant, 'shelf', 'keep', FULL).ok, false);
  const used = convertToTemplate(dormant, 'shelf', 'use', FULL);
  assert.equal(used.ok, true);
  assert.equal(used.profile.pageLayout.enabled, true);
});

test('creator-owned block styling: Keep my layout lets the creator\'s own choices win, Use template layout replaces them and says so', () => {
  const source = builderProfile();
  source.blocks = ordered([{ ...product('one'), metadata: { ...product('one').metadata, section: 'first' } }, { ...link('two'), metadata: { section: 'first' } }]);
  source.pageLayout = { ...source.pageLayout, canvas: { version: 1, sections: [] },
    appearance: { version: 1, blocks: [{ blockId: 'one', style: { radius: 'l', surface: 'tint' } }, { blockId: 'two', style: { align: 'center' } }], sections: [{ sectionId: 'first', style: { padding: 'm' } }],
      presets: [{ id: 'mine', name: 'My preset', style: { shadow: 'soft' } }] } };
  validateProfile(source);
  const keep = convertToTemplate(source, 'shelf', 'keep', FULL);
  assert.equal(keep.ok, true);
  const kept = keep.profile.pageLayout.appearance;
  assert.deepEqual(plain(kept.blocks.find(entry => entry.blockId === 'one').style), { surface: 'tint', radius: 'l', borderWeight: 'hairline', titleFont: 'display', titleScale: 'm' });
  assert.deepEqual(plain(kept.blocks.find(entry => entry.blockId === 'two').style), { align: 'center' });
  assert.deepEqual(plain(kept.sections), plain(source.pageLayout.appearance.sections));
  assert.deepEqual(plain(kept.presets), plain(source.pageLayout.appearance.presets));
  assert.equal(keep.fidelity.items.find(item => item.feature === 'Your own product styling').status, 'approximated');
  const used = convertToTemplate(source, 'shelf', 'use', FULL);
  const replaced = used.profile.pageLayout.appearance;
  assert.deepEqual(plain(replaced.blocks.map(entry => entry.blockId)), ['one']);
  assert.equal(replaced.blocks[0].style.radius, 'm');
  assert.deepEqual(plain(replaced.presets), plain(source.pageLayout.appearance.presets), 'saved presets are not the template\'s to remove');
  const note = used.fidelity.items.find(item => item.feature === 'Your own block styling');
  assert.equal(note.status, 'missing');
  assert.match(note.note, /3 items/);
});

test('a freeform canvas page keeps every placement through Use template layout, in the right section, and reports the move', () => {
  const source = builderProfile();
  source.blocks = ordered([{ ...link('one'), metadata: { section: 'first' } }, { ...product('two'), metadata: { ...product('two').metadata, section: 'first' } }, { ...link('three'), metadata: { section: 'first' } }]);
  const placement = (x, y) => ({ xPercent: x, yPx: y, widthPercent: 40, minHeightPx: 80, rotation: 0, layer: 1 });
  source.pageLayout = { ...source.pageLayout, canvas: { version: 1, sections: [{ sectionId: 'first', elements: [
    { blockId: 'one', desktop: placement(5, 0) }, { blockId: 'two', desktop: placement(50, 40), mobile: placement(0, 0) }, { blockId: 'three', desktop: placement(10, 120) }] }] } };
  validateProfile(source);
  const result = convertToTemplate(source, 'ledger', 'use', FULL);
  assert.equal(result.ok, true, result.reason);
  validateProfile(result.profile);
  const elements = result.profile.pageLayout.canvas.sections.flatMap(section => section.elements);
  assert.deepEqual(plain(elements.map(element => element.blockId).sort()), ['one', 'three', 'two']);
  const original = Object.fromEntries(source.pageLayout.canvas.sections[0].elements.map(element => [element.blockId, element]));
  for (const element of elements) assert.deepEqual(plain(element), plain(original[element.blockId]), 'desktop and mobile geometry are untouched');
  for (const section of result.profile.pageLayout.canvas.sections) {
    for (const element of section.elements) assert.equal(result.profile.blocks.find(block => block.id === element.blockId).metadata.section, section.sectionId);
  }
  assert.equal(result.fidelity.items.find(item => item.feature === 'Freeform positions').status, 'approximated');
  const keep = convertToTemplate(source, 'ledger', 'keep', FULL);
  assert.deepEqual(plain(keep.profile.pageLayout.canvas), plain(source.pageLayout.canvas), 'Keep my layout leaves the canvas exactly as it was');
});

test('an existing responsive custom layout converts with Use template layout and stays valid', () => {
  const source = STATES.customLayout();
  const result = convertToTemplate(source, 'ledger', 'use', FULL);
  assert.equal(result.ok, true);
  assert.notDeepEqual(plain(result.profile.pageLayout.sections.map(section => section.id)), plain(source.pageLayout.sections.map(section => section.id)));
  assert.deepEqual(result.profile.blocks.map(block => block.id), source.blocks.map(block => block.id));
  validateProfile(result.profile);
});

test('a page that cannot be saved as it is yields a clear refusal, not a broken proposal', () => {
  const result = convertToTemplate(base({ displayName: '' }), 'shelf', 'use', FULL);
  assert.equal(result.ok, false);
  assert.match(result.reason, /display name/);
});

/* ---- history: ONE combined undo step restoring the exact prior profile, including themeConfig.composition */

function historyFixture(initial) {
  const hooks = studioHookHarness();
  let profile = initial;
  const notices = [];
  const preview = { trialActive: false, notice: '', reportNotice: next => notices.push(next), tab: 'Content', previewMode: 'edit', selectedBlockId: null, selectBlock() {} };
  const mocks = { react: hooks.react, __globals: globals, '@/lib/schedule': { useScheduleNow: () => null }, './previewReveal': { changedBlockId: () => null, revealBlockInPreview() {} } };
  const { useStudioHistory } = loadTs('src/lib/studio/useStudioHistory.ts', mocks);
  const { useStudioHistoryControls } = loadTs('src/components/studio/useStudioHistoryControls.ts', mocks);
  const render = () => hooks.render(() => {
    const history = useStudioHistory(profile, next => { profile = next; }, 'account:a/true/true');
    return { history, controls: useStudioHistoryControls({ profile, history, preview, saving: false, canEdit: true, commerceEnabled: true }) };
  });
  return { render, profile: () => profile, set: next => { profile = next; }, notices };
}

for (const [name, make, id, choice] of [
  ['an engine page (composition returns)', STATES.finished, 'shelf', 'use'],
  ['an engine page converted to Ledger', STATES.finished, 'ledger', 'use'],
  ['a creator layout kept', STATES.customLayout, 'shelf', 'keep'],
  ['a creator layout replaced', STATES.customLayout, 'ledger', 'use'],
  ['a minimal page', STATES.minimal, 'shelf', 'use'],
]) {
  test(`apply is one history step and undo restores the exact prior profile for ${name}`, () => {
    const original = make();
    const f = historyFixture(original);
    const snapshot = plain(original);
    const result = convertToTemplate(f.profile(), id, choice, FULL);
    assert.equal(result.ok, true);
    assert.equal(f.render().history.applyConversionTransaction(result.profile), true);
    assert.deepEqual(plain(f.profile()), plain(result.profile), 'the page is exactly the proposal');
    assert.notEqual(f.profile().themeConfig.composition, snapshot.themeConfig.composition);
    const afterApply = plain(f.profile());
    assert.equal(f.render().controls.canUndo, true);
    assert.equal(f.render().controls.undo(), true);
    assert.deepEqual(plain(f.profile()), snapshot, 'blocks, layout, styling AND theme (composition included) are back exactly');
    assert.equal(f.profile().themeConfig.composition, snapshot.themeConfig.composition);
    assert.equal(Object.hasOwn(f.profile(), 'pageLayout'), Object.hasOwn(original, 'pageLayout'));
    assert.equal(f.render().controls.canUndo, false, 'one undo step was enough');
    assert.equal(f.render().controls.canRedo, true);
    assert.equal(f.render().controls.redo(), true);
    assert.deepEqual(plain(f.profile()), afterApply, 'redo returns to the converted page');
    assert.equal(f.render().controls.undo(), true);
    assert.deepEqual(plain(f.profile()), snapshot);
  });
}

test('undo also restores a freeform page: canvas, styling and placements come back', () => {
  const original = builderProfile();
  original.blocks = ordered([{ ...product('one'), metadata: { ...product('one').metadata, section: 'first' } }]);
  original.pageLayout = { ...original.pageLayout, canvas: { version: 1, sections: [{ sectionId: 'first', elements: [{ blockId: 'one', desktop: { xPercent: 10, yPx: 35, widthPercent: 80, minHeightPx: 120, rotation: -5, layer: 2 } }] }] } };
  const f = historyFixture(original);
  const result = convertToTemplate(original, 'shelf', 'use', FULL);
  f.render().history.applyConversionTransaction(result.profile);
  assert.equal(f.render().controls.undo(), true);
  assert.deepEqual(plain(f.profile()), plain(original));
});

test('the transaction refuses another profile and records nothing', () => {
  const f = historyFixture(STATES.finished());
  const other = { ...convertToTemplate(STATES.finished(), 'shelf', 'use', FULL).profile, id: 'someone-else' };
  assert.equal(f.render().history.applyConversionTransaction(other), false);
  assert.equal(f.render().controls.canUndo, false);
  assert.equal(f.profile().id, 'convert-me');
});

/* ---- preview controller: nothing is written until Apply */

function controllerFixture(initial, options = {}) {
  const hooks = studioHookHarness();
  const applied = [];
  let profile = initial;
  const settings = { scope: 'account:a', canEdit: true, saving: false, initialSettings: false, commerceEnabled: true, builderLayout: true, endAppearanceEdit() {}, applyAppearance() { throw new Error('appearance writes are not used'); },
    applyConversionTransaction(next) { applied.push(next); profile = next; return true; }, ...options };
  const { useStudioPreviewController } = loadTs('src/components/studio/useStudioPreviewController.ts', { react: hooks.react, __globals: globals });
  return { render: () => hooks.render(() => useStudioPreviewController({ ...settings, profile })), applied, settings, profile: () => profile, replace: next => { profile = next; } };
}

test('previewing a conversion uses the creator\'s real content, toggles Current / Converted, switches layout choice and never writes', () => {
  const source = STATES.customLayout();
  const f = controllerFixture(source);
  assert.equal(f.render().conversion, null);
  f.render().tryConversion('shelf');
  const c = f.render();
  assert.equal(c.trialActive, true);
  assert.equal(c.conversion.choice, 'keep', 'the gentler choice is the default when the creator has a custom layout');
  assert.equal(c.entry, 'templates');
  assert.equal(c.previewProfile.themeConfig.composition, 'shelf:v2');
  assert.deepEqual(plain(c.previewProfile.blocks.map(block => block.title)), plain(source.blocks.map(block => block.title)), 'the creator\'s real content is previewed');
  f.render().setCompareCurrent(true);
  assert.deepEqual(plain(f.render().previewProfile), plain(source), 'Current shows the page as it is');
  f.render().setCompareCurrent(false);
  f.render().setConversionChoice('use');
  assert.equal(f.render().conversion.choice, 'use');
  assert.notDeepEqual(plain(f.render().previewProfile.pageLayout.sections), plain(source.pageLayout.sections));
  f.replace({ ...f.profile(), bio: 'Edited while previewing' });
  assert.equal(f.render().previewProfile.bio, 'Edited while previewing');
  f.render().cancelTrial();
  assert.equal(f.render().trialActive, false);
  assert.equal(f.applied.length, 0, 'nothing was written');
  assert.match(f.render().notice, /unchanged/);
});

test('Apply commits the latest conversion once, as a single transaction, and reports the counts', () => {
  const f = controllerFixture(STATES.finished());
  f.render().tryConversion('ledger');
  assert.equal(f.render().conversion.choice, 'use', 'an engine page has no layout of its own to keep');
  assert.equal(f.render().conversion.results.keep.ok, false);
  f.replace({ ...f.profile(), bio: 'Latest words' });
  f.render().applyTrial();
  assert.equal(f.applied.length, 1);
  assert.equal(f.applied[0].bio, 'Latest words');
  assert.equal(f.applied[0].themeConfig.composition, 'ledger:v2');
  assert.equal(f.render().trialActive, false);
  assert.match(f.render().notice, /Ledger layout applied \(\d+ exact, \d+ approximated, \d+ missing\)\. Undo is available/);
});

test('an unavailable template, a paused server, a read-only page or a save in progress keeps the page as it is', () => {
  const f = controllerFixture(STATES.finished());
  f.render().tryConversion('market');
  assert.equal(f.render().trialActive, false);
  assert.equal(f.render().notice, getTemplateConversion('market').reason);
  const paused = controllerFixture(STATES.finished(), { commerceEnabled: false });
  paused.render().tryConversion('shelf');
  assert.equal(paused.render().trialActive, false);
  assert.match(paused.render().notice, /paused/);
  for (const options of [{ canEdit: false }, { saving: true }]) {
    const blocked = controllerFixture(STATES.finished(), options);
    blocked.render().tryConversion('shelf');
    assert.equal(blocked.render().trialActive, false);
  }
  const noBuilder = controllerFixture(builderProfile(), { builderLayout: false });
  noBuilder.render().tryConversion('shelf');
  assert.equal(noBuilder.render().trialActive, false);
  assert.match(noBuilder.render().notice, /freeform placement/);
});

test('a rejected transaction keeps the preview open and the page unchanged', () => {
  const f = controllerFixture(STATES.finished(), { applyConversionTransaction: () => false });
  f.render().tryConversion('shelf');
  f.render().applyTrial();
  assert.equal(f.render().trialActive, true);
  assert.match(f.render().notice, /could not be applied/);
});

test('changing profile or account while previewing clears the preview without writing', () => {
  const f = controllerFixture(STATES.finished());
  f.render().tryConversion('shelf');
  f.replace({ ...f.profile(), id: 'another' });
  assert.equal(f.render().trialActive, false);
  assert.equal(f.render().conversion, null);
  assert.equal(f.applied.length, 0);
});

/* ---- Studio surfaces */

test('the preview shows choice, Converted / Current, the fidelity report and an Apply that is off for a refused result', () => {
  const globalsPreview = { ...globals };
  const { StudioPreview } = loadTs('src/components/studio/StudioPreview.tsx', { './usePreviewDesignSelect': { usePreviewDesignSelect: ({ editing }) => ({ editing, surface: undefined, chip: null }) }, __globals: globalsPreview, '@/components/ArchetypeView': { ArchetypeView: () => null } });
  const f = controllerFixture(STATES.customLayout());
  f.render().tryConversion('ledger');
  const state = f.render();
  const props = { profile: state.previewProfile, templateId: null, compareCurrent: false, mode: 'edit', canUndo: false, saving: false, canEdit: true, onModeChange() {}, onCompare() {}, onApply() {}, onCancel() {}, onUndo() {},
    conversion: state.conversion, onConversionChoiceChange() {} };
  const text = value => JSON.stringify(value);
  const tree = expandPreview(StudioPreview(props));
  assert.match(text(tree), /Converting to Ledger/);
  assert.match(text(tree), /Apply Ledger layout/);
  const report = studioElements(tree, node => node.type?.name === 'ConversionReport')[0];
  assert.ok(report, 'the fidelity report sits beside the preview');
  const controls = studioElements(tree, node => node.type?.name === 'ConversionChoiceControls')[0];
  assert.ok(controls);
  const apply = studioElements(tree, node => node.type === 'button' && node.props.className === 'studio-primary')[0];
  assert.equal(apply.props.disabled, false);
  const refused = expandPreview(StudioPreview({ ...props, conversion: { ...state.conversion, results: { ...state.conversion.results, keep: { ok: false, reason: 'No.' }, use: { ok: false, reason: 'No.' } } } }));
  assert.equal(studioElements(refused, node => node.type === 'button' && node.props.className === 'studio-primary')[0].props.disabled, true);
  const panels = loadTs('src/components/studio/ConversionPreviewPanel.tsx', { __globals: globals });
  const rendered = text(panels.ConversionReport({ conversion: state.conversion }));
  assert.match(rendered, /How close is Ledger\?/);
  assert.match(rendered, /Rules between items/);
  assert.match(rendered, /Missing/);
  assert.match(text(panels.ConversionReport({ conversion: { ...state.conversion, results: { ...state.conversion.results, keep: { ok: false, reason: 'Reason shown.' } }, choice: 'keep' } })), /Reason shown\./);
  const choice = panels.ConversionChoiceControls({ conversion: state.conversion, compareCurrent: false, disabled: false, onChoice() {}, onCompare() {} });
  const radios = studioElements(choice, node => node.type === 'input' && node.props.type === 'radio');
  assert.equal(radios.length, 2);
  const toggle = studioElements(choice, node => node.type === 'button');
  assert.deepEqual(plain(toggle.map(node => node.props.children)), ['Converted', 'Current']);
  assert.equal(toggle[0].props['aria-pressed'], true);
});

test('the template gallery offers conversion only when the page can save the result, and lists only templates that can really be converted', () => {
  const { TemplateRestylePanel } = loadTs('src/components/studio/TemplateRestylePanel.tsx', { __globals: globals });
  const profile = STATES.finished();
  const none = studioElements(TemplateRestylePanel({ profile, tryingTemplateId: null, onTryTemplate() {} }), node => node.props?.className === 'studio-convert-templates');
  assert.equal(none.length, 0, 'no handler, no entry');
  const attempts = [];
  const tree = TemplateRestylePanel({ profile, tryingTemplateId: null, onTryTemplate() {}, onConvert: (id, trigger) => attempts.push([id, trigger]) });
  const buttons = studioElements(tree, node => node.type === 'button' && node.props['data-convert-template-id']);
  assert.deepEqual(plain(buttons.map(node => node.props['data-convert-template-id'])), ['shelf', 'ledger']);
  buttons[0].props.onClick({ currentTarget: 'trigger' });
  assert.deepEqual(plain(attempts), [['shelf', 'trigger']]);
  const details = studioElements(tree, node => node.props?.className === 'studio-convert-templates')[0];
  assert.equal(studioElements(details, node => node.type === 'summary')[0].props.children, 'Advanced: make a template fully editable');
  const list = JSON.stringify(studioElements(tree, node => node.props?.className === 'studio-convert-list')[0]);
  for (const entry of TEMPLATE_CONVERSIONS.filter(item => item.status === 'unavailable')) assert.ok(!list.includes(entry.reason.slice(0, 40)), `${entry.id} is not listed as "not available yet"`);
  assert.doesNotMatch(JSON.stringify(tree), /Not available yet/);
  const rootChildren = tree.props.children.filter(Boolean);
  assert.equal(rootChildren.at(-1).props.className, 'studio-convert-templates', 'the advanced entry comes last, after the gallery');
  const noneConvertible = loadTs('src/components/studio/TemplateRestylePanel.tsx', { __globals: globals, '@/lib/templates/conversion': { TEMPLATE_CONVERSIONS: TEMPLATE_CONVERSIONS.filter(entry => entry.status !== 'convertible') } });
  const hidden = noneConvertible.TemplateRestylePanel({ profile, tryingTemplateId: null, onTryTemplate() {}, onConvert() {} });
  assert.equal(studioElements(hidden, node => node.props?.className === 'studio-convert-templates').length, 0, 'hidden entirely when nothing is convertible for this page');
});

test('Change template is one gallery of templates and updated designs without internal jargon', () => {
  const { TemplateRestylePanel } = loadTs('src/components/studio/TemplateRestylePanel.tsx', { __globals: globals });
  const { VISUAL_DESIGNS } = loadTs('src/lib/visualDesigns/registry.ts', { __globals: globals });
  const profile = STATES.finished();
  const tries = [];
  const tree = TemplateRestylePanel({ profile, tryingTemplateId: 'sound', onTryTemplate() {}, tryingVisualDesignRevision: 'relief:v1', tryingVisualDesignLayout: 'stack', onTryVisualDesign: (revision, layout) => tries.push([revision, layout]) });
  const grids = studioElements(tree, node => node.props?.className === 'studio-template-restyle-grid');
  assert.equal(grids.length, 1, 'a single grid');
  assert.deepEqual(studioElements(tree, node => node.type === 'h3').map(node => node.props.children), ['Templates']);
  assert.equal(studioElements(grids[0], node => node.type === 'button' && node.props['data-template-id']).length, TEMPLATES.length, 'every template is a card');
  assert.equal(studioElements(grids[0], node => node.type === 'article').length, VISUAL_DESIGNS.length, 'every updated design is a card in the same grid');
  const trial = studioElements(grids[0], node => node.type === 'button' && node.props['data-visual-design-id'] === 'relief:v1' && node.props['aria-pressed']);
  assert.equal(trial.length, 1, 'the layout being tried is pressed');
  studioElements(grids[0], node => node.type === 'button' && node.props['data-visual-design-id'] === 'signal:v1')[0].props.onClick({ currentTarget: 'x' });
  assert.deepEqual(plain(tries), [['signal:v1', 'grid']]);
  assert.equal(studioElements(grids[0], node => node.type === 'small' && node.props.children === 'Trying in preview').length, 1);
  assert.doesNotMatch(JSON.stringify(tree), /Visual system|Original templates|Previous design/i);
});

test('the Studio hands Convert to the gallery only when the page can save a converted layout', () => {
  const profile = STATES.finished();
  const { AppearancePanel } = loadTs('src/components/studio/AppearancePanel.tsx', { __globals: globals });
  const panelProps = { profile, entry: 'templates', tryingTemplateId: null, appearanceLocked: false, canUndoTheme: false, undoTheme() {}, applyTheme() {}, applyAppearance() {}, onTryTemplate() {}, onConvertTemplate() {}, onEntryChange() {}, beginAppearanceEdit() {}, endAppearanceEdit() {} };
  const restyle = (extra) => studioElements(AppearancePanel({ ...panelProps, ...extra }), node => node.type?.name === 'TemplateRestylePanel')[0];
  assert.equal(typeof restyle({ commerceEnabled: true }).props.onConvert, 'function');
  assert.equal(restyle({ commerceEnabled: false }).props.onConvert, undefined, 'hidden when layout writes are paused');
  assert.equal(restyle({ commerceEnabled: true, builderLayout: false, profile: builderProfile() }).props.onConvert, undefined, 'hidden for a freeform page that cannot be saved');
  assert.equal(typeof restyle({ commerceEnabled: true, builderLayout: true, profile: builderProfile() }).props.onConvert, 'function');
});

test('the Studio page guards pending details and wires the combined transaction', () => {
  const page = require('node:fs').readFileSync('src/app/studio/page.tsx', 'utf8');
  assert.match(page, /pendingBlocksConversion/);
  assert.match(page, /applyConversionTransaction/);
  assert.match(page, /builderLayout: state\.builderLayout/);
  assert.match(page, /onApply=\{applyPreview\}/);
  assert.match(page, /onConvertTemplate=\{convertTemplate\}/);
});
