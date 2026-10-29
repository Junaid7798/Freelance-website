const { test } = require('node:test');
const assert = require('node:assert/strict');
const { pickerHarness, elements, text } = require('./template-setup-harness.cjs');

test('shop setup guides creators to the product editor and saves a private draft without example products', async () => {
  for (const id of ['shelf', 'ledger']) {
    const picker = pickerHarness(id);
    picker.details();
    picker.click('Continue to essentials');
    assert.match(text(picker.render()), /choose Product in Content/);
    await picker.click('Save draft & open Studio');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(picker.saves, 1);
    assert.ok(picker.completed);
    assert.equal(picker.profile.blocks.some(block => block.metadata?.product), false);
    assert.equal(JSON.stringify(picker.profile).includes('example.com'), false);
  }
});

test('shop setup explains the disabled capability before attempting a save', () => {
  const picker = pickerHarness('shelf', true, undefined, false);
  picker.details();
  const tree = picker.render();
  assert.match(text(tree), /not available on this server/);
  const next = elements(tree, node => node.type === 'button' && text(node).includes('Continue to essentials'))[0];
  assert.equal(next.props.disabled, true);
  assert.equal(picker.saves, 0);
});
