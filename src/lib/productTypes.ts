export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'JPY', 'CNY', 'KRW', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'BRL', 'MXN', 'NZD', 'SGD', 'HKD', 'ZAR'] as const;
export type ProductCurrency = typeof CURRENCIES[number];
export type ProductRelationship = 'own' | 'affiliate' | 'sponsored';
export type ProductAvailability = 'in_stock' | 'low' | 'pre_order' | 'sold_out';

export interface Money {
  amount: number;
  currency: ProductCurrency;
}

export interface ProductImage {
  url: string;
  alt: string;
}

export interface ProductInfo {
  v: 1;
  relationship: ProductRelationship;
  price?: Money;
  compareAt?: Money;
  availability?: ProductAvailability;
  merchant?: string;
  cta?: string;
  imageAlt?: string;
  images?: ProductImage[];
  showPrice?: boolean;
}

export interface CommerceSettings {
  disclosureText?: string;
}
