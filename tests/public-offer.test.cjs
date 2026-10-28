const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { loadTs } = require('./helpers.cjs');

const liveCheckout = loadTs('src/lib/billing/liveCheckout.ts');
const entitlements = loadTs('src/lib/server/entitlements.ts', {
  '../billing/liveCheckout': liveCheckout,
  '../handles': { normalizeHandle: value => value },
  './database': { getDatabase: () => { throw new Error('not used by public limit helpers'); } },
  './http': { HttpError: class HttpError extends Error {} },
});
const { getPublicOffer } = loadTs('src/lib/server/publicOffer.ts', { 'server-only': {}, './entitlements': entitlements });
const flags = ['DODO_ENVIRONMENT', 'LIVE_CHECKOUT_ENABLED', 'DODO_CHECKOUT_ENABLED', 'FLOUGHT_PRO_READY', 'FLOUGHT_ANALYTICS_ENABLED'];

function withFlags(values, callback) {
  const before = Object.fromEntries(flags.map(key => [key, process.env[key]]));
  for (const key of flags) delete process.env[key];
  Object.assign(process.env, values);
  try { callback(); }
  finally {
    for (const key of flags) {
      if (before[key] === undefined) delete process.env[key];
      else process.env[key] = before[key];
    }
  }
}

test('public limits and trial availability follow runtime checkout flags', () => {
  withFlags({ DODO_ENVIRONMENT: 'live_mode', LIVE_CHECKOUT_ENABLED: 'true', DODO_CHECKOUT_ENABLED: 'true', FLOUGHT_PRO_READY: 'true' }, () => {
    assert.equal(JSON.stringify(getPublicOffer()), JSON.stringify({ checkoutOpen: true, analyticsAvailable: false, freeLinkLimit: 5, freeSubscriberLimit: 5 }));
  });
  withFlags({ DODO_ENVIRONMENT: 'live_mode', LIVE_CHECKOUT_ENABLED: 'false', DODO_CHECKOUT_ENABLED: 'true', FLOUGHT_PRO_READY: 'true' }, () => {
    assert.equal(JSON.stringify(getPublicOffer()), JSON.stringify({ checkoutOpen: false, analyticsAvailable: false, freeLinkLimit: 15, freeSubscriberLimit: 25 }));
  });
  withFlags({ DODO_ENVIRONMENT: 'live_mode', LIVE_CHECKOUT_ENABLED: 'false', FLOUGHT_ANALYTICS_ENABLED: 'true' }, () => {
    assert.equal(JSON.stringify(getPublicOffer()), JSON.stringify({ checkoutOpen: false, analyticsAvailable: true, freeLinkLimit: 15, freeSubscriberLimit: 25 }));
  });
});

test('public offer copy no longer promotes custom domains', () => {
  const files = [
    'src/lib/pricing/catalog.ts',
    'src/lib/audiences.ts',
    'src/components/landing/PlansAndQuestions.tsx',
    'src/app/pricing/PricingPlanCards.tsx',
    'src/app/pricing/PricingPlansClient.tsx',
    'src/app/pricing/layout.tsx',
    'src/app/pricing/page.tsx',
    'src/app/terms/page.tsx',
  ];
  for (const file of files) {
    const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert.doesNotMatch(source, /custom[- ]domain|own domain/i, file);
  }
});

test('audience pages reflect Free availability, runtime limits, trial status and analytics readiness', () => {
  const loadAudiences = offer => loadTs('src/lib/audiences.ts', {
    './server/publicOffer': { getPublicOffer: () => offer },
  }).AUDIENCE_PAGES;
  const closed = loadAudiences({ checkoutOpen: false, analyticsAvailable: false, freeLinkLimit: 15, freeSubscriberLimit: 25 });
  for (const page of Object.values(closed)) {
    const freeFaq = page.faq.find(item => item.question === 'What is available on Free?');
    assert.match(freeFaq.answer, /15 links and 25 subscribers/);
    assert.match(freeFaq.answer, /coming soon/i);
    assert.doesNotMatch(page.metaDescription + page.shareDescription, /14-day trial|no card/i);
    assert.doesNotMatch(page.faq.map(item => item.question + item.answer).join(' '), /custom domain|own domain/i);
  }
  assert.match(closed.influencers.faq.find(item => item.question === 'Can I track what people do on my page?').answer, /not available yet/i);

  const open = loadAudiences({ checkoutOpen: true, analyticsAvailable: true, freeLinkLimit: 5, freeSubscriberLimit: 5 });
  for (const page of Object.values(open)) {
    const trialFaq = page.faq.find(item => item.question === 'What happens when the 14-day trial ends?');
    assert.match(trialFaq.answer, /5 links and 5 subscribers/);
    assert.doesNotMatch(trialFaq.answer, /15 links|25 subscribers/);
  }
  assert.match(open.influencers.faq.find(item => item.question === 'Can I track what people do on my page?').answer, /Pro includes traffic analytics/);
});
