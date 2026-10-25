const test = require('node:test');
const assert = require('node:assert/strict');
const { pickerHarness, elements, text } = require('./template-setup-harness.cjs');
const settle = () => new Promise(resolve => setImmediate(resolve));

test('the two setup steps expose identity first and only the selected purpose essentials next', async () => {
  const view = pickerHarness('gather');
  assert.equal(elements(view.render(), node => node.props?.type === 'date').length, 0);
  const next = elements(view.render(), node => node.type === 'button' && text(node).includes('Continue to essentials'))[0];
  assert.equal(next.props.disabled, true);
  view.details();
  view.click('Continue to essentials');
  assert.equal(elements(view.render(), node => node.props?.label === 'Display name').length, 0);
  view.find('Your RSVP or ticket link').props.onChange('https://event.test/rsvp');
  view.find('Event date').props.onChange('2027-05-21');
  view.find('Venue or online meeting name').props.onChange('My own venue');
  view.click('Save draft & open Studio'); await settle();
  assert.equal(view.saves, 1);
  assert.equal(view.completed, 'my-page');
  assert.equal(view.profile.blocks[0].isActive, true);
  assert.equal(view.profile.blocks[0].metadata.date, '2027-05-21');
  assert.equal(view.profile.blocks[0].metadata.venue, 'My own venue');
});

test('Saving an unfinished draft keeps malformed inputs visible until the owner fixes or clears them', async () => {
  const view = pickerHarness('relay');
  view.details(); view.click('Continue to essentials');
  view.find('Your latest episode link').props.onChange('javascript:alert(1)');
  view.click('Save draft & open Studio'); await settle();
  assert.equal(view.saves, 0);
  assert.match(text(view.render()), /Fix or clear/);
  assert.equal(view.find('Your latest episode link').props.value, 'javascript:alert(1)');
  view.find('Your latest episode link').props.onChange('');
  view.click('Save draft & open Studio'); await settle();
  assert.equal(view.saves, 1);
  assert.equal(view.profile.displayName, 'My own page');
  assert.equal(view.profile.blocks[0].isActive, false);
  assert.equal(view.profile.blocks[0].metadata?.embedId, undefined);
  assert.doesNotMatch(JSON.stringify(view.profile), /javascript|example\.com|\/showcase\/|Small Hours/);
});

test('Saving an unfinished draft retains valid partial essentials while unfinished sections remain inactive', async () => {
  const view = pickerHarness('gather');
  view.details(); view.click('Continue to essentials');
  view.find('Your RSVP or ticket link').props.onChange('https://event.test/my-event');
  view.click('Save draft & open Studio'); await settle();
  assert.equal(view.saves, 1);
  assert.equal(view.profile.blocks[0].destinationUrl, 'https://event.test/my-event');
  assert.equal(view.profile.blocks[0].metadata?.date, undefined);
  assert.equal(view.profile.blocks[0].isActive, false);
});

test('invalid essentials show an actionable error and preserve the form for correction', async () => {
  const view = pickerHarness('gather');
  view.details(); view.click('Continue to essentials');
  view.find('Your RSVP or ticket link').props.onChange('https://event.test');
  view.find('Event date').props.onChange('2027-02-30');
  view.click('Save draft & open Studio'); await settle();
  assert.equal(view.saves, 0);
  assert.match(text(view.render()), /valid event date/);
  assert.equal(view.find('Your RSVP or ticket link').props.value, 'https://event.test');
  view.find('Event date').props.onChange('2027-05-21');
  view.click('Save draft & open Studio'); await settle();
  assert.equal(view.saves, 1);
  assert.equal(view.profile.blocks[0].isActive, true);
});

test('Launch supports email updates as the primary action without a project URL', async () => {
  const view = pickerHarness('launch');
  view.details(); view.click('Continue to essentials');
  assert.match(view.find('Your product or project link').props.hint, /email updates/);
  view.click('Save draft & open Studio'); await settle();
  assert.equal(view.saves, 1);
  const visible = view.profile.blocks.filter(block => block.isActive);
  assert.equal(visible.length, 1);
  assert.equal(visible[0].type, 'lead_capture');
});
