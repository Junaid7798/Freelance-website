const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { storyHarness } = require('./landing-story-harness.cjs');

function findAll(element, predicate) {
  if (!element || typeof element !== 'object') return [];
  return [...(predicate(element) ? [element] : []), ...React.Children.toArray(element.props?.children).flatMap((child) => findAll(child, predicate))];
}

test('the controlled demonstration shows one scene per step and announces its explanation', () => {
  const story = storyHarness();
  for (const index of [0, 1, 2]) {
    const controls = findAll(story.render(), (item) => item.type === 'button' && item.props['aria-controls']);
    controls[index].props.onClick();
    const tree = story.render();
    const stages = findAll(tree, (item) => item.type === story.StoryStage);
    assert.equal(stages.length, 1);
    assert.equal(stages[0].props.step, index);
    const selected = findAll(tree, (item) => item.props['aria-pressed'] === true);
    assert.equal(selected.length, 1);
    assert.equal(selected[0].props['aria-controls'], 'publishing-demo');
    const captions = findAll(tree, (item) => item.type === 'figcaption');
    assert.equal(captions[0].props['aria-live'], 'polite');
    assert.equal(captions[0].props['aria-atomic'], 'true');
  }
});

test('Next step cycles back to Choose without publishing or moving focus', () => {
  const story = storyHarness();
  for (let index = 0; index < 3; index++) {
    const next = findAll(story.render(), (item) => item.type === 'button' && !item.props['aria-controls']);
    assert.equal(next.length, 1);
    next[0].props.onClick();
  }
  assert.equal(findAll(story.render(), (item) => item.type === story.StoryStage)[0].props.step, 0);
  assert.equal(findAll(story.render(), (item) => item.type === 'form').length, 0);
});

test('the story stage uses only real renderer captures that exist, and hides inactive scenes from assistive technology', () => {
  const fs = require('node:fs');
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const { loadTs } = require('./helpers.cjs');
  const { StoryStage } = loadTs('src/components/landing/StoryStage.tsx', {});
  for (const step of [0, 1, 2]) {
    const html = renderToStaticMarkup(React.createElement(StoryStage, { step }));
    for (const [, name] of html.matchAll(/src="\/hero\/([^"]+)\.webp"/g)) assert.ok(fs.existsSync(`public/hero/${name}.webp`), name);
    assert.equal((html.match(/aria-hidden="true"/g) || []).length >= 2, true);
    assert.match(html, new RegExp(`data-scene="${step}"`));
  }
});
