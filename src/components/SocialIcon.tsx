import { AmazonLogo } from '@phosphor-icons/react/dist/csr/AmazonLogo';
import { DiscordLogo } from '@phosphor-icons/react/dist/csr/DiscordLogo';
import { FacebookLogo } from '@phosphor-icons/react/dist/csr/FacebookLogo';
import { GithubLogo } from '@phosphor-icons/react/dist/csr/GithubLogo';
import { InstagramLogo } from '@phosphor-icons/react/dist/csr/InstagramLogo';
import { LinkedinLogo } from '@phosphor-icons/react/dist/csr/LinkedinLogo';
import { PaypalLogo } from '@phosphor-icons/react/dist/csr/PaypalLogo';
import { PinterestLogo } from '@phosphor-icons/react/dist/csr/PinterestLogo';
import { RedditLogo } from '@phosphor-icons/react/dist/csr/RedditLogo';
import { ShoppingBag } from '@phosphor-icons/react/dist/csr/ShoppingBag';
import { SnapchatLogo } from '@phosphor-icons/react/dist/csr/SnapchatLogo';
import { SoundcloudLogo } from '@phosphor-icons/react/dist/csr/SoundcloudLogo';
import { SpotifyLogo } from '@phosphor-icons/react/dist/csr/SpotifyLogo';
import { Storefront } from '@phosphor-icons/react/dist/csr/Storefront';
import { StripeLogo } from '@phosphor-icons/react/dist/csr/StripeLogo';
import { TelegramLogo } from '@phosphor-icons/react/dist/csr/TelegramLogo';
import { ThreadsLogo } from '@phosphor-icons/react/dist/csr/ThreadsLogo';
import { TiktokLogo } from '@phosphor-icons/react/dist/csr/TiktokLogo';
import { TwitchLogo } from '@phosphor-icons/react/dist/csr/TwitchLogo';
import { WhatsappLogo } from '@phosphor-icons/react/dist/csr/WhatsappLogo';
import { YoutubeLogo } from '@phosphor-icons/react/dist/csr/YoutubeLogo';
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
