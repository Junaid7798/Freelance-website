const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: { crypto, structuredClone } });

function builderProfile(base = createBlankProfile('builder-page')) {
  return { ...base, displayName: 'Builder creator', blocks: [{ id: 'one', type: 'link', title: 'Original',
    url: 'https://example.com', sortOrder: 0, isActive: true, metadata: { section: 'first' } }],
  pageLayout: { version: 2, enabled: true, sections: [{ id: 'first', arrangement: 'grid', columns: 2,
    mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'card', width: 'content' }],
  canvas: { version: 1, sections: [{ sectionId: 'first', elements: [{ blockId: 'one',
    desktop: { xPercent: 10, yPx: 35, widthPercent: 80, minHeightPx: 120, rotation: -5, layer: 2 },
    mobile: { xPercent: 0, yPx: 0, widthPercent: 100, minHeightPx: 150, rotation: 0, layer: 1 } }] }] } } };
}

module.exports = { builderProfile };
