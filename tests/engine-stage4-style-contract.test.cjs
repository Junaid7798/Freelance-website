const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const engine = path.join(__dirname, '..', 'src', 'components', 'profile', 'engine');
const templates = ['canvas', 'learn', 'index', 'press', 'motion', 'relay', 'corner', 'launch', 'club', 'practice'];

test('shared card resets keep legacy values as the fallback for scoped Stage 4 variables', () => {
  const shared = fs.readFileSync(path.join(engine, 'engine-shared.css'), 'utf8');
  const reset = shared.slice(0, shared.indexOf('}'));
  for (const declaration of [
    'background: var(--engine-card-background, transparent) !important',
    'border: var(--engine-card-border, 0) !important',
    'border-top: var(--engine-card-border-top, var(--engine-card-border, 0)) !important',
    'border-bottom: var(--engine-card-border-bottom, var(--engine-card-border, 1px solid var(--profile-line))) !important',
    'border-radius: var(--engine-card-radius, 0) !important',
    'box-shadow: var(--engine-card-shadow, none) !important',
  ]) assert.ok(reset.includes(declaration), declaration);
  for (const template of ['frame', 'journal', 'sound', 'table', 'persona', 'market', 'gather', 'resume']) {
    assert.doesNotMatch(fs.readFileSync(path.join(engine, `${template}.css`), 'utf8'), /--engine-card-(?:background|border|radius|shadow):/);
  }
});

test('Stage 4 card overrides use only scoped custom properties and normal cascade priority', () => {
  for (const template of templates) {
    const css = fs.readFileSync(path.join(engine, `${template}.css`), 'utf8');
    for (const rule of css.matchAll(/([^{}]+)\{([^{}]+)\}/g)) {
      if (!rule[2].includes('--engine-card-')) continue;
      assert.doesNotMatch(rule[2], /!important/, `${template} card token`);
      assert.ok(rule[1].trim().startsWith(`[data-engine="2"][data-template="${template}"]`), rule[1]);
    }
  }
});
