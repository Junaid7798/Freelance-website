const { test } = require('node:test');
const assert = require('node:assert/strict');
const { pickerHarness } = require('./template-setup-harness.cjs');

test('blank creation starts one empty responsive section only when layout writes are enabled', async () => {
  for (const enabled of [true, false]) {
    const view = pickerHarness(undefined, true, undefined, enabled);
    view.click('Start with a blank page');
    view.details();
    view.click('Continue to essentials');
    view.click('Save draft & open Studio');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(view.saves, 1);
    assert.equal(view.profile.blocks.length, 0);
    if (enabled) {
      assert.equal(view.profile.pageLayout.enabled, true);
      assert.equal(view.profile.pageLayout.sections.length, 1);
      assert.equal(view.profile.pageLayout.sections[0].arrangement, 'list');
    } else {
      assert.equal(view.profile.pageLayout, undefined);
    }
  }
});
