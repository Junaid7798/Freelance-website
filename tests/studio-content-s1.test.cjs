const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');

const globals = { __globals: { crypto, structuredClone } };
const model = loadTs('src/lib/studio/model.ts', globals);
const history = loadTs('src/lib/studio/contentHistory.ts', globals);
const machine = loadTs('src/lib/studio/reorderMachine.ts', globals);
const { blockRowStatus, rowShowsOn } = loadTs('src/lib/studio/blockRowStatus.ts', globals);
const { pushThemeHistory, popThemeHistory } = loadTs('src/lib/studio/themeHistory.ts', globals);

// Results come from another vm realm, so compare plain JSON copies.
const plain = value => JSON.parse(JSON.stringify(value));
const ids = blocks => blocks.map(block => block.id);
const makeBlocks = (...names) => model.orderBlocks(names.map(name => ({ id: name, type: 'link', title: name.toUpperCase(), isActive: true, sortOrder: 0, metadata: {} })));

// A minimal stand-in for useContentHistory: the same pure functions, applied to a profile held in a variable.
function session(blocks, socials = []) {
  const store = { profile: { id: 'p1', blocks, socials }, state: history.EMPTY_CONTENT_HISTORY };
  const api = {
    store,
    commit(action, title, next) {
      const socialsChanged = next.socials !== undefined && JSON.stringify(next.socials) !== JSON.stringify(store.profile.socials);
      store.state = history.recordContent(store.state, store.profile, action, title, socialsChanged);
      store.profile = { ...store.profile, blocks: next.blocks, ...(socialsChanged ? { socials: next.socials } : {}) };
    },
    run(step) {
      const result = step(store.state, store.profile);
      if (!result.entry) return null;
      store.state = result.state;
      const applied = history.appliedContent(store.profile, result);
      store.profile = { ...store.profile, blocks: applied.blocks, socials: applied.socials };
      return result.entry;
    },
    undo() { return api.run(history.undoContent); },
    redo() { return api.run(history.redoContent); },
  };
  return api;
}

test('moveBlock moves to the start, the end and between, and leaves invalid moves untouched', () => {
  const blocks = makeBlocks('a', 'b', 'c', 'd');
  assert.deepEqual(plain(ids(model.moveBlock(blocks, 3, 0))), ['d', 'a', 'b', 'c']);
  assert.deepEqual(plain(ids(model.moveBlock(blocks, 0, 3))), ['b', 'c', 'd', 'a']);
  assert.deepEqual(plain(ids(model.moveBlock(blocks, 1, 2))), ['a', 'c', 'b', 'd']);
  assert.equal(model.moveBlock(blocks, 2, 2), blocks);
  for (const [from, to] of [[-1, 0], [0, 4], [4, 0], [0, -1], [1.5, 2], [0, Number.NaN]]) assert.equal(model.moveBlock(blocks, from, to), blocks);
  assert.deepEqual(plain(ids(blocks)), ['a', 'b', 'c', 'd'], 'the input is never mutated');
  assert.deepEqual(plain(ids(model.reorder(blocks, 0, 1))), ['b', 'a', 'c', 'd'], 'reorder() keeps working');
});

test('pushThemeHistory keeps its 5-step cap and takes an optional larger cap', () => {
  const six = [1, 2, 3, 4, 5, 6].reduce((acc, value) => pushThemeHistory(acc, value), []);
  assert.deepEqual(plain(six), [2, 3, 4, 5, 6]);
  const many = Array.from({ length: 30 }, (_, index) => index).reduce((acc, value) => pushThemeHistory(acc, value, 20), []);
  assert.equal(many.length, 20);
  assert.equal(many[0], 10);
  assert.deepEqual(plain(popThemeHistory([1, 2]).history), [1]);
});

test('each content action pushes exactly one history entry and undo/redo restores the blocks', () => {
  const s = session(makeBlocks('a', 'b', 'c'));
  const original = plain(s.store.profile.blocks);
  const actions = [
    ['duplicate', 'A', () => model.duplicateBlock(s.store.profile.blocks, 'a')],
    ['hide', 'B', () => s.store.profile.blocks.map(block => block.id === 'b' ? { ...block, isActive: false } : block)],
    ['show', 'B', () => s.store.profile.blocks.map(block => block.id === 'b' ? { ...block, isActive: true } : block)],
    ['move', 'C', () => model.orderBlocks(model.moveBlock(s.store.profile.blocks, 2, 0))],
    ['delete', 'A', () => model.orderBlocks(s.store.profile.blocks.slice(1))],
    ['add', 'Link', () => model.orderBlocks([...s.store.profile.blocks, { id: 'n', type: 'link', title: 'Link', isActive: true, sortOrder: 0, metadata: {} }])],
  ];
  const snapshots = [original];
  actions.forEach(([action, title, build], index) => {
    s.commit(action, title, { blocks: build() });
    snapshots.push(plain(s.store.profile.blocks));
    assert.equal(s.store.state.history.length, index + 1, `${action} adds one entry`);
  });
  for (let index = actions.length - 1; index >= 0; index--) {
    const entry = s.undo();
    assert.equal(entry.action, actions[index][0]);
    assert.equal(entry.title, actions[index][1]);
    assert.deepEqual(plain(s.store.profile.blocks), snapshots[index]);
  }
  assert.equal(s.undo(), null);
  for (let index = 0; index < actions.length; index++) {
    assert.equal(s.redo().action, actions[index][0]);
    assert.deepEqual(plain(s.store.profile.blocks), snapshots[index + 1]);
  }
  assert.equal(s.redo(), null);
});

test('the history is capped at 20 entries and drops the oldest first', () => {
  const s = session(makeBlocks('a', 'b'));
  for (let index = 0; index < 25; index++) s.commit('move', `step ${index}`, { blocks: model.orderBlocks(model.moveBlock(s.store.profile.blocks, index % 2, (index + 1) % 2)) });
  assert.equal(s.store.state.history.length, history.CONTENT_HISTORY_LIMIT);
  assert.equal(s.store.state.history[0].title, 'step 5');
  let undone = 0;
  while (s.undo()) undone++;
  assert.equal(undone, 20);
  assert.equal(s.store.state.future.length, 20);
});

test('a new action clears redo and undo of an earlier step then redo is gone', () => {
  const s = session(makeBlocks('a', 'b', 'c'));
  s.commit('move', 'A', { blocks: model.orderBlocks(model.moveBlock(s.store.profile.blocks, 0, 2)) });
  s.undo();
  assert.equal(s.store.state.future.length, 1);
  s.commit('hide', 'B', { blocks: s.store.profile.blocks.map(block => block.id === 'b' ? { ...block, isActive: false } : block) });
  assert.equal(s.store.state.future.length, 0);
  assert.equal(s.redo(), null);
});

test('labels follow the next step and read plainly when empty', () => {
  const s = session(makeBlocks('a', 'b'));
  assert.equal(history.undoLabel(s.store.state), 'Undo');
  assert.equal(history.redoLabel(s.store.state), 'Redo');
  s.commit('move', 'A', { blocks: model.orderBlocks(model.moveBlock(s.store.profile.blocks, 0, 1)) });
  assert.equal(history.undoLabel(s.store.state), 'Undo move');
  s.undo();
  assert.equal(history.redoLabel(s.store.state), 'Redo move');
  assert.equal(history.undoLabel(s.store.state), 'Undo');
});

test('history resets on a profile switch and keeps itself on the same profile', () => {
  const s = session(makeBlocks('a', 'b'));
  s.commit('move', 'A', { blocks: model.orderBlocks(model.moveBlock(s.store.profile.blocks, 0, 1)) });
  const same = history.contentHistoryOnProfileChange('p1/scope', 'p1/scope', s.store.state);
  assert.equal(same, s.store.state);
  const switched = history.contentHistoryOnProfileChange('p1/scope', 'p2/scope', s.store.state);
  assert.equal(switched.history.length, 0);
  assert.equal(switched.future.length, 0);
  const reset = history.resetContentHistory(s.store.state);
  assert.equal(reset.history.length, 0);
  assert.notEqual(reset.stamp, s.store.state.stamp, 'the stamp changes so stale delete notices disappear');
});

test('undo keeps social icons unless the step changed them, and then restores them', () => {
  const s = session(makeBlocks('a', 'b'), [{ platform: 'instagram', url: 'https://instagram.com/a' }]);
  s.commit('move', 'A', { blocks: model.orderBlocks(model.moveBlock(s.store.profile.blocks, 0, 1)) });
  s.store.profile = { ...s.store.profile, socials: [] };
  s.undo();
  assert.equal(s.store.profile.socials.length, 0, 'a later social edit survives a block undo');
  assert.equal(s.store.state.socialsEpoch, 0);
  const t = session(makeBlocks('a'), []);
  t.commit('add', 'Instagram', { blocks: t.store.profile.blocks, socials: [{ platform: 'instagram', url: 'https://instagram.com/a' }] });
  assert.equal(t.store.profile.socials.length, 1);
  t.undo();
  assert.equal(t.store.profile.socials.length, 0);
  assert.equal(t.store.state.socialsEpoch, 1);
});

test('the keyboard reorder machine picks up, moves, drops and cancels', () => {
  const lift = machine.liftStart('b', 1, 4);
  assert.deepEqual(plain(lift), { id: 'b', from: 1, to: 1, count: 4 });
  assert.equal(machine.liftStart('x', 4, 4), null);
  const down = machine.liftKey(lift, 'ArrowDown');
  assert.equal(down.to, 2);
  assert.equal(machine.liftKey(machine.liftKey(down, 'ArrowDown'), 'ArrowDown').to, 3, 'clamped at the end');
  assert.equal(machine.liftKey(lift, 'Home').to, 0);
  assert.equal(machine.liftKey(lift, 'End').to, 3);
  assert.equal(machine.liftKey(machine.liftKey(lift, 'Home'), 'ArrowUp').to, 0, 'clamped at the start');
  const atStart = machine.liftKey(lift, 'Home');
  assert.equal(machine.liftKey(atStart, 'ArrowUp'), atStart, 'no change returns the same state');
  assert.deepEqual(plain(machine.liftDrop(down)), { move: { from: 1, to: 2 } });
  assert.deepEqual(plain(machine.liftDrop(lift)), { move: null });
  // Escape never produces a move: the list only changes through liftDrop, so a cancelled lift leaves the blocks as they were.
  const blocks = makeBlocks('a', 'b', 'c', 'd');
  const cancelled = machine.liftKey(lift, 'End');
  assert.equal(cancelled.from, 1);
  assert.deepEqual(plain(ids(blocks)), ['a', 'b', 'c', 'd']);
  const { move } = machine.liftDrop(cancelled);
  assert.deepEqual(plain(ids(model.moveBlock(blocks, move.from, move.to))), ['a', 'c', 'd', 'b']);
});

test('reorder announcements use the specified copy', () => {
  const lift = machine.liftStart('b', 1, 4);
  const moved = machine.liftKey(lift, 'ArrowDown');
  assert.equal(machine.pickupMessage('Shop', lift), 'Picked up Shop. Position 2 of 4. Arrow keys move, Space drops, Escape cancels.');
  assert.equal(machine.moveMessage('Shop', moved), 'Shop, position 3 of 4.');
  assert.equal(machine.dropMessage('Shop', moved), 'Shop moved to position 3 of 4.');
  assert.equal(machine.dropMessage('Shop', lift), 'Shop dropped. Position unchanged.');
  assert.equal(machine.cancelMessage('Shop', moved), 'Move cancelled. Shop is back at position 2 of 4.');
  assert.equal(machine.REORDER_HINT, 'Press Space to pick up. Arrow keys move, Space drops, Escape cancels.');
});

test('a dragged row targets the slot whose midpoint it has crossed, clamped to the list', () => {
  const mids = [30, 98, 166, 234];
  assert.equal(machine.targetIndex(1, 98, mids), 1);
  assert.equal(machine.targetIndex(1, 170, mids), 2);
  assert.equal(machine.targetIndex(1, 240, mids), 3);
  assert.equal(machine.targetIndex(1, 9999, mids), 3);
  assert.equal(machine.targetIndex(2, 90, mids), 1);
  assert.equal(machine.targetIndex(2, -500, mids), 0);
  assert.equal(machine.targetIndex(0, 100, [30]), 0);
});

test('row status reads visible, scheduled and hidden states in the profile time zone', () => {
  const base = { id: 'a', type: 'link', title: 'T', isActive: true, sortOrder: 0, metadata: {} };
  const now = Date.parse('2026-11-05T12:00:00Z');
  const status = (patch, at = now) => plain(blockRowStatus({ ...base, ...patch }, at, 'Asia/Karachi'));
  assert.deepEqual(status({}), { kind: 'visible', text: 'Visible', muted: false });
  assert.deepEqual(status({ isActive: false }), { kind: 'hidden', text: 'Hidden', muted: true });
  assert.equal(status({ scheduleStart: '2026-11-10T05:00:00Z' }).text, 'Starts 10 Nov');
  assert.equal(status({ scheduleEnd: '2026-11-12T10:00:00Z' }).text, 'Showing until 12 Nov');
  assert.equal(status({ scheduleStart: '2026-11-01T00:00:00Z', scheduleEnd: '2026-11-01T10:00:00Z' }).text, 'Ended 1 Nov');
  assert.equal(status({ scheduleStart: '2026-11-10T21:00:00Z' }).text, 'Starts 11 Nov', 'a late-evening UTC start is the next day in Karachi');
  const sample = (patch, flag) => plain(blockRowStatus({ ...base, ...patch }, now, 'Asia/Karachi', flag));
  assert.deepEqual(sample({ isActive: false }, true), { kind: 'sample', text: 'Sample', muted: false }, 'an unfilled template item the preview shows reads as Sample, at full strength rather than greyed out');
  const sampleRow = blockRowStatus({ ...base, isActive: false }, now, 'Asia/Karachi', true);
  assert.equal(rowShowsOn({ ...base, isActive: false }, sampleRow), true, 'a sample row shows the eye as on because the preview shows it');
  assert.equal(rowShowsOn({ ...base, isActive: false }, blockRowStatus({ ...base, isActive: false }, now, 'Asia/Karachi', false)), false, 'a hidden row keeps the crossed-out eye');
  assert.equal(rowShowsOn(base, blockRowStatus(base, now, 'Asia/Karachi')), true);
  assert.deepEqual(sample({ isActive: false }, false), { kind: 'hidden', text: 'Hidden', muted: true }, 'without the sample flag it is Hidden');
  assert.equal(sample({ isActive: true }, true).text, 'Visible', 'a block that is on is never a sample');
});

test('the studio page wires content history in place of the old delete restore', () => {
  const page = fs.readFileSync('src/app/studio/page.tsx', 'utf8');
  const controls = fs.readFileSync('src/components/studio/useStudioHistoryControls.ts', 'utf8');
  const coordinator = fs.readFileSync('src/lib/studio/useStudioHistory.ts', 'utf8');
  assert.doesNotMatch(page, /deletedBlock|restoreDelete|DeletedBlockState/);
  assert.match(page, /useStudioHistory\(state\.profile, update, historyScope\)/);
  for (const field of ['state.recoveryScope', 'state.canEdit', 'state.layoutCommerceWritesEnabled']) {
    assert.ok(page.split('const historyScope =')[1].split(';')[0].includes(field), field);
  }
  assert.match(page, /studio-content\.css/);
  assert.match(controls, /resetHistories: [^\n]*contentHistory\.reset\(\)/);
  assert.match(coordinator, /resetThemeHistory: reset/, 'Appearance and content reset the common timeline');
  assert.match(coordinator, /contentHistory: \{[^\n]*reset \}/);
  assert.match(page, /await reloadLatest\(\);\r?\n    resetHistories\(\);/, 'Reload latest resets content history');
  assert.match(page, /onReview=\{\(\) => \{[^}]*resetHistories\(\)[^}]*recover\(\)/, 'Recover resets content history');
  assert.match(page, /startNew[\s\S]*resetHistories\(\)/, 'New page resets content history');
  assert.match(controls, /target\?\.closest\('input,textarea,select/, 'shortcuts are ignored inside text fields');
  assert.match(controls, /active: preview\.tab === 'Content'/, 'shortcuts stay on the Content tab');
  assert.match(controls, /studio-rows\[data-reordering\]/, 'shortcuts stay off during keyboard reorder');
});

test('the content panel uses the row grid, menu and reorder hook', () => {
  const panel = fs.readFileSync('src/components/studio/ContentPanel.tsx', 'utf8');
  const row = fs.readFileSync('src/components/studio/BlockRow.tsx', 'utf8');
  const menu = fs.readFileSync('src/components/studio/BlockMenu.tsx', 'utf8');
  assert.match(panel, /useBlockReorder/);
  assert.match(panel, /reorderDisabled=\{productDetailsPending\}/, 'the shared row renderer disables reorder for both layouts');
  assert.match(panel, /custom \? <SectionRows[\s\S]*: blocks\.map\(\(block, index\) => renderBlock\(block, index\)\)/);
  assert.match(panel, /Your page is ready for its first link\./);
  assert.doesNotMatch(panel, /Add content|studio-add-menu/, 'the Add content button was replaced by smart-add in S3');
  for (const label of ['Duplicate', 'Move up', 'Move down', 'Move to top', 'Move to bottom', 'Delete']) assert.match(row, new RegExp(`label: '${label}'`));
  assert.match(row, /aria-label=\{`Reorder \$\{title\}`\}/);
  assert.match(row, /aria-label=\{`Show \$\{title\} on page`\}/);
  assert.match(menu, /`More actions for \$\{title\}`/);
  assert.match(menu, /aria-haspopup="menu"/);
  const css = fs.readFileSync('src/components/studio/studio-content.css', 'utf8');
  assert.match(css, /grid-template-columns:44px minmax\(0,1fr\) 44px 44px/);
  assert.match(css, /touch-action:none/);
  assert.equal((css.match(/touch-action:none/g) || []).length, 1, 'touch-action:none applies to the handle only');
});
