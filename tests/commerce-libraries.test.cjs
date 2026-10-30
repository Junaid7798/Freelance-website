const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

test('money formats minor units and rejects ambiguous or invalid editor amounts', () => {
  const { formatMoney, parseMoneyAmount } = loadTs('src/lib/commerce/price.ts');
  assert.equal(formatMoney({ amount: 123456, currency: 'USD' }), '$1,234.56');
  assert.equal(formatMoney({ amount: 123, currency: 'JPY' }), '¥123');
  assert.equal(formatMoney({ amount: 123, currency: 'KRW' }), '₩123');
  assert.equal(parseMoneyAmount('12.34', 'USD')?.amount, 1234);
  assert.equal(parseMoneyAmount('12.34', 'USD')?.currency, 'USD');
  assert.equal(parseMoneyAmount('12', 'JPY')?.amount, 12);
  assert.equal(parseMoneyAmount('12', 'JPY')?.currency, 'JPY');
  assert.equal(parseMoneyAmount('.50', 'USD')?.amount, 50);
  for (const invalid of ['-1', '1.234', '1e2', 'Infinity', '1,000', '1.']) {
    assert.equal(parseMoneyAmount(invalid, 'USD'), undefined, invalid);
  }
  assert.equal(parseMoneyAmount('1.2', 'JPY'), undefined);
  assert.equal(parseMoneyAmount('1000000.01', 'USD'), undefined);
});

test('product price hides private values and hides Amazon prices unless enabled', () => {
  const { displayProductPrice, displayCompareAtPrice } = loadTs('src/lib/commerce/price.ts');
  const product = { v: 1, relationship: 'affiliate', price: { amount: 1299, currency: 'USD' } };
  assert.equal(displayProductPrice(product), '$12.99');
  assert.equal(displayProductPrice(product, 'https://www.amazon.com/dp/B000000001'), undefined);
  assert.equal(displayProductPrice({ ...product, showPrice: true }, 'https://amzn.to/example'), '$12.99');
  assert.equal(displayProductPrice({ ...product, showPrice: false }), undefined);
  assert.equal(displayProductPrice({ ...product, compareAt: { amount: 2599, currency: 'USD' } }), '$12.99');
  assert.equal(displayCompareAtPrice({ ...product, compareAt: { amount: 2599, currency: 'USD' } }), '$25.99');
  assert.equal(displayProductPrice({ ...product, price: undefined }), undefined);
  assert.equal(displayCompareAtPrice({ ...product, price: undefined, compareAt: { amount: 2599, currency: 'USD' } }), undefined);
  assert.equal(displayCompareAtPrice({ ...product, showPrice: false, compareAt: { amount: 2599, currency: 'USD' } }), undefined);
  assert.equal(displayCompareAtPrice({ ...product, compareAt: { amount: 2599, currency: 'USD' } }, 'https://amazon.com.be/dp/B000000001'), undefined);
});

const block = (relationship, overrides = {}) => ({
  id: relationship,
  type: 'link',
  title: relationship,
  destinationUrl: 'https://shop.test/item',
  isActive: true,
  sortOrder: 0,
  metadata: { product: { v: 1, relationship }, ...overrides },
});

test('disclosures include active visible non-own products and honor custom copy', () => {
  const { pageDisclosure, productRelationshipLabel } = loadTs('src/lib/commerce/disclosure.ts');
  const profile = { blocks: [block('affiliate'), block('sponsored'), block('own')] };
  assert.equal(pageDisclosure(profile, Date.now()), 'Some links are affiliate or sponsored: I may earn a commission or other compensation.');
  assert.equal(pageDisclosure({ blocks: [block('affiliate')] }, Date.now()), 'Some links are affiliate links: I may earn a commission if you buy through them.');
  assert.equal(pageDisclosure({ blocks: [block('sponsored')] }, Date.now()), 'Some items are sponsored or were gifted to me.');
  assert.equal(pageDisclosure({ blocks: [block('affiliate', { layout: 'half' })] }, Date.now()), 'Some links are affiliate links: I may earn a commission if you buy through them.');
  assert.equal(pageDisclosure({ blocks: [{ ...block('affiliate'), type: 'media_embed' }] }, Date.now()), undefined);
  assert.equal(pageDisclosure({ blocks: [{ ...block('affiliate'), scheduleStart: '2099-01-01' }] }, Date.now()), undefined);
  assert.equal(pageDisclosure({ blocks: [block('own'), { ...block('own'), isActive: false }] }, Date.now()), undefined);
  assert.equal(pageDisclosure({ commerce: { disclosureText: '  My disclosure. ' }, blocks: [block('affiliate')] }, Date.now()), 'My disclosure.');
  assert.equal(pageDisclosure({ commerce: { disclosureText: 'x'.repeat(281) }, blocks: [block('affiliate')] }, Date.now()), 'Some links are affiliate links: I may earn a commission if you buy through them.');
  assert.equal(productRelationshipLabel('affiliate'), 'Affiliate link');
  assert.equal(productRelationshipLabel('sponsored'), 'Sponsored');
  assert.equal(productRelationshipLabel('own'), undefined);
  assert.equal(productRelationshipLabel('other'), undefined);
});

test('merchant URL inspection uses host boundaries and recognizes affiliate hints', () => {
  const { isAmazonProductUrl, inspectProductUrl } = loadTs('src/lib/commerce/affiliateHosts.ts');
  assert.equal(isAmazonProductUrl('https://amazon.co.uk/dp/B000000001'), true);
  assert.equal(isAmazonProductUrl('https://amzn.to/abc'), true);
  assert.equal(isAmazonProductUrl('https://amazon.com.evil.test/dp/B000000001'), false);
  const etsy = inspectProductUrl('https://www.etsy.com/listing/123/item?utm_source=share');
  assert.equal(etsy.isProduct, true);
  assert.equal(etsy.affiliate, false);
  assert.equal(etsy.merchant, 'Etsy');
  assert.equal(inspectProductUrl('https://www.amazon.com/dp/B000000001?tag=creator-20').affiliate, true);
  assert.equal(inspectProductUrl('https://amzn.to/abc').affiliate, true);
  assert.equal(isAmazonProductUrl('https://www.amazon.ie/dp/B000000001'), true);
  assert.equal(isAmazonProductUrl('https://www.amazon.co.za/dp/B000000001'), true);
  assert.equal(isAmazonProductUrl('https://www.amazon.com.be/dp/B000000001'), true);
  assert.equal(inspectProductUrl('https://shop.myshopify.com/products/item').merchant, 'Shopify');
  assert.equal(inspectProductUrl('https://random.test/item?tag=ordinary').affiliate, false);
  assert.equal(inspectProductUrl('https://shop.test/item').isProduct, false);
  for (const [url, merchant] of [
    ['https://www.awin1.com/cread.php?awinmid=123&awinaffid=456', 'Awin'],
    ['https://www.shareasale.com/r.cfm?b=123&u=456&m=789', 'ShareASale'],
    ['https://brand.sjv.io/c/123/456/789?subId1=creator', 'Impact'],
    ['https://click.linksynergy.com/fs-bin/click?id=ABCDEFGHIJK&offerid=123', 'Rakuten'],
    ['https://liketk.it/abc-123', 'LTK'],
    ['https://go.shopmy.us/p-12345', 'ShopMy'],
  ]) {
    const inspection = inspectProductUrl(url);
    assert.equal(inspection.affiliate, true, url);
    assert.equal(inspection.merchant, merchant, url);
  }
  for (const url of ['https://awin.com/', 'https://www.awin1.com/', 'https://impact.com/', 'https://shopmy.us/alice']) {
    assert.equal(inspectProductUrl(url).affiliate, false, url);
  }
  assert.equal(inspectProductUrl('not a URL').isProduct, false);
});

test('preserveDestination keeps safe hrefs byte-for-byte and skips native app conversion', () => {
  const { getSmartLinkHref } = loadTs('src/lib/deepLinks.ts', {
    './nativeLinks': { convertToNativeDeepLink: () => { throw new Error('native conversion should be skipped'); } },
    __globals: { navigator: { sendBeacon() { return true; } }, document: { referrer: '', hidden: false } },
  });
  const original = '  https://open.spotify.com/track/abc123?x=hello%20world  ';
  assert.equal(getSmartLinkHref(original, { username: 'alice', preserveDestination: true }), original.trim());
  assert.equal(getSmartLinkHref('javascript:alert(1)', { preserveDestination: true }), '#');
  let tracked = 0;
  const event = { currentTarget: { href: '', target: '_self', hasAttribute: () => false }, button: 0,
    preventDefault() { this.defaultPrevented = true; }, defaultPrevented: false };
  const links = loadTs('src/lib/deepLinks.ts', {
    './nativeLinks': { convertToNativeDeepLink: () => { throw new Error('native conversion should be skipped'); } },
    './analytics/client': { sendTraffic: () => { tracked++; } },
  });
  links.handleSmartLinkClick(event, original, 'track', { username: 'alice', preserveDestination: true });
  assert.equal(event.currentTarget.href, original.trim());
  assert.equal(event.defaultPrevented, false);
  assert.equal(tracked, 1);
});

test('native app hosts and their supported subdomains retain web hrefs on modified clicks', () => {
  const nativeUrls = [
    'https://spotify.com/track/abc123', 'https://open.spotify.com/track/abc123',
    'https://youtube.com/watch?v=abcdef12345', 'https://m.youtube.com/watch?v=abcdef12345',
    'https://instagram.com/alice', 'https://www.instagram.com/alice',
    'https://music.apple.com/us/album/song/123',
    'https://wa.me/1234567890', 'https://api.whatsapp.com/send?phone=1234567890',
    'https://snapchat.com/add/alice', 'https://www.snapchat.com/add/alice',
    'https://t.me/channel/42', 'https://www.telegram.me/channel',
    'https://x.com/alice/status/123456789', 'https://www.twitter.com/alice/status/123456789',
  ];
  let conversions = 0;
  const { handleSmartLinkClick } = loadTs('src/lib/deepLinks.ts', {
    './nativeLinks': { convertToNativeDeepLink: () => { conversions++; return 'app://native'; } },
  });
  for (const [index, url] of nativeUrls.entries()) {
    const event = { currentTarget: { href: '', target: '_self', hasAttribute: () => false }, button: index % 3 === 0 ? 1 : 0,
      ctrlKey: index % 3 === 1, metaKey: index % 3 === 2, preventDefault() { this.defaultPrevented = true; }, defaultPrevented: false };
    handleSmartLinkClick(event, url, undefined, { preserveDestination: true });
    assert.equal(event.currentTarget.href, url, url);
    assert.equal(event.defaultPrevented, false, url);
  }
  assert.equal(conversions, 0);
});

test('ordinary smart links retain UTM and native app navigation behavior', () => {
  let converted = '';
  const window = { location: { href: '' } };
  const { handleSmartLinkClick } = loadTs('src/lib/deepLinks.ts', {
    './nativeLinks': { convertToNativeDeepLink: (url) => { converted = url; return 'spotify://track/abc123'; } },
    __globals: { window, document: { hidden: false }, setTimeout() { return 1; } },
  });
  const event = { currentTarget: { href: '', target: '_self', hasAttribute: () => false }, button: 0,
    preventDefault() { this.defaultPrevented = true; }, defaultPrevented: false };
  handleSmartLinkClick(event, 'https://open.spotify.com/track/abc123', undefined, { username: 'alice' });
  assert.equal(event.currentTarget.href, 'https://open.spotify.com/track/abc123?utm_source=flought&utm_medium=bio&utm_campaign=alice');
  assert.equal(converted, event.currentTarget.href);
  assert.equal(event.defaultPrevented, true);
  assert.equal(window.location.href, 'spotify://track/abc123');
});

test('ProfileLink passes commerce flags through, sets sponsored rel, and omits absent flags', () => {
  const profile = { username: 'alice', seoConfig: { appendUtmParams: true } };
  const options = [];
  const { ProfileLink } = loadTs('src/components/profile/ProfileLink.tsx', { '@/lib/deepLinks': {
    getSmartLinkHref: (_destination, value) => { options.push(value); return 'https://shop.test/item'; },
    handleSmartLinkClick: (_event, _destination, _id, value) => options.push(value),
  } });
  const basic = ProfileLink({ profile, linkId: 'one', destination: 'https://shop.test/item', children: 'Buy' });
  assert.equal(basic.props.rel, 'noopener noreferrer');
  assert.equal('sponsored' in basic.props, false);
  assert.equal('preserveDestination' in basic.props, false);
  const basicHtml = renderToStaticMarkup(React.createElement('a', basic.props, 'Buy'));
  assert.match(basicHtml, /rel="noopener noreferrer"/);
  assert.doesNotMatch(basicHtml, /sponsored|preserveDestination/);
  const link = ProfileLink({ profile, linkId: 'two', destination: 'https://shop.test/item', sponsored: true,
    preserveDestination: true, children: 'Buy' });
  assert.equal(link.props.rel, 'sponsored noopener noreferrer');
  assert.equal('sponsored' in link.props, false);
  assert.equal('preserveDestination' in link.props, false);
  assert.equal(options[1].preserveDestination, true);
  assert.equal(options[0].preserveDestination, undefined);
  link.props.onClick({ preventDefault() { throw new Error('navigation should proceed'); } });
  assert.equal(options[2].preserveDestination, true);
  const preview = ProfileLink({ profile, linkId: 'three', destination: 'https://shop.test/item', preview: true,
    sponsored: true, preserveDestination: true, children: 'Buy' });
  assert.equal(preview.props.href, '#');
  assert.equal(preview.props.rel, 'sponsored noopener noreferrer');
  assert.match(renderToStaticMarkup(React.createElement('a', preview.props, 'Buy')), /aria-disabled="true"/);
  const sponsoredHtml = renderToStaticMarkup(React.createElement('a', link.props, 'Buy'));
  assert.match(sponsoredHtml, /href="https:\/\/shop\.test\/item"/);
  assert.match(sponsoredHtml, /rel="sponsored noopener noreferrer"/);
});
