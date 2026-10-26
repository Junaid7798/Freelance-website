const React = require('react');
const { loadTs } = require('./helpers.cjs');

function storyHarness() {
  const states = [];
  let slot = 0;
  const StoryStage = () => null;
  const { PublishingStory } = loadTs('src/components/landing/PublishingStory.tsx', {
    react: { ...React,
      useState: (initial) => { const own = slot++; if (!(own in states)) states[own] = initial; return [states[own], (value) => { states[own] = typeof value === 'function' ? value(states[own]) : value; }]; },
      useRef: () => ({ current: null }), useEffect: () => undefined, useCallback: (callback) => callback },
    './StoryStage': { StoryStage },
    './story.css': {},
  });
  return { StoryStage, render: () => { slot = 0; return PublishingStory(); } };
}

module.exports = { storyHarness };
