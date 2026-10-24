const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const profile = '11111111-1111-4111-8111-111111111111';
const checkoutId = '22222222-2222-4222-8222-222222222222';
const validUntil = '2027-10-01T00:00:00.000Z';
const env = { FLOUGHT_DATA_BACKEND: 'supabase', NEXT_PUBLIC_SITE_URL: 'https://flought.test', DODO_ENVIRONMENT: 'live_mode', DODO_API_KEY: 'test', DODO_WEBHOOK_SECRET: 'whsec_c2VjcmV0' };
function withEnvironment(run) {
  const prior = { ...process.env };
  Object.assign(process.env, env);
  return Promise.resolve().then(run).finally(() => { for (const key of Object.keys(process.env)) if (!(key in prior)) delete process.env[key]; Object.assign(process.env, prior); });
}
const row = (patch = {}) => ({ profileId: profile, handle: 'ada', checkoutId, subscriptionId: 'sub_1', customerId: 'cus_1', product: 'proAnnual', amountCents: 4800,
  subscriptionStatus: 'active', cancelAtPeriodEnd: false, validUntil, nextBillingAt: validUntil, ...patch });
const providerSubscription = (patch = {}) => ({ subscription_id: 'sub_1', status: 'active', customer: { customer_id: 'cus_1' }, cancel_at_next_billing_date: false, ...patch });

function cancelRoute({ rows = [row()], user = { id: 'acct', email: 'a@example.test', confirmed: true }, provider, reconcile = async () => {} } = {}) {
  const limits = [];
  const reconciles = [];
  const marks = [];
  const store = { billingProfileId: async () => { throw new Error('the payer list decides; profile ownership is not consulted'); },
    call: async (name, args) => { if (name === 'billing_mark_cancel_requested') { marks.push(args); return null; } assert.equal(name, 'billing_account_subscriptions'); return rows; } };
  const mocks = {
    '@/lib/auth/server': { accountClient: async () => ({}), verifiedAccount: async () => user },
    '@/lib/server/limits': { assertRateLimit: async (...args) => { limits.push(args); } },
    '@/lib/server/billing/store': { BillingStore: class { constructor() { return store; } } },
    '@/lib/server/billing/provider': { DodoProvider: class { constructor() { return provider; } } },
    './reconcile': { reconcileCheckout: async (...args) => { reconciles.push(args); return reconcile(...args); } },
  };
  return { ...loadTs('src/app/api/billing/cancel/route.ts', mocks), limits, reconciles, marks };
}
function post(body, headers = {}) {
  return new Request('https://flought.test/api/billing/cancel', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://flought.test', ...headers }, body: JSON.stringify(body) });
}

test('cancel patches the owned subscription once at period end and reports the end date', () => withEnvironment(async () => {
  const calls = [];
  const provider = {
    retrieve: async (kind, id) => { calls.push(['retrieve', kind, id]); return providerSubscription(); },
    cancelAtPeriodEnd: async (id) => { calls.push(['cancel', id]); return providerSubscription({ cancel_at_next_billing_date: true }); },
  };
  const { POST, limits, reconciles, marks } = cancelRoute({ provider });
  const response = await POST(post({ profileId: profile, confirm: true, subscriptionId: 'sub_victim', customerId: 'cus_victim' }));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.subscription, { profileId: profile, handle: 'ada', product: 'proAnnual', amountCents: 4800, status: 'active', cancelAtPeriodEnd: true, validUntil });
  assert.deepEqual(calls, [['retrieve', 'subscriptions', 'sub_1'], ['cancel', 'sub_1']], 'forged ids are ignored; the stored subscription is cancelled');
  assert.equal(JSON.stringify(body).includes('sub_1'), false, 'provider ids never reach the browser');
  assert.equal(limits[0][0], 'billing-cancel:acct');
  assert.deepEqual(marks.map((mark) => ({ ...mark })), [{ p_checkout: checkoutId, p_account_id: 'acct' }], 'the cancel flag is stored before any reminder can be sent');
  assert.equal(reconciles.length, 1, 'new terms are stored straight away');
  assert.equal(reconciles[0][3], checkoutId);
}));

test('cancel needs the explicit confirmation of the second click', () => withEnvironment(async () => {
  const provider = { retrieve: async () => { throw new Error('must not call'); }, cancelAtPeriodEnd: async () => { throw new Error('must not call'); } };
  const { POST } = cancelRoute({ provider });
  assert.equal((await POST(post({ profileId: profile }))).status, 400);
  assert.equal((await POST(post({ profileId: profile, confirm: 'true' }))).status, 400);
}));

test('cancel is idempotent: a subscription already set to end is not patched again', () => withEnvironment(async () => {
  let patched = 0;
  const provider = { retrieve: async () => providerSubscription({ cancel_at_next_billing_date: true }), cancelAtPeriodEnd: async () => { patched += 1; return {}; } };
  const { POST, marks } = cancelRoute({ provider });
  assert.equal((await POST(post({ profileId: profile, confirm: true }))).status, 200);
  assert.equal(patched, 0);
  assert.equal(marks.length, 1, 'a repeat still makes sure the flag is stored');
}));

test('cancel refuses cross-site posts, signed-out users, other pages and mismatched provider customers', () => withEnvironment(async () => {
  const provider = { retrieve: async () => providerSubscription(), cancelAtPeriodEnd: async () => providerSubscription({ cancel_at_next_billing_date: true }) };
  assert.equal((await cancelRoute({ provider }).POST(post({ profileId: profile, confirm: true }, { Origin: 'https://evil.test' }))).status, 403);
  assert.equal((await cancelRoute({ provider, user: null }).POST(post({ profileId: profile, confirm: true }))).status, 401);
  assert.equal((await cancelRoute({ provider, rows: [] }).POST(post({ profileId: profile, confirm: true }))).status, 409);
  const other = '33333333-3333-4333-8333-333333333333';
  assert.equal((await cancelRoute({ provider }).POST(post({ profileId: other, confirm: true }))).status, 409);
  const stranger = { retrieve: async () => providerSubscription({ customer: { customer_id: 'cus_other' } }), cancelAtPeriodEnd: async () => { throw new Error('must not cancel'); } };
  assert.equal((await cancelRoute({ provider: stranger }).POST(post({ profileId: profile, confirm: true }))).status, 409);
}));

test('cancel does not claim success when the provider does not confirm, and survives a deferred reconcile', () => withEnvironment(async () => {
  const unconfirmed = { retrieve: async () => providerSubscription(), cancelAtPeriodEnd: async () => providerSubscription() };
  assert.equal((await cancelRoute({ provider: unconfirmed }).POST(post({ profileId: profile, confirm: true }))).status, 502);
  const down = { retrieve: async () => { const { HttpError } = loadTs('src/lib/server/http.ts'); throw new HttpError(503, 'unavailable'); }, cancelAtPeriodEnd: async () => ({}) };
  assert.equal((await cancelRoute({ provider: down }).POST(post({ profileId: profile, confirm: true }))).status, 503);
  const paused = { retrieve: async () => providerSubscription({ status: 'on_hold' }), cancelAtPeriodEnd: async () => { throw new Error('must not cancel'); } };
  assert.equal((await cancelRoute({ provider: paused }).POST(post({ profileId: profile, confirm: true }))).status, 409);
  const ok = { retrieve: async () => providerSubscription(), cancelAtPeriodEnd: async () => providerSubscription({ cancel_at_next_billing_date: true }) };
  const failing = cancelRoute({ provider: ok, reconcile: async () => { throw new Error('storage down'); } });
  const response = await failing.POST(post({ profileId: profile, confirm: true }));
  assert.equal(response.status, 200, 'the cancellation happened at the provider; the webhook repairs the stored copy');
  assert.equal((await response.json()).subscription.cancelAtPeriodEnd, true);
}));

test('the provider adapter cancels with PATCH cancel_at_next_billing_date and nothing else', async () => {
  const { DodoProvider } = loadTs('src/lib/server/billing/provider.ts');
  const seen = [];
  const transport = async (url, init) => { seen.push({ url, method: init.method, body: JSON.parse(init.body) }); return new Response(JSON.stringify({ subscription_id: 'sub 1' }), { status: 200 }); };
  await new DodoProvider({ apiKey: 'k', origin: 'https://live.dodopayments.com', environment: 'live_mode', webhookSecret: 's' }, transport).cancelAtPeriodEnd('sub 1');
  assert.deepEqual(seen, [{ url: 'https://live.dodopayments.com/subscriptions/sub%201', method: 'PATCH', body: { cancel_at_next_billing_date: true } }]);
});

test('the subscription list route returns only public fields for the signed-in account', () => withEnvironment(async () => {
  const store = { call: async (name, args) => { assert.equal(name, 'billing_account_subscriptions'); assert.equal(args.p_account_id, 'acct'); return [row()]; } };
  const mocks = {
    '@/lib/auth/server': { accountClient: async () => ({}), verifiedAccount: async () => ({ id: 'acct', email: 'a@example.test', confirmed: true }) },
    '@/lib/server/limits': { assertRateLimit: async () => {} },
    '@/lib/server/billing/store': { BillingStore: class { constructor() { return store; } } },
  };
  const { GET } = loadTs('src/app/api/billing/subscriptions/route.ts', mocks);
  const response = await GET(new Request('https://flought.test/api/billing/subscriptions'));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.cancelAvailable, true);
  assert.equal(body.subscriptions.length, 1);
  assert.deepEqual(Object.keys(body.subscriptions[0]).sort(), ['amountCents', 'cancelAtPeriodEnd', 'handle', 'product', 'profileId', 'status', 'validUntil']);
  const signedOut = loadTs('src/app/api/billing/subscriptions/route.ts', { ...mocks, '@/lib/auth/server': { accountClient: async () => ({}), verifiedAccount: async () => null } });
  assert.equal((await signedOut.GET(new Request('https://flought.test/api/billing/subscriptions'))).status, 401);
}));

test('a snapshot carries the cancel-at-period-end flag and next billing date, never extending rights', async () => {
  const { authoritativeSnapshot } = loadTs('src/lib/server/billing/snapshot.ts');
  const checkout = { id: 'internal', product: 'proAnnual', providerProduct: 'prod_year', session: null, subscription: 'sub_1', amount: 4800 };
  const sub = { subscription_id: 'sub_1', product_id: 'prod_year', status: 'active', customer: { customer_id: 'cus_1' }, cancel_at_next_billing_date: true, next_billing_date: '2027-10-01T00:00:00Z' };
  const provider = { retrieve: async () => sub, request: async () => ({ items: [] }) };
  const snapshot = await authoritativeSnapshot(checkout, provider);
  assert.equal(snapshot.cancelAtPeriodEnd, true);
  assert.equal(snapshot.nextBillingDate, '2027-10-01T00:00:00.000Z');
  const plain = await authoritativeSnapshot(checkout, { ...provider, retrieve: async () => ({ ...sub, cancel_at_next_billing_date: false, next_billing_date: undefined }) });
  assert.equal(plain.cancelAtPeriodEnd, false);
  assert.equal(plain.nextBillingDate, null);
});

test('reconcile records the subscription terms only when there is a subscription', async () => {
  const calls = [];
  const snapshot = { payments: [], subscription: 'sub_1', subscriptionStatus: 'active', cancelAtPeriodEnd: true, nextBillingDate: validUntil };
  let current = snapshot;
  const mocks = { '../funnel': { recordFunnel: () => {} }, './snapshot': { authoritativeSnapshot: async () => current } };
  const { reconcileCheckout } = loadTs('src/lib/server/billing/reconcile.ts', mocks);
  const lockRow = { id: checkoutId, product_key: 'proAnnual', provider_product_id: 'prod_year', amount_cents: 4800, environment: 'live_mode', status: 'paid' };
  const store = { call: async (name, args) => { calls.push({ name, args }); return name === 'billing_lock_checkout' ? lockRow : { applied: true }; } };
  await reconcileCheckout(store, {}, 'live_mode', checkoutId, 'token-1');
  const terms = calls.find((call) => call.name === 'billing_record_subscription_terms');
  assert.deepEqual({ ...terms.args }, { p_id: checkoutId, p_token: 'token-1', p_cancel_at_period_end: true, p_next_billing_at: validUntil });
  calls.length = 0;
  current = { ...snapshot, nextBillingDate: null };
  await reconcileCheckout(store, {}, 'live_mode', checkoutId, 'token-3');
  const withoutDate = calls.find((call) => call.name === 'billing_record_subscription_terms');
  assert.equal(withoutDate.args.p_next_billing_at, null, 'a missing provider date is sent as null, not dropped from the call');
  assert.equal(Object.hasOwn(withoutDate.args, 'p_next_billing_at'), true);
  calls.length = 0;
  current = { payments: [], subscription: null, subscriptionStatus: null };
  await reconcileCheckout(store, {}, 'live_mode', checkoutId, 'token-2');
  assert.equal(calls.some((call) => call.name === 'billing_record_subscription_terms'), false);
});

// ---- renewal reminder mail ----------------------------------------------------------------------------------------

function mailFake({ queued = 1, claims = [[]], failFirstSend = false } = {}) {
  const log = [];
  const batches = [...claims];
  const client = { rpc: async (name, args) => {
    log.push({ name, args });
    if (name === 'queue_renewal_reminders') return { data: { queued }, error: null };
    if (name === 'claim_renewal_reminders') return { data: batches.shift() ?? [], error: null };
    if (name === 'complete_mail_notice') return { data: null, error: null };
    throw new Error('Unexpected RPC ' + name);
  } };
  const sent = [];
  const send = async (message) => { sent.push(message); if (failFirstSend && sent.length === 1) throw new Error('Resend could not send the notice.'); return 'resend_' + sent.length; };
  const outbox = loadTs('src/lib/server/mail/supabaseOutbox.ts', { '../../auth/server': { privilegedDataClient: () => { throw new Error('use the injected client'); } }, './send': { sendResend: send } });
  return { log, sent, client, send, outbox };
}
const claimed = (id) => ({ id, recipient: 'ada@example.test', renewsAt: '2026-11-02T10:00:00+00:00', product: 'proAnnual', amountCents: 4800 });

test('renewal reminders: queue, send once with the row id as idempotency key, and record the result', async () => {
  const { log, sent, client, send, outbox } = mailFake({ queued: 1, claims: [[claimed('row-1')], []] });
  const deps = { client, send, siteOrigin: () => 'https://flought.test' };
  assert.deepEqual({ ...(await outbox.deliverRenewalReminders(deps)) }, { queued: 1, sent: 1, failed: 0 });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'ada@example.test');
  assert.equal(sent[0].idempotencyKey, 'row-1');
  assert.match(sent[0].subject, /renews around November 2, 2026/);
  assert.match(sent[0].text, /charged \$48 plus any applicable tax then/);
  assert.match(sent[0].text, /https:\/\/flought\.test\/account/);
  assert.match(sent[0].text, /Cancel subscription/);
  assert.deepEqual(log.map((call) => call.name), ['queue_renewal_reminders', 'claim_renewal_reminders', 'complete_mail_notice']);
  assert.deepEqual({ ...log[0].args }, { p_lead_days: 7 });
  assert.deepEqual({ ...log[2].args }, { p_id: 'row-1', p_provider_id: 'resend_1', p_error: null });
  // A rerun finds nothing left to claim and sends nothing.
  assert.deepEqual({ ...(await outbox.deliverRenewalReminders(deps)) }, { queued: 1, sent: 0, failed: 0 });
  assert.equal(sent.length, 1);
});

test('a failed reminder send is recorded for retry and does not stop the others', async () => {
  const { log, sent, client, send, outbox } = mailFake({ claims: [[claimed('row-1'), claimed('row-2')]], failFirstSend: true });
  const result = await outbox.deliverRenewalReminders({ client, send, siteOrigin: () => 'https://flought.test' });
  assert.deepEqual({ ...result }, { queued: 1, sent: 1, failed: 1 });
  assert.equal(sent.length, 2);
  const completions = log.filter((call) => call.name === 'complete_mail_notice').map((call) => ({ ...call.args }));
  assert.deepEqual(completions, [{ p_id: 'row-1', p_provider_id: null, p_error: 'Resend could not send the notice.' }, { p_id: 'row-2', p_provider_id: 'resend_2', p_error: null }]);
});

test('malformed claimed rows are ignored rather than sent', () => {
  const { parseRenewalReminders } = loadTs('src/lib/server/mail/renewalReminder.ts');
  assert.equal(parseRenewalReminders({}).length, 0);
  assert.equal(parseRenewalReminders([claimed('ok'), { ...claimed('bad-date'), renewsAt: 'soon' }, { id: 'x' }, null]).length, 1);
});

test('the sender keeps the subscriber notice text unless a message supplies its own', async () => {
  const bodies = [];
  const realFetch = global.fetch;
  process.env.RESEND_API_KEY = 'key';
  const { sendResend } = loadTs('src/lib/server/mail/send.ts', { __globals: { fetch: async (_url, init) => { bodies.push({ headers: init.headers, body: JSON.parse(init.body) }); return new Response(JSON.stringify({ id: 'em_1' }), { status: 200 }); } } });
  try {
    await sendResend({ to: 'a@example.test', idempotencyKey: 'lead-1' });
    await sendResend({ to: 'a@example.test', idempotencyKey: 'row-1', subject: 'Renews', text: 'Body' });
  } finally { delete process.env.RESEND_API_KEY; global.fetch = realFetch; }
  assert.equal(bodies[0].body.subject, 'Someone joined your page');
  assert.equal(bodies[1].body.subject, 'Renews');
  assert.equal(bodies[1].body.text, 'Body');
  assert.equal(bodies[1].headers['Idempotency-Key'], 'row-1');
});

// ---- account page panel -----------------------------------------------------------------------------------------------

test('the billing panel reads only well-formed rows and formats the end date', () => {
  const { readSubscriptions, formatEndDate } = loadTs('src/components/account/BillingPanel.tsx', { react: require('react') });
  assert.deepEqual(JSON.parse(JSON.stringify(readSubscriptions(null))), { subscriptions: [], cancelAvailable: false });
  const read = readSubscriptions({ cancelAvailable: true, subscriptions: [{ profileId: 'p', handle: 'ada', product: 'proAnnual', amountCents: 4800, status: 'active', validUntil }, { handle: 'broken' }] });
  assert.equal(read.subscriptions.length, 1);
  assert.equal(read.subscriptions[0].cancelAtPeriodEnd, false);
  assert.equal(read.cancelAvailable, true);
  assert.match(formatEndDate(validUntil), /2027/);
  assert.equal(formatEndDate(null), 'the end of your paid period');
});
