const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { studioExpand } = require('./studio-hook-harness.cjs');
const expandPicker = tree => studioExpand(tree, ['ChooseStep', 'DetailsFields', 'EssentialsFields', 'PickerActions', 'PickerIntro']);

function hookHarness() {
  const slots = [];
  let index = 0;
  let effects = [];
  const hooks = { ...React,
    useState(initial) {
      const slot = index++;
      if (!(slot in slots)) slots[slot] = typeof initial === 'function' ? initial() : initial;
      return [slots[slot], value => { slots[slot] = typeof value === 'function' ? value(slots[slot]) : value; }];
    },
    useRef(initial) {
      const slot = index++;
      if (!(slot in slots)) slots[slot] = { current: initial };
      return slots[slot];
    },
    useEffect(effect, deps) {
      const slot = index++;
      if (JSON.stringify(slots[slot]) !== JSON.stringify(deps)) { slots[slot] = deps; effects.push(effect); }
    },
    useCallback: callback => callback,
    useMemo: callback => callback(),
  };
  return { hooks, render(callback) { index = 0; const result = callback(); const pending = effects; effects = []; pending.forEach(effect => effect()); return result; } };
}

function elements(tree, predicate) {
  if (!tree || typeof tree !== 'object') return [];
  return [...(predicate(tree) ? [tree] : []), ...React.Children.toArray(tree.props?.children).flatMap(child => elements(child, predicate))];
}
function content(tree) {
  if (typeof tree === 'string') return tree;
  if (!tree || typeof tree !== 'object') return '';
  return React.Children.toArray(tree.props?.children).map(content).join('');
}
function button(tree, label) {
  const found = elements(tree, node => node.type === 'button' && content(node).includes(label))[0];
  assert.ok(found, `Expected button: ${label}`);
  return found;
}
const globals = { crypto, structuredClone };
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });

test('appearance section resets restore each authored template while retaining other changes', () => {
  const { TEMPLATES } = loadTs('src/lib/templates/catalog.ts');
  const { getTemplateDefinition } = loadTs('src/lib/templates/model.ts', { __globals: globals });
  const { resetThemeSection } = loadTs('src/lib/studio/themeReset.ts', { __globals: globals });
  for (const template of TEMPLATES) {
    const original = getTemplateDefinition(template.id).themeConfig;
    const changed = { ...original, fontFamily: 'geist', titleFontFamily: 'geist', headerLayout: 'hero', avatarShape: 'circle', bgColor: '#123456' };
    const typography = resetThemeSection(changed, ['fontFamily', 'titleFontFamily']);
    assert.equal(typography.fontFamily, original.fontFamily);
    assert.equal(typography.titleFontFamily, original.titleFontFamily);
    assert.equal(typography.headerLayout, 'hero');
    const header = resetThemeSection(changed, ['headerLayout', 'avatarShape']);
    assert.equal(header.headerLayout, original.headerLayout);
    assert.equal(header.avatarShape, original.avatarShape);
    assert.equal(header.bgColor, '#123456');
    assert.equal(header.themePresetId, `template-${template.id}`);
    assert.equal(changed.bgColor, '#123456');
  }
});

test('auth returns carry only approved template creation fields', () => {
  const { safeAuthReturn } = loadTs('src/lib/auth/redirects.ts');
  const { TEMPLATES } = loadTs('src/lib/templates/catalog.ts');
  for (const { id: template } of TEMPLATES) {
    assert.equal(safeAuthReturn(`/studio?new=1&handle=my-page&template=${template}&token=secret`), `/studio?handle=my-page&new=1&template=${template}`);
  }
  assert.equal(safeAuthReturn('/studio?new=1&blank=1&handle=my-page'), '/studio?handle=my-page&new=1&blank=1');
  assert.equal(safeAuthReturn('/studio?template=unknown&blank=2'), '/studio');
  assert.equal(safeAuthReturn('/account?template=canvas&new=1&blank=1'), '/account');
  for (const value of ['//evil.test/studio?template=canvas', '/\\evil.test', '/studio?template=https://evil.test', '/studio?template=%2F%2Fevil']) {
    assert.doesNotMatch(safeAuthReturn(value), /evil|https|template/);
  }
});

test('Studio sign-up and sign-in preserve the sanitized creation return', async () => {
  const requests = [];
  const assigned = [];
  const safeReturn = '/studio?handle=my-page&new=1&template=motion';
  for (const mode of ['create', 'return']) {
    const state = hookHarness();
    const { StudioStart } = loadTs('src/components/studio/StudioStart.tsx', { react: state.hooks, __globals: {
      fetch: async (url, options) => { requests.push({ url, body: JSON.parse(options.body) }); return { ok: true, status: mode === 'create' ? 202 : 200, json: async () => ({ success: true }) }; },
      window: { location: { assign: value => assigned.push(value) } },
    } });
    const render = () => state.render(() => StudioStart({ returnTo: '/studio?new=1&template=motion&handle=my-page&secret=x' }));
    if (mode === 'return') button(render(), 'I already have one').props.onClick();
    elements(render(), node => node.props?.id === 'studio-start-email')[0].props.onChange({ target: { value: 'person@example.com' } });
    elements(render(), node => node.props?.id === 'studio-start-password')[0].props.onChange({ target: { value: 'maple-orbit-lantern-42' } });
    elements(render(), node => node.type === 'form')[0].props.onSubmit({ preventDefault() {} });
    await new Promise(resolve => setImmediate(resolve));
    if (mode === 'create') {
      assert.deepEqual(assigned, []);
      assert.match(content(render()), /We sent a confirmation link to person@example\.com/);
      assert.equal(elements(render(), node => node.props?.role === 'status').length, 1);
      const accountLink = elements(render(), node => node.type === 'a')[0];
      assert.equal(new URL(accountLink.props.href, 'https://flought.test').searchParams.get('next'), safeReturn);
    }
  }
  assert.equal(requests[0].url, '/api/auth/sign-up');
  assert.equal(requests[1].url, '/api/auth/sign-in');
  assert.deepEqual(assigned, [safeReturn]);
  for (const request of requests) {
    assert.equal(request.body.next, safeReturn);
    assert.equal(request.body.returnTo, undefined);
  }
});

test('appearance undo restores layout and theme together and keeps content edits', () => {
  const state = hookHarness();
  const { useStudioThemeHistory } = loadTs('src/lib/studio/useStudioThemeHistory.ts', { react: state.hooks, __globals: globals });
  let profile = createBlankProfile('my-page');
  const original = structuredClone(profile);
  const render = () => state.render(() => useStudioThemeHistory(profile, next => { profile = next; }));
  render().applyAppearance({ archetypeId: 'editorial', themeConfig: { ...profile.themeConfig, bgColor: '#123456' } });
  render().applyTheme({ ...profile.themeConfig, bgColor: '#654321' });
  profile = { ...profile, bio: 'Written after restyling' };
  render().undoTheme();
  assert.equal(profile.archetypeId, 'editorial');
  assert.equal(profile.themeConfig.bgColor, '#123456');
  render().undoTheme();
  assert.equal(profile.archetypeId, original.archetypeId);
  assert.deepEqual(profile.themeConfig, original.themeConfig);
  assert.equal(profile.bio, 'Written after restyling');
  for (let step = 0; step < 7; step++) render().applyTheme({ ...profile.themeConfig, bgColor: `#00000${step}` });
  for (let step = 0; step < 5; step++) render().undoTheme();
  assert.equal(render().canUndoTheme, false);
  render().applyTheme({ ...profile.themeConfig, bgColor: '#ffffff' });
  render().resetThemeHistory();
  assert.equal(render().canUndoTheme, false);
  render().applyTheme({ ...profile.themeConfig, bgColor: '#222222' });
  profile = { ...profile, id: 'another-profile' };
  render();
  assert.equal(render().canUndoTheme, false);
});

test('template choices delegate trials to the main preview without changing the current draft', () => {
  const profile = { ...createBlankProfile('my-page'), displayName: 'My own identity', bio: 'My own bio' };
  const before = JSON.stringify(profile);
  const attempts = [];
  const { TemplateRestylePanel } = loadTs('src/components/studio/TemplateRestylePanel.tsx', { __globals: globals });
  const tree = TemplateRestylePanel({ profile, tryingTemplateId: 'sound', onTryTemplate: (id, trigger) => attempts.push({ id, trigger }) });
  const trigger = { focus() {} };
  button(tree, 'Frame').props.onClick({ currentTarget: trigger });
  assert.equal(attempts[0].id, 'frame');
  assert.equal(attempts[0].trigger, trigger);
  assert.equal(button(tree, 'Sound').props['aria-pressed'], true);
  assert.equal(button(tree, 'Frame').props['data-template-id'], 'frame');
  assert.equal(elements(tree, node => node.props?.profile).length, 0);
  assert.equal(JSON.stringify(profile), before);
});

test('template preselection saves privately, retains details after failure and supports retry', async () => {
  const state = hookHarness();
  let profile = createBlankProfile('my-page');
  let saves = 0;
  let completed = '';
  const { TemplatePicker } = loadTs('src/components/studio/TemplatePicker.tsx', { react: state.hooks, './HandleField': { HandleField: () => null }, './ImageUpload': { ImageUpload: () => null }, __globals: { ...globals, window: {}, sessionStorage: { setItem() {} } } });
  const render = () => state.render(() => expandPicker(TemplatePicker({ profile, initialTemplate: 'practice', savedUsername: '', skipCards: false, saving: false,
    onSave: async () => ++saves > 1, onApply: next => { profile = next; }, onStarterSaved: username => { completed = username; } })));
  let tree = render();
  assert.equal(elements(tree, node => node.props?.className === 'studio-starter-grid').length, 0);
  elements(tree, node => node.props?.onAvailabilityChange)[0].props.onAvailabilityChange({ availability: 'available', validationError: null });
  elements(tree, node => node.props?.label === 'Display name')[0].props.onChange('My practice');
  elements(tree, node => node.props?.label === 'A little about you')[0].props.onChange('A bio of my own');
  elements(tree, node => node.props?.label === 'Profile photo')[0].props.onChange('https://example.com/my-avatar.webp');
  button(render(), 'Continue to essentials').props.onClick();
  tree = render();
  const destinations = elements(tree, node => node.props?.type === 'url');
  assert.ok(destinations.length > 0 && destinations.length <= 3);
  destinations[0].props.onChange('https://example.com/my-booking');
  await button(render(), 'Save draft & open Studio').props.onClick();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(completed, '');
  assert.equal(profile.displayName, 'My practice');
  assert.equal(profile.bio, 'A bio of my own');
  assert.equal(profile.avatarUrl, 'https://example.com/my-avatar.webp');
  assert.ok(profile.blocks.some(block => block.destinationUrl === 'https://example.com/my-booking' && block.isActive));
  assert.match(content(render()), /Could not save this draft/);
  await button(render(), 'Save draft & open Studio').props.onClick();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(saves, 2);
  assert.equal(completed, 'my-page');
});

test('changing templates ignores invalid destinations belonging to the previous choice', async () => {
  const state = hookHarness();
  const profile = createBlankProfile('my-page');
  let saved = false;
  const { TemplatePicker } = loadTs('src/components/studio/TemplatePicker.tsx', { react: state.hooks, './HandleField': { HandleField: () => null }, './ImageUpload': { ImageUpload: () => null }, __globals: globals });
  const render = () => state.render(() => expandPicker(TemplatePicker({ profile, initialTemplate: 'canvas', savedUsername: '', skipCards: false, saving: false, onSave: async () => { saved = true; return true; }, onApply() {}, onStarterSaved() {} })));
  elements(render(), node => node.props?.onAvailabilityChange)[0].props.onAvailabilityChange({ availability: 'available', validationError: null });
  elements(render(), node => node.props?.label === 'Display name')[0].props.onChange('My page');
  button(render(), 'Continue to essentials').props.onClick();
  elements(render(), node => node.props?.type === 'url')[0].props.onChange('invalid-canvas-url');
  button(render(), 'Back').props.onClick(); button(render(), 'Change template').props.onClick();
  button(render(), 'Journal').props.onClick(); button(render(), 'Make it yours').props.onClick(); button(render(), 'Continue to essentials').props.onClick();
  assert.ok(elements(render(), node => node.props?.type === 'url').every(field => field.props.value === ''));
  button(render(), 'Save draft & open Studio').props.onClick(); await new Promise(resolve => setImmediate(resolve));
  assert.equal(saved, true);
});
