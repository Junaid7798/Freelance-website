import 'server-only';
import { freeLinkFloor, freeSubscriberCap, trialsOpen } from './entitlements';

export interface PublicOffer {
  checkoutOpen: boolean;
  analyticsAvailable: boolean;
  freeLinkLimit: number;
  freeSubscriberLimit: number;
}

export function getPublicOffer(): PublicOffer {
  return {
    checkoutOpen: trialsOpen(),
    analyticsAvailable: process.env.FLOUGHT_ANALYTICS_ENABLED === 'true',
    freeLinkLimit: freeLinkFloor(),
    freeSubscriberLimit: freeSubscriberCap(),
  };
}
