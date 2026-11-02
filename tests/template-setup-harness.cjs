const React = require('react');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { studioExpand } = require('./studio-hook-harness.cjs');
const expandPicker = tree => studioExpand(tree, ['ChooseStep', 'DetailsFields', 'EssentialsFields', 'PickerActions', 'PickerIntro']);
const globals = { crypto, structuredClone };
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });

function elements(tree, predicate) {
  if (!tree || typeof tree !== 'object') return [];
  return [...(predicate(tree) ? [tree] : []), ...React.Children.toArray(tree.props?.children).flatMap(child => elements(child, predicate))];
}

function text(tree) {
  if (typeof tree === 'string') return tree;
  return tree && typeof tree === 'object' ? React.Children.toArray(tree.props?.children).map(text).join('') : '';
}

function pickerHarness(templateId, saveResult = true, visualDesignSelection, commerceEnabled = true) {
  const slots = [];
  let index = 0;
  let profile = createBlankProfile('my-page');
  let completed = '';
  let saves = 0;
  let nextSaveResult = saveResult;
  const react = { ...React,
    useState(initial) { const slot = index++; if (!(slot in slots)) slots[slot] = initial; return [slots[slot], value => { slots[slot] = typeof value === 'function' ? value(slots[slot]) : value; }]; },
    useRef(initial) { const slot = index++; if (!(slot in slots)) slots[slot] = { current: initial }; return slots[slot]; },
    useEffect() {}, useMemo: callback => callback(),
  };
  const { TemplatePicker } = loadTs('src/components/studio/TemplatePicker.tsx', { react,
    './HandleField': { HandleField: () => null }, './ImageUpload': { ImageUpload: () => null }, __globals: globals });
  const render = () => { index = 0; return expandPicker(TemplatePicker({ profile, initialTemplate: templateId, visualDesignSelection, savedUsername: '', skipCards: false, saving: false, commerceEnabled,
    onSave: async () => { saves++; return nextSaveResult; }, onApply: next => { profile = next; }, onStarterSaved: handle => { completed = handle; } })); };
  const find = label => { const found = elements(render(), node => node.props?.label === label)[0]; assert.ok(found, `Field ${label}`); return found; };
  const click = label => { const found = elements(render(), node => node.type === 'button' && text(node).includes(label))[0]; assert.ok(found, `Button ${label}`); return found.props.onClick(); };
  const details = () => {
    find('Display name').props.onChange('My own page');
    elements(render(), node => node.props?.onAvailabilityChange)[0].props.onAvailabilityChange({ availability: 'available', validationError: null });
  };
  return { render, find, click, details, setSaveResult(value) { nextSaveResult = value; }, get profile() { return profile; }, get saves() { return saves; }, get completed() { return completed; } };
}

module.exports = { pickerHarness, elements, text };
