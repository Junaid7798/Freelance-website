import {
  AmazonLogo,
  DiscordLogo,
  FacebookLogo,
  GithubLogo,
  InstagramLogo,
  LinkedinLogo,
  PaypalLogo,
  PinterestLogo,
  RedditLogo,
  ShoppingBag,
  SnapchatLogo,
  SoundcloudLogo,
  SpotifyLogo,
  Storefront,
  StripeLogo,
  TelegramLogo,
  ThreadsLogo,
  TiktokLogo,
  TwitchLogo,
  WhatsappLogo,
  YoutubeLogo,
} from '@phosphor-icons/react';
import { SocialPlatform } from '@/lib/types';
import type { ReactElement } from 'react';

export function SocialIcon({ platform, size = 16 }: { platform: SocialPlatform | string; size?: number }): ReactElement {
  switch (platform) {
    case 'github':
      return <GithubLogo size={size} weight="fill" />;
    case 'twitter':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'youtube':
      return <YoutubeLogo size={size} weight="fill" />;
    case 'instagram':
      return <InstagramLogo size={size} weight="fill" />;
    case 'spotify':
      return <SpotifyLogo size={size} weight="fill" />;
    case 'tiktok':
      return <TiktokLogo size={size} weight="fill" />;
    case 'whatsapp':
      return <WhatsappLogo size={size} weight="fill" />;
    case 'snapchat':
      return <SnapchatLogo size={size} weight="fill" />;
    case 'facebook':
      return <FacebookLogo size={size} weight="fill" />;
    case 'threads':
      return <ThreadsLogo size={size} weight="fill" />;
    case 'linkedin':
      return <LinkedinLogo size={size} weight="fill" />;
    case 'pinterest':
      return <PinterestLogo size={size} weight="fill" />;
    case 'telegram':
      return <TelegramLogo size={size} weight="fill" />;
    case 'discord':
      return <DiscordLogo size={size} weight="fill" />;
    case 'twitch':
      return <TwitchLogo size={size} weight="fill" />;
    case 'reddit':
      return <RedditLogo size={size} weight="fill" />;
    case 'soundcloud':
      return <SoundcloudLogo size={size} weight="fill" />;
    case 'amazon':
      return <AmazonLogo size={size} weight="fill" />;
    case 'paypal':
      return <PaypalLogo size={size} weight="fill" />;
    case 'stripe':
      return <StripeLogo size={size} weight="fill" />;
    case 'shopify':
      return <Storefront size={size} weight="fill" />;
    case 'etsy':
      return <ShoppingBag size={size} weight="fill" />;
    case 'shop':
      return <ShoppingBag size={size} weight="fill" />;
    default:
      return <ShoppingBag size={size} />;
  }
}
