const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

function harness(returnTo = '/studio?new=1&template=shop') {
  const states = [], requests = [], redirects = [];
  let index = 0, response = { ok: true, status: 202, json: async () => ({ success: true }) };
  const { StudioStart } = loadTs('src/components/studio/StudioStart.tsx', {
    react: { useState: initial => {
      const slot = index++;
      if (!(slot in states)) states[slot] = initial;
      return [states[slot], value => { states[slot] = value; }];
    } },
    __globals: {
      fetch: async (path, options) => { requests.push({ path, body: JSON.parse(options.body) }); return response; },
      window: { location: { assign: value => redirects.push(value) } },
    },
  });
  const render = () => { index = 0; return StudioStart({ returnTo }); };
  const nodes = node => !node || typeof node !== 'object' ? [] : [node, ...[node.props?.children].flat(Infinity).flatMap(nodes)];
  const find = predicate => nodes(render()).find(predicate);
  const fill = () => {
    find(node => node.props?.id === 'studio-start-email').props.onChange({ target: { value: 'person@example.com' } });
    find(node => node.props?.id === 'studio-start-password').props.onChange({ target: { value: 'maple-orbit-lantern-42' } });
  };
  return { requests, redirects, find, render, fill,
    submit: async () => { find(node => node.type === 'form').props.onSubmit({ preventDefault() {} }); await new Promise(setImmediate); },
    respond: value => { response = value; },
    text: () => JSON.stringify(render()),
  };
}

test('Studio signup preserves the selected template and stays at generic check-email with an account pathway', async () => {
  const { getTemplateMetadata } = loadTs('src/lib/templates/catalog.ts');
  const template = 'ledger';
  assert.ok(getTemplateMetadata(template));
  const next = `/studio?new=1&template=${template}`;
  const view = harness(next);
  view.fill(); await view.submit();
  assert.equal(view.requests[0].body.next, next);
  assert.equal(view.requests[0].body.returnTo, undefined);
  assert.deepEqual(view.redirects, []);
  assert.match(view.text(), /We sent a confirmation link to /);
  assert.match(view.text(), /person@example.com/);
  const link = view.find(node => node.type === 'a');
  assert.equal(new URL(link.props.href, 'https://example.com').searchParams.get('next'), next);
  assert.equal(view.find(node => node.props?.role === 'status').props['aria-live'], 'polite');
});

test('Studio exposes account access before submitting in both modes and sanitizes the return destination', () => {
  for (const [returnTo, expected] of [
    ['/studio?new=1&template=ledger', '/studio?new=1&template=ledger'],
    ['//evil.example/path', '/account'],
    ['/studio?new=1&template=ledger&untrusted=1', '/studio?new=1&template=ledger'],
  ]) {
    const view = harness(returnTo);
    for (let mode = 0; mode < 2; mode++) {
      const link = view.find(node => node.type === 'a');
      assert.equal(link.props.children, 'More sign-in and recovery options');
      const destination = new URL(link.props.href, 'https://example.com');
      assert.equal(destination.pathname, '/account');
      assert.equal(destination.searchParams.get('next'), expected);
      assert.deepEqual(view.requests, []);
      view.find(node => node.props?.['aria-pressed'] === false).props.onClick();
    }
  }
});

test('Studio signup failure and unexpected success remain retryable without pending or redirect', async () => {
  for (const response of [
    { ok: false, status: 503, json: async () => ({ error: 'Try again later.' }) },
    { ok: true, status: 200, json: async () => ({ success: true }) },
    { ok: true, status: 202, json: async () => null },
    { ok: true, status: 202, json: async () => { throw new Error('Network response failed.'); } },
  ]) {
    const view = harness(); view.respond(response); view.fill(); await view.submit();
    assert.ok(view.find(node => node.props?.role === 'alert'));
    assert.equal(view.find(node => node.props?.type === 'submit').props.disabled, false);
    assert.equal(view.find(node => node.props?.role === 'status'), undefined);
    assert.deepEqual(view.redirects, []);
  }
});

test('Studio sign-in keeps safe redirects and accepted signup ignores server identity hints', async () => {
  const view = harness('//evil.example/path'); view.fill();
  view.respond({ ok: true, status: 202, json: async () => ({ message: 'Existing account person@example.com' }) });
  await view.submit();
  assert.doesNotMatch(view.text(), /Existing account/);
  assert.equal(view.requests[0].body.next, '/account');
  view.find(node => node.props?.['aria-pressed'] === false).props.onClick();
  view.fill();
  view.respond({ ok: true, status: 200, json: async () => ({ success: true }) });
  await view.submit();
  assert.equal(view.requests[1].path, '/api/auth/sign-in');
  assert.deepEqual(view.redirects, ['/account']);
});
