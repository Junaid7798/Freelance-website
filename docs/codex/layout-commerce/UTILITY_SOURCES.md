# Commerce URL Heuristic Sources

Checked 2026-10-27.

These references informed the host and path patterns used by `inspectProductUrl`. The implementation uses them as recognizable URL shapes only.

- [Awin: What does an affiliate link look like?](https://success.awin.com/articles/en_US/Knowledge/What-does-an-affiliate-link-look-like) documents `awin1.com` tracking routes such as `cread.php`, `awclick.php`, and their advertiser/publisher parameters.
- [ShareASale: Parallel Tracking Solution](https://blog.shareasale.com/wp-content/uploads/2019/09/Parallel-Tracking-Solution-Instructions-1.pdf) shows the `shareasale.com/r.cfm` route with `b`, `u`, and `m` parameters.
- [Impact: Create a deep link for an ad](https://help.impact.com/partner/what-would-you-like-to-learn-about/platform-features/tracking/tracking-links/create-and-manage-links/create-a-deep-link-for-an-ad) documents tracking URLs with `/c/{Account ID}/{Ad ID}/{Campaign ID}` paths.
- [Rakuten Advertising: Affiliate ID or Encrypted ID](https://pubhelp.rakutenadvertising.com/hc/en-us/articles/4412187912845-Affiliate-ID-or-Encrypted-ID) shows `click.linksynergy.com/fs-bin/click` URLs with an `id` parameter.
- [ShopMy: Auto-Linking for Publishers](https://guide.shopmy.us/en/articles/17359726-auto-linking-for-publishers) documents `go.shopmy.us/apx/...` and `go.shopmy.us/p-...` links.
- [Amazon Associates: Sign up by locale](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/onboarding/sign-up-as-an-amazon-associate) lists Amazon Associates locales. The explicit Amazon storefront allowlist also includes `amazon.com.be`, `amazon.ie`, and `amazon.co.za`.

## Limits

- Inspection parses the supplied URL locally. It does not fetch, resolve redirects, or contact merchants or affiliate networks.
- A matching pattern is a hint, not proof that a link is commissionable, active, or credited to a particular creator.
- Custom vanity tracking domains and unlisted short-link hosts may not be recognized. Some supported patterns may also be used for links that do not result in commission.
- Direct retailer detection is limited to known URL shapes such as Amazon product paths, Etsy listing paths, and Shopify product paths. It does not establish that a page is a real or available product.
- Creator-provided relationship values remain authoritative. URL inspection does not change a product's relationship.
