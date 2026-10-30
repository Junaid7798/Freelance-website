const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { loadTs } = require('./helpers.cjs');
const { studioElements } = require('./studio-hook-harness.cjs');

test('lightweight homepage shortcuts match the featured template names, purposes and destinations', () => {
  const { FEATURED_TEMPLATES, templateStudioHref } = loadTs('src/lib/templates/catalog.ts');
  const react = { ...React, useState: value => [value, () => {}] };
  const { StyleGallery } = loadTs('src/components/landing/StyleGallery.tsx', {
    react, 'next/navigation': { useSearchParams: () => new URLSearchParams() },
  });
  const tree = StyleGallery();
  const links = studioElements(tree, node => node.type === 'a' && String(node.props.href).startsWith('/studio?new=1&template='));
  assert.equal(links.length, FEATURED_TEMPLATES.length);
  for (const template of FEATURED_TEMPLATES) {
    const link = links.find(node => node.props.href === templateStudioHref(template.id));
    assert.ok(link, template.id);
    const words = React.Children.toArray(link.props.children).map(child => child.props?.children).filter(value => typeof value === 'string');
    assert.deepEqual(words, [template.name, template.purpose]);
  }
});
