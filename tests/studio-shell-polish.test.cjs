const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const { studioPublishAction } = loadTs('src/lib/studio/publishAction.ts');
const { studioPlanChip, daysLeft } = loadTs('src/lib/studio/planChip.ts');
const { menuTarget } = loadTs('src/lib/studio/menuNav.ts');
const { hiddenBlockCount, hiddenBlocksText, showAllBlocks } = loadTs('src/lib/studio/hiddenBlocks.ts');

test('the primary action says Publish before the first publish, Update when the live page differs, and Published when it matches', () => {
  assert.deepEqual({ ...studioPublishAction({ status: 'Unsaved changes', published: false, dirty: true }) }, { label: 'Publish', state: 'publish', inSync: false });
  assert.equal(studioPublishAction({ status: 'Draft saved', published: false, dirty: false }).label, 'Publish');
  assert.equal(studioPublishAction({ status: 'Published', published: true, dirty: false }).label, 'Published');
  assert.equal(studioPublishAction({ status: 'Published', published: true, dirty: false }).inSync, true);
  assert.equal(studioPublishAction({ status: 'Unsaved changes', published: true, dirty: true }).label, 'Update');
  assert.equal(studioPublishAction({ status: 'Draft saved', published: true, dirty: false }).label, 'Update', 'a saved draft that was never published over the live page is still an update');
  assert.equal(studioPublishAction({ status: 'Could not save', published: true, dirty: true }).label, 'Update');
  assert.equal(studioPublishAction({ status: 'Published', published: true, dirty: true }).label, 'Update', 'edits after a publish');
  assert.equal(studioPublishAction({ status: 'Publishing…', published: true, dirty: false }).label, 'Publishing…');
  assert.equal(studioPublishAction({ status: 'Publishing…', published: false, dirty: false }).state, 'working');
});

test('the plan chip names Not on Pro, Pro, a gift year and a trial with its days left', () => {
  const now = Date.parse('2026-11-01T12:00:00Z');
  const day = 86_400_000;
  assert.deepEqual({ ...studioPlanChip({ planStatus: 'free', planGrant: 'free', now }) }, { label: 'Not on Pro', tone: 'none' });
  assert.equal(studioPlanChip({ planStatus: undefined, planGrant: undefined, now }).label, 'Not on Pro');
  assert.equal(studioPlanChip({ planStatus: 'pro', planGrant: 'paid', now }).label, 'Pro');
  assert.equal(studioPlanChip({ planStatus: 'pro', planGrant: undefined, now }).label, 'Pro');
  assert.equal(studioPlanChip({ planStatus: 'pro', planGrant: 'gift', now }).label, 'Pro · gift year');
  assert.equal(studioPlanChip({ planStatus: 'pro', planGrant: 'trial', validUntil: new Date(now + 9 * day - 1000).toISOString(), now }).label, 'Pro trial · 9 days left');
  assert.equal(studioPlanChip({ planStatus: 'pro', planGrant: 'trial', validUntil: new Date(now + 3600_000).toISOString(), now }).label, 'Pro trial · 1 day left');
  assert.equal(studioPlanChip({ planStatus: 'pro', planGrant: 'trial', now }).label, 'Pro trial', 'no end date known yet');
  assert.equal(studioPlanChip({ planStatus: 'trial', planGrant: undefined, now }).tone, 'trial');
  assert.equal(studioPlanChip({ planStatus: 'pro', planGrant: 'trial', validUntil: new Date(now - day).toISOString(), now }).label, 'Pro trial');
  assert.equal(daysLeft('not a date', now), null);
  assert.equal(daysLeft(null, now), null);
});

test('a trial that has just started reads 14 days when measured from the moment its end date was read, not from page load', () => {
  const day = 86_400_000;
  const pageLoad = Date.parse('2026-11-01T12:00:00Z');
  const publishedAt = pageLoad + 90_000;
  const validUntil = new Date(publishedAt + 14 * day).toISOString();
  const readAt = publishedAt + 400;
  assert.equal(daysLeft(validUntil, readAt), 14);
  assert.equal(studioPlanChip({ planStatus: 'pro', planGrant: 'trial', validUntil, now: readAt }).label, 'Pro trial · 14 days left');
  assert.equal(daysLeft(validUntil, pageLoad), 15, 'a stale page-load reading overstates it, which is why the read time is used');
  assert.equal(daysLeft(new Date(readAt + 14 * day).toISOString(), readAt), 14, 'exactly 14 days is 14');
});

test('menu keys wrap around and Home and End jump to the ends', () => {
  assert.equal(menuTarget('ArrowDown', 0, 3), 1);
  assert.equal(menuTarget('ArrowDown', 2, 3), 0);
  assert.equal(menuTarget('ArrowUp', 0, 3), 2);
  assert.equal(menuTarget('ArrowUp', -1, 3), 2);
  assert.equal(menuTarget('ArrowDown', -1, 3), 0);
  assert.equal(menuTarget('Home', 2, 3), 0);
  assert.equal(menuTarget('End', 0, 3), 2);
  assert.equal(menuTarget('a', 0, 3), null);
  assert.equal(menuTarget('ArrowDown', 0, 0), null);
});

test('hidden items are counted, described and switched back on without touching anything else', () => {
  const blocks = [{ id: 'a', isActive: true, sortOrder: 0 }, { id: 'b', isActive: false, sortOrder: 1 }, { id: 'c', isActive: false, sortOrder: 2 }];
  assert.equal(hiddenBlockCount(blocks), 2);
  assert.equal(hiddenBlockCount([]), 0);
  assert.equal(hiddenBlocksText(1), '1 item is hidden from your page.');
  assert.equal(hiddenBlocksText(3), '3 items are hidden from your page.');
  const shown = showAllBlocks(blocks);
  assert.deepEqual(shown.map(block => block.isActive), [true, true, true]);
  assert.deepEqual(shown.map(block => block.id), ['a', 'b', 'c']);
  assert.equal(shown[0], blocks[0], 'untouched blocks keep their identity');
  assert.equal(blocks[1].isActive, false, 'the input is not mutated');
});

const { joinLabels, labelSeparator } = loadTs('src/lib/studio/labelList.ts');
const { timezoneOptions, displayTimezone } = loadTs('src/lib/studio/timezones.ts');
const { isTimezone } = loadTs('src/lib/studio/scheduling.ts');

test('unavailable settings read as a sentence, not a comma run', () => {
  assert.equal(joinLabels(['Visual effect']), 'Visual effect');
  assert.equal(joinLabels(['Visual effect', 'Animate page entrance']), 'Visual effect and Animate page entrance');
  assert.equal(joinLabels(['A', 'B', 'C']), 'A, B and C');
  assert.equal(labelSeparator(1, 2), '');
  assert.equal(labelSeparator(0, 2), ' and ');
});

test('the timezone select offers valid common zones and never rewrites a saved one', () => {
  const options = timezoneOptions('UTC');
  assert.ok(options.length >= 40);
  assert.ok(options.every(option => isTimezone(option.value)), 'every offered value is a real IANA zone');
  assert.equal(new Set(options.map(option => option.value)).size, options.length, 'no duplicates');
  assert.equal(options[0].value, 'UTC');
  assert.ok(options.some(option => option.value === 'Asia/Kolkata'));
  const legacy = timezoneOptions('Asia/Calcutta');
  assert.equal(legacy[0].value, 'Asia/Calcutta', 'a valid saved zone that is not listed stays selectable, first');
  assert.equal(legacy.length, options.length + 1);
  assert.match(timezoneOptions('Mars/Base')[0].label, /not recognised/);
  assert.equal(timezoneOptions('Europe/Paris').length, options.length);
});

test('legacy IANA aliases display under the listed name without being rewritten', () => {
  assert.equal(displayTimezone('Asia/Calcutta'), 'Asia/Kolkata');
  assert.equal(displayTimezone('Asia/Saigon'), 'Asia/Ho_Chi_Minh');
  assert.equal(displayTimezone('Asia/Katmandu'), 'Asia/Kathmandu');
  assert.equal(displayTimezone('Asia/Rangoon'), 'Asia/Yangon');
  assert.equal(displayTimezone('Europe/Paris'), 'Europe/Paris');
  assert.equal(displayTimezone('Mars/Base'), 'Mars/Base');
  assert.equal(displayTimezone('toString'), 'toString');
  assert.equal(timezoneOptions(displayTimezone('Asia/Calcutta')).length, timezoneOptions('UTC').length, 'India is already in the list, so no raw alias is added');
  assert.equal(timezoneOptions(displayTimezone('Asia/Calcutta')).some(option => option.value === 'Asia/Calcutta'), false);
});

const React = require('react');
function find(node, predicate) {
  if (!node || typeof node !== 'object') return [];
  return [...(predicate(node) ? [node] : []), ...React.Children.toArray(node.props?.children).flatMap(child => find(child, predicate))];
}

test('the toolbar button reads Publish, Update or Published from the live state and stays quiet when nothing would change', () => {
  const { StudioToolbar } = loadTs('src/components/studio/StudioToolbar.tsx', { 'next/link': props => React.createElement('a', props) });
  const base = { saving: false, publishReason: null, trialActive: false, view: 'edit', onChangeView() {}, toolbarRef: { current: null }, profiles: [], currentKnown: false,
    profileUsername: 'maya', profileLabel: 'Maya', draftHandle: 'maya', onSwitch() {}, onSaveDraft() {}, onPublish() {} };
  const state = (status, published) => ({ canEdit: true, status, published, liveHandle: published ? 'maya' : '', saveConflict: false, lastSaveAttempt: null, reloadRequired: false });
  const publish = props => find(StudioToolbar({ ...base, ...props }), node => node.type === 'button' && node.props.className === 'studio-primary')[0];
  const text = button => find(button, node => node.props?.className === 'studio-primary-label').map(node => node.props.children).join('');
  const fresh = publish({ state: state('Unsaved changes', false), dirty: true });
  assert.equal(text(fresh), 'Publish');
  assert.equal(fresh.props.disabled, false);
  const update = publish({ state: state('Unsaved changes', true), dirty: true });
  assert.equal(text(update), 'Update');
  assert.equal(update.props['data-state'], 'update');
  assert.equal(text(publish({ state: state('Draft saved', true), dirty: false })), 'Update');
  const current = publish({ state: state('Published', true), dirty: false });
  assert.equal(text(current), 'Published');
  assert.equal(current.props.disabled, true, 'nothing to push');
  assert.equal(current.props['data-state'], 'current');
  assert.equal(text(publish({ state: state('Publishing…', true), dirty: false, saving: true })), 'Publishing…');
});

test('the toolbar shows a plan chip only when it is given a plan, and sends its click to Settings', () => {
  const { StudioToolbar } = loadTs('src/components/studio/StudioToolbar.tsx', { 'next/link': props => React.createElement('a', props) });
  const base = { state: { canEdit: true, status: 'Draft saved', published: false, liveHandle: '', saveConflict: false, lastSaveAttempt: null }, dirty: false, saving: false, publishReason: null, view: 'edit',
    onChangeView() {}, toolbarRef: { current: null }, profiles: [], currentKnown: false, profileUsername: 'maya', profileLabel: 'Maya', onSwitch() {}, onSaveDraft() {}, onPublish() {} };
  const chips = tree => find(tree, node => node.props?.plan && node.props?.onOpen);
  assert.equal(chips(StudioToolbar(base)).length, 0);
  let opened = 0;
  const withPlan = StudioToolbar({ ...base, plan: { profileId: 'p1', planStatus: 'pro', planGrant: 'trial' }, onOpenPlan: () => { opened++; } });
  const [chip] = chips(withPlan);
  assert.equal(chip.props.plan.planGrant, 'trial');
  chip.props.onOpen();
  assert.equal(opened, 1);
});

test('the page menu renders as a closed menu button with the page, address and status, and a plan chip names its plan', () => {
  const { renderToStaticMarkup } = require('react-dom/server');
  const { PageSwitcher } = loadTs('src/components/studio/PageSwitcher.tsx');
  const { PlanChip } = loadTs('src/components/studio/PlanChip.tsx');
  const html = renderToStaticMarkup(React.createElement(PageSwitcher, { pages: [{ username: 'maya', displayName: 'Maya' }], currentKnown: true, current: { username: 'maya', displayName: 'Maya Okafor' }, statusLabel: 'Draft saved', statusDot: 'unsaved' }));
  assert.match(html, /aria-haspopup="menu"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /Maya Okafor/);
  assert.match(html, /@maya/);
  assert.match(html, /data-dot="unsaved"/);
  assert.doesNotMatch(html, /role="menu"/, 'closed until opened');
  assert.doesNotMatch(html, /<select/, 'no native select');
  const trial = renderToStaticMarkup(React.createElement(PlanChip, { plan: { profileId: 'p1', planStatus: 'pro', planGrant: 'trial' } }));
  assert.match(trial, /Pro trial/);
  assert.match(trial, /data-tone="trial"/);
  assert.match(renderToStaticMarkup(React.createElement(PlanChip, { plan: { profileId: 'p1', planStatus: 'free' } })), />Not on Pro</);
});
