import type { ThemeConfig } from '../types';

export type ShopProductView = NonNullable<ThemeConfig['productView']>;

export function shopPresentationAttributes(theme: ThemeConfig): Record<string, string> {
  const attrs: Record<string, string> = {};
  if (theme.productView !== undefined) attrs['data-shop-view'] = theme.productView;
  if (theme.catalogImageMode !== undefined) attrs['data-shop-images'] = theme.catalogImageMode;
  if (theme.catalogDensity !== undefined) attrs['data-shop-density'] = theme.catalogDensity;
  return attrs;
}

export function productImagesHidden(theme: ThemeConfig): boolean {
  return theme.catalogImageMode === 'hide' || (theme.catalogImageMode === undefined && theme.productView === 'price-list');
}

export function shopPresentationActive(theme: ThemeConfig): boolean {
  return theme.productView !== undefined || theme.catalogImageMode !== undefined || theme.catalogDensity !== undefined;
}

export function descriptionNeedsExpansion(text: string | undefined): boolean {
  const value = text?.trim();
  if (!value) return false;
  return value.length > 110 || value.includes('\n');
}

/** True when a clamped description is taller than the two lines the shop layout shows. */
export function descriptionOverflows(node: { scrollHeight: number; clientHeight: number }): boolean {
  return node.scrollHeight > node.clientHeight + 1;
}
