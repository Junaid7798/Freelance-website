const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

function findAll(element, predicate) {
  if (!element || typeof element !== 'object') return [];
  return [...(predicate(element) ? [element] : []), ...React.Children.toArray(element.props?.children).flatMap((child) => findAll(child, predicate))];
}

function storyHarness() {
  const state = [];
  let cursor = 0;
  const Image = () => null;
  const { PublishingStory } = loadTs('src/components/landing/PublishingStory.tsx', {
    react: { ...React, useEffect() {}, useState: initial => {
      const index = cursor++;
      if (!(index in state)) state[index] = initial;
      return [state[index], value => { state[index] = typeof value === 'function' ? value(state[index]) : value; }];
    } },
    'next/image': Image,
  });
  return { Image, render: () => { cursor = 0; return PublishingStory(); } };
}

test('the controlled Studio demonstration selects one real capture and announces its explanation', () => {
  const story = storyHarness();
  for (const [index, capture] of ['choose', 'personalize', 'preview'].entries()) {
    const controls = findAll(story.render(), (item) => item.type === 'button' && item.props['aria-controls']);
    controls[index].props.onClick();
    const tree = story.render();
    const images = findAll(tree, (item) => item.type === story.Image);
    assert.equal(images.length, 1);
    assert.equal(images[0].props.src, `/showcase/premium/studio-${capture}.webp?v=2`);
    assert.equal(images[0].props.width, 1440);
    assert.equal(images[0].props.height, 1000);
    assert.equal(images[0].props.loading, 'lazy');
    assert.match(images[0].props.sizes, /100vw/);
    assert.ok(images[0].props.alt.length > 30);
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
    const next = findAll(story.render(), (item) => item.type === 'button' && item.props['aria-label'] === 'Next walkthrough step');
    assert.equal(next.length, 1);
    next[0].props.onClick();
  }
  const image = findAll(story.render(), (item) => item.type === story.Image)[0];
  assert.equal(image.props.src, '/showcase/premium/studio-choose.webp?v=2');
  assert.equal(findAll(story.render(), (item) => item.type === 'form').length, 0);
});

test('publishing demonstration is controllable and explicitly keeps changes private', () => {
  const story = storyHarness();
  const controls = () => findAll(story.render(), item => item.type === 'button' && item.props['aria-controls']);
  assert.equal(controls().length, 3);
  controls()[2].props.onClick();
  const html = renderToStaticMarkup(story.render());
  assert.match(html, /No page is published in this demo/);
  assert.match(html, /private draft until you publish/);
  assert.equal(controls().filter(item => item.props['aria-pressed']).length, 1);
});
