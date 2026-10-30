const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness } = require('./studio-hook-harness.cjs');
const globals = { crypto, structuredClone };
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });

function fixture(kind = 'studio') {
  const hooks = studioHookHarness();
  let profile = { ...createBlankProfile('my-page'), blocks: [{ id: 'one', type: 'link', title: 'Old', sortOrder: 0, isActive: true }],
    pageLayout: { version: 1, enabled: true, sections: [{ id: 'first', columns: 2 }] } };
  let scope = 'account:a';
  const changes = [];
  let delayed = false;
  const hookName = kind === 'studio' ? 'useStudioHistory' : 'useContentHistory';
  const hook = loadTs(`src/lib/studio/${hookName}.ts`, { react: hooks.react, __globals: globals })[hookName];
  return { render: () => hooks.render(() => hook(profile, next => { changes.push(next); if (!delayed) profile = next; }, scope)),
    profile: () => profile, replace: next => { profile = next; }, scope: next => { scope = next; },
    changes, delay: () => { delayed = true; } };
}

module.exports = { fixture, createBlankProfile };
