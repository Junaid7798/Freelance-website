const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

test('the homepage gallery shows every template, including the shop templates, with its name, purpose and Studio destination', () => {
  const { TEMPLATES, templateStudioHref } = loadTs('src/lib/templates/catalog.ts');
  const { OriginalTemplateGallery } = loadTs('src/components/landing/OriginalTemplateGallery.tsx', {
    'next/link': ({ href, children, ...rest }) => React.createElement('a', { href, ...rest }, children),
    'next/image': (props) => React.createElement('img', { src: props.src, alt: props.alt }),
    './TemplatePreviewHost': { TemplatePreviewHost: () => null },
  });
  const html = renderToStaticMarkup(React.createElement(OriginalTemplateGallery));
  for (const id of ['market', 'shelf', 'ledger']) assert.ok(TEMPLATES.some((template) => template.id === id), id);
  for (const template of TEMPLATES) {
    assert.ok(html.includes(`href="${templateStudioHref(template.id).replace(/&/g, '&amp;')}"`), template.id);
    assert.ok(html.includes(`<h3>${template.name}</h3>`), template.id);
    assert.ok(html.includes(template.purpose.replace(/'/g, '&#x27;')), template.id);
  }
});
