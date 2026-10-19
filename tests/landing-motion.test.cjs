const assert = require('node:assert/strict');
const test = require('node:test');
const { loadTs } = require('./helpers.cjs');

function motionHarness({ reduced = false, small = false, timeline = false, observerMissing = false, cssMissing = false, supportsMissing = false } = {}) {
  const observers = [];
  const animations = [];
  let effect;
  function media(matches) {
    const listeners = new Set();
    return {
      matches,
      addEventListener: (name, listener) => { assert.equal(name, 'change'); listeners.add(listener); },
      removeEventListener: (name, listener) => { if (name === 'change') listeners.delete(listener); },
      change(next) { this.matches = next; [...listeners].forEach((listener) => listener()); },
      listeners,
    };
  }
  const preference = media(reduced);
  const desktop = media(!small);
  function animatedElement(transform) {
    return {
      transform,
      animate(frames, options) {
        const animation = { frames, options, cancelled: false, cancel() { this.cancelled = true; } };
        animations.push(animation);
        return animation;
      },
    };
  }
  const posters = [animatedElement('matrix(1, 0, 0, 1, 4, 8)'), animatedElement('none'), {}];
  const scene = { querySelectorAll: (selector) => {
    assert.equal(selector, '.hero-poster,.publish-layer');
    return posters;
  } };
  class Observer {
    constructor(callback, options) {
      this.callback = callback;
      this.options = options;
      this.targets = new Set();
      this.disconnected = false;
      observers.push(this);
    }
    observe(target) { this.targets.add(target); }
    unobserve(target) { this.targets.delete(target); }
    disconnect() { this.targets.clear(); this.disconnected = true; }
    emit(entries) { this.callback(entries.filter((entry) => this.targets.has(entry.target))); }
  }
  const { LandingMotion } = loadTs('src/components/landing/LandingMotion.tsx', {
    react: { useEffect: (callback) => { effect = callback; } },
    __globals: {
      window: { matchMedia: (query) => query.includes('prefers-reduced-motion') ? preference : desktop },
      CSS: cssMissing ? undefined : supportsMissing ? {} : { supports: (name, value) => { assert.equal(name, 'animation-timeline'); assert.equal(value, 'view()'); return timeline; } },
      IntersectionObserver: observerMissing ? undefined : Observer,
      document: { querySelectorAll: (selector) => { assert.equal(selector, '[data-motion-scene]'); return [scene]; } },
      getComputedStyle: (element) => ({ transform: element.transform }),
    },
  });
  assert.equal(LandingMotion(), null);
  const cleanup = effect();
  return { observers, animations, preference, desktop, scene, cleanup };
}

test('landing motion stays static for reduced motion and small viewports', () => {
  for (const options of [{ reduced: true }, { small: true }, { reduced: true, small: true }]) {
    const view = motionHarness(options);
    assert.equal(view.observers.length, 0);
    assert.equal(view.animations.length, 0);
    view.cleanup();
    assert.equal(view.preference.listeners.size, 0);
    assert.equal(view.desktop.listeners.size, 0);
  }
});

test('native CSS view timelines do not also run the JavaScript fallback', () => {
  const view = motionHarness({ timeline: true });
  assert.equal(view.observers.length, 0);
  assert.equal(view.animations.length, 0);
  view.cleanup();
});

test('missing browser animation APIs leave visible content usable without errors', () => {
  const staticView = motionHarness({ observerMissing: true });
  assert.equal(staticView.observers.length, 0);
  assert.equal(staticView.animations.length, 0);
  staticView.cleanup();
  for (const options of [{ cssMissing: true }, { supportsMissing: true }]) {
    const fallbackView = motionHarness(options);
    assert.equal(fallbackView.observers.length, 1);
    fallbackView.observers[0].emit([{ target: fallbackView.scene, isIntersecting: true }]);
    assert.equal(fallbackView.animations.length, 2);
    fallbackView.cleanup();
  }
});

test('fallback motion waits for intersection, keeps transforms, and runs each observed scene once', () => {
  const view = motionHarness();
  const observer = view.observers[0];
  assert.equal(observer.options.threshold, 0.2);
  assert.equal(observer.targets.has(view.scene), true);
  observer.emit([{ target: view.scene, isIntersecting: false }]);
  assert.equal(view.animations.length, 0);
  observer.emit([{ target: view.scene, isIntersecting: true }, { target: view.scene, isIntersecting: true }]);
  assert.equal(view.animations.length, 2);
  assert.equal(view.animations[0].frames[0].transform, 'matrix(1, 0, 0, 1, 4, 8) translateY(24px)');
  assert.equal(view.animations[0].frames[1].transform, 'matrix(1, 0, 0, 1, 4, 8)');
  assert.equal(view.animations[1].frames[0].transform.trim(), 'translateY(24px)');
  assert.equal(view.animations[1].frames[1].transform, 'none');
  assert.equal(view.animations[0].options.duration, 650);
  assert.equal(view.animations[1].options.delay, 70);
  assert.equal(observer.targets.has(view.scene), false);
  observer.emit([{ target: view.scene, isIntersecting: true }]);
  assert.equal(view.animations.length, 2);
  view.cleanup();
  assert.equal(observer.disconnected, true);
  assert.ok(view.animations.every((animation) => animation.cancelled));
});

test('preference and viewport changes cancel running fallback animations and cleanup removes listeners', () => {
  const view = motionHarness();
  view.observers[0].emit([{ target: view.scene, isIntersecting: true }]);
  view.preference.change(true);
  assert.ok(view.animations.every((animation) => animation.cancelled));
  assert.equal(view.observers.length, 1);
  assert.equal(view.observers[0].disconnected, true);
  view.preference.change(false);
  assert.equal(view.observers.length, 2);
  view.observers[1].emit([{ target: view.scene, isIntersecting: true }]);
  assert.equal(view.animations.length, 4);
  view.desktop.change(false);
  assert.ok(view.animations.every((animation) => animation.cancelled));
  assert.equal(view.observers.length, 2);
  assert.equal(view.observers[1].disconnected, true);
  view.cleanup();
  assert.equal(view.preference.listeners.size, 0);
  assert.equal(view.desktop.listeners.size, 0);
});
