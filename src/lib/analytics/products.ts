import type { CreatorProfile } from '../profileTypes';
import type { TrafficSummary } from './summary';

const LINK_REPORT_LIMIT = 100;
const PER_HUNDRED = 100;

interface ProductMetrics {
  clicks: number | null;
  share: number | null;
  clicksPer100Views: number | null;
}
export interface ProductStat extends ProductMetrics { blockId: string; title: string; sectionId: string }
export interface ProductSectionStat extends ProductMetrics { id: string; name: string }
export interface ProductReport { products: ProductStat[]; sections: ProductSectionStat[]; capped: boolean }

function metrics(clicks: number | null, total: number | null, views: number): ProductMetrics {
  return { clicks, share: clicks !== null && total ? clicks / total * PER_HUNDRED : null,
    clicksPer100Views: clicks !== null && views > 0 ? clicks / views * PER_HUNDRED : null };
}

export function buildProductReport(
  profile: CreatorProfile | null,
  summary: Pick<TrafficSummary, 'links' | 'views'>,
): ProductReport {
  const capped = summary.links.length >= LINK_REPORT_LIMIT;
  if (!profile) return { products: [], sections: [], capped };
  const layout = profile.pageLayout;
  const sections = layout?.enabled && layout.sections.length
    ? layout.sections.map((section, index) => ({ id: section.id, name: section.name || `Section ${index + 1}` }))
    : [{ id: 'published-page', name: 'Published page' }];
  const counts = new Map(summary.links.map((link) => [link.blockId, link.clicks]));
  const products = profile.blocks.filter((block) => (block.type === 'link' || block.type === 'bento_card') && block.metadata?.product)
    .map((block) => ({ blockId: block.id, title: block.title || 'Untitled product',
      sectionId: sections.find((section) => section.id === block.metadata?.section)?.id || sections[0].id,
      clicks: counts.get(block.id) ?? (capped ? null : 0) }));
  const total = products.some((product) => product.clicks === null)
    ? null : products.reduce((sum, product) => sum + (product.clicks ?? 0), 0);
  return { capped, products: products.map((product) => ({ ...product, ...metrics(product.clicks, total, summary.views) }))
    .sort((left, right) => (right.clicks ?? -1) - (left.clicks ?? -1)),
  sections: sections.map((section) => {
    const members = products.filter((product) => product.sectionId === section.id);
    const clicks = members.some((product) => product.clicks === null) ? null : members.reduce((sum, product) => sum + (product.clicks ?? 0), 0);
    return { ...section, ...metrics(clicks, total, summary.views) };
  }) };
}
