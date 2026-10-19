export type SocialPlatform =
  | 'instagram'
  | 'twitter'
  | 'tiktok'
  | 'youtube'
  | 'snapchat'
  | 'facebook'
  | 'threads'
  | 'linkedin'
  | 'pinterest'
  | 'whatsapp'
  | 'telegram'
  | 'discord'
  | 'twitch'
  | 'reddit'
  | 'github'
  | 'spotify'
  | 'soundcloud'
  | 'amazon'
  | 'shopify'
  | 'etsy'
  | 'paypal'
  | 'stripe'
  | 'shop';

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
  handle?: string;
}

