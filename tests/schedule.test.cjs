const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

function scheduleHarness(blocks) {
  let effect, cleanup, value, sequence = 0;
  let now = Date.parse('2026-10-19T00:00:00Z');
  const timers = new Map();
  const listeners = new Map();
  const { useScheduleNow } = loadTs('src/lib/schedule.ts', {
    react: { useState: () => [value, next => { value = next; }], useEffect: next => { effect = next; } },
    __globals: {
      Date: class extends Date { static now() { return now; } },
      setTimeout: (callback, delay) => { const id = ++sequence; timers.set(id, { callback, delay }); return id; },
      clearTimeout: id => timers.delete(id),
      document: { hidden: false, addEventListener: (name, callback) => listeners.set(name, callback),
        removeEventListener: name => listeners.delete(name) },
    },
  });
  useScheduleNow(blocks);
  cleanup = effect();
  return {
    timers, listeners, cleanup,
    advance: milliseconds => { now += milliseconds; },
    flush: () => { const [id, timer] = timers.entries().next().value; timers.delete(id); timer.callback(); },
    value: () => value,
  };
}

test('schedule hook leaves unscheduled and inactive profiles idle', () => {
  for (const blocks of [[], [{ isActive: false, scheduleStart: '2026-10-19T00:00:01Z' }]]) {
    const clock = scheduleHarness(blocks);
    assert.equal(clock.timers.size, 0);
    assert.equal(clock.listeners.size, 0);
    assert.equal(clock.value(), undefined);
  }
});

test('schedule hook targets real transitions, ignores invalid dates and cleans up', () => {
  const clock = scheduleHarness([
    { isActive: true, scheduleStart: '2026-10-19T00:00:01Z', scheduleEnd: '2026-10-19T00:00:03Z' },
    { isActive: false, scheduleStart: '2026-10-19T00:00:00.500Z' },
    { isActive: true, scheduleStart: 'invalid' },
  ]);
  clock.flush();
  assert.equal([...clock.timers.values()][0].delay, 1000);
  clock.advance(1000);
  clock.flush();
  assert.equal([...clock.timers.values()][0].delay, 2000);
  clock.advance(2000);
  clock.listeners.get('visibilitychange')();
  assert.equal(clock.value(), Date.parse('2026-10-19T00:00:03Z'));
  assert.equal(clock.timers.size, 0);
  clock.cleanup();
  assert.equal(clock.listeners.size, 0);
});
