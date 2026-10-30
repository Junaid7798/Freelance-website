import type { ProfileBlock } from '../types';
import type { TemplateId } from './identifiers';

export function simpleShopPreviewBlocks(id: TemplateId): ProfileBlock[] {
  if (id !== 'shelf' && id !== 'ledger') return [];
  return [
    { title: 'Color study No. 04', subtitle: 'An archival print for everyday color.', amount: 3200, image: '/showcase/premium/shelf-color-study.webp' },
    { title: 'Light in motion', subtitle: 'Warm shapes, printed in small editions.', amount: 2400, image: '/showcase/premium/shelf-light-study.webp' },
    { title: 'A quiet corner', subtitle: 'A small edition from the studio.', amount: 1800, image: '' },
  ].map((item, index): ProfileBlock => ({
    id: `template-${id}-product-${index}`, type: 'bento_card', title: item.title, subtitle: item.subtitle,
    destinationUrl: `https://example.com/${id}/product-${index}`, isActive: true, sortOrder: index,
    thumbnailUrl: id === 'shelf' ? item.image || undefined : index === 0 ? '/showcase/premium/ledger-edition.webp' : undefined,
    metadata: { product: { v: 1, relationship: 'own', price: { amount: item.amount, currency: 'USD' }, imageAlt: item.title } },
  }));
}
