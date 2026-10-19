import { SocialPlatform } from '@/lib/types';

export interface SocialPlatformOption {
  id: SocialPlatform;
  label: string;
  group: 'Social' | 'Shop';
}

export const SOCIAL_PLATFORMS: SocialPlatformOption[] = [
  { id: 'instagram', label: 'Instagram', group: 'Social' },
  { id: 'tiktok', label: 'TikTok', group: 'Social' },
  { id: 'snapchat', label: 'Snapchat', group: 'Social' },
  { id: 'youtube', label: 'YouTube', group: 'Social' },
  { id: 'twitter', label: 'X', group: 'Social' },
  { id: 'facebook', label: 'Facebook', group: 'Social' },
  { id: 'threads', label: 'Threads', group: 'Social' },
  { id: 'whatsapp', label: 'WhatsApp', group: 'Social' },
  { id: 'telegram', label: 'Telegram', group: 'Social' },
  { id: 'linkedin', label: 'LinkedIn', group: 'Social' },
  { id: 'pinterest', label: 'Pinterest', group: 'Social' },
  { id: 'discord', label: 'Discord', group: 'Social' },
  { id: 'twitch', label: 'Twitch', group: 'Social' },
  { id: 'reddit', label: 'Reddit', group: 'Social' },
  { id: 'spotify', label: 'Spotify', group: 'Social' },
  { id: 'soundcloud', label: 'SoundCloud', group: 'Social' },
  { id: 'github', label: 'GitHub', group: 'Social' },
  { id: 'amazon', label: 'Amazon', group: 'Shop' },
  { id: 'shopify', label: 'Shopify', group: 'Shop' },
  { id: 'etsy', label: 'Etsy', group: 'Shop' },
  { id: 'paypal', label: 'PayPal', group: 'Shop' },
  { id: 'stripe', label: 'Stripe', group: 'Shop' },
  { id: 'shop', label: 'Shop', group: 'Shop' },
];

export function socialLabel(platform: SocialPlatform): string {
  return SOCIAL_PLATFORMS.find((item) => item.id === platform)?.label || 'Link';
}

function hostIs(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

export function platformFromUrl(url: string): SocialPlatform | null {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
    if (hostIs(host, 'instagram.com')) return 'instagram';
    if (hostIs(host, 'tiktok.com')) return 'tiktok';
    if (hostIs(host, 'snapchat.com')) return 'snapchat';
    if (hostIs(host, 'youtube.com') || host === 'youtu.be') return 'youtube';
    if (hostIs(host, 'x.com') || hostIs(host, 'twitter.com')) return 'twitter';
    if (hostIs(host, 'facebook.com') || host === 'fb.com') return 'facebook';
    if (hostIs(host, 'threads.net')) return 'threads';
    if (host === 'wa.me' || hostIs(host, 'whatsapp.com')) return 'whatsapp';
    if (host === 't.me' || hostIs(host, 'telegram.me') || hostIs(host, 'telegram.org')) return 'telegram';
    if (hostIs(host, 'linkedin.com')) return 'linkedin';
    if (hostIs(host, 'pinterest.com') || host === 'pin.it') return 'pinterest';
    if (hostIs(host, 'discord.com') || host === 'discord.gg') return 'discord';
    if (hostIs(host, 'twitch.tv')) return 'twitch';
    if (hostIs(host, 'reddit.com')) return 'reddit';
    if (hostIs(host, 'spotify.com')) return 'spotify';
    if (hostIs(host, 'soundcloud.com')) return 'soundcloud';
    if (hostIs(host, 'github.com')) return 'github';
    if (host === 'a.co' || host === 'amzn.to' || /(^|\.)amazon\./.test(host)) return 'amazon';
    if (hostIs(host, 'myshopify.com') || hostIs(host, 'shopify.com')) return 'shopify';
    if (hostIs(host, 'etsy.com')) return 'etsy';
    if (hostIs(host, 'paypal.com') || host === 'paypal.me') return 'paypal';
    if (hostIs(host, 'stripe.com')) return 'stripe';
    return null;
  } catch {
    return null;
  }
}
