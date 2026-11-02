const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

test('the template library shows every template, including the shop templates, with its name, purpose and Studio destination', () => {
  const { TEMPLATES, templateStudioHref } = loadTs('src/lib/templates/catalog.ts');
  const { TemplateLibrary } = loadTs('src/components/templates/TemplateLibrary.tsx', {
    'next/link': ({ href, children, ...rest }) => React.createElement('a', { href, ...rest }, children),
    'next/image': (props) => React.createElement('img', { src: props.src, alt: props.alt }),
    '@/components/landing/TemplatePreviewHost': { TemplatePreviewHost: () => null },
  });
  const html = renderToStaticMarkup(React.createElement(TemplateLibrary));
  for (const id of ['market', 'shelf', 'ledger']) assert.ok(TEMPLATES.some((template) => template.id === id), id);
  for (const template of TEMPLATES) {
    assert.ok(html.includes(`href="${templateStudioHref(template.id).replace(/&/g, '&amp;')}"`), template.id);
    assert.ok(html.includes(`<h2>${template.name}</h2>`), template.id);
    assert.ok(html.includes(template.purpose.replace(/'/g, '&#x27;')), template.id);
  }
});
