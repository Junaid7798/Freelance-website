# Supabase persistence foundation

These migrations are unapplied source. No remote project, database, bucket, policy, or user was changed. Static Node tests check security guards and contracts; they do not execute PostgreSQL, prove RLS isolation, or replace staging integration tests.

Apply the timestamped migrations in order to an empty Supabase staging database. The platform-managed `auth` and `storage` schemas, `anon`, `authenticated`, and `service_role` roles must already exist. The application server alone holds the service key. Account read RPCs use the end user's access token. Profile saves and asset registrations are service-only RPCs: the application verifies the confirmed user and validates the complete nested profile or image bytes before supplying the actor ID. SQL rechecks confirmation and ownership. Clients cannot invoke these mutations directly.

## Records and ownership

- `profiles.id` is a stable database UUID. `payload_id` preserves the existing JSON profile ID, including older IDs that are not UUIDs. Renames change the unique handle while keeping profile, subscriber, asset, entitlement, and publication identities.
- `profiles` contains private drafts. Exactly one of `owner_user_id` and `legacy_owner_hash` is set. An account read requires `auth.uid()` and a confirmed email. Mutation actor IDs come only from the trusted server's independently verified session.
- `published_profiles` contains a publication document and public identifiers. Draft saves retain the prior publication; a rename moves its handle atomically. Anonymous access goes through the projected lookup RPC; clients cannot select raw publication records. Reads derive `planStatus` from trusted entitlements and always clear client verification flags.
- `profile_leads` has a stable profile foreign key and unique normalized email per profile. Capture requires a publication; private drafts cannot receive public leads. Exports derive the current handle from the profile, so renames do not duplicate leads.
- `profile_assets` maps stable UUID `/api/assets/:id` URLs to private `profile-media` objects. Object paths are opaque `assets/:id` strings and contain no account ID or legacy hash. Ownership transfers do not move objects.
- `published_profile_assets` is rebuilt from exact local asset URLs in the published JSON. A private draft image becomes anonymously readable only when a publication references it. Publishing another owner's private asset is rejected.
- `legacy_claim_history` and runtime switches are in the unexposed `private` schema. RLS and grants protect all private tables; clients have no table mutation grants.

## RPC contracts

All listed results are scalar JSONB unless marked otherwise. The service-only adapter must pass profile JSON through the existing full nested application validator before invoking save; SQL intentionally does not duplicate every nested URL/block rule. Asset registrations follow server-side magic-byte, MIME and 5 MB checks. SQL additionally checks identity, handle, size, block arrays, ownership, optimistic revision, and paid privileges. PostgreSQL SQLSTATE `PT400`, `PT401`, `PT403`, `PT404`, and `PT409` map directly to HTTP status codes.

| RPC | Parameters | Result / access |
| --- | --- | --- |
| `get_published_profile` | `p_handle text` | Profile JSON or null; public |
| `account_get_editor_profile` | `p_handle text = null` | Editor result; confirmed account |
| `account_save_editor_profile` | `p_user_id uuid, p_profile jsonb, p_publish boolean, p_revision integer` | Editor result; service only; confirmed actor rechecked |
| `legacy_get_editor_profile` | `p_owner_hash text, p_handle text = null` | Editor result; service only |
| `legacy_save_editor_profile` | `p_owner_hash text, p_profile jsonb, p_publish boolean, p_revision integer` | Editor result; service only |
| `capture_profile_lead` | `p_handle text, p_email text` | void; public |
| `account_read_subscribers` | `p_handle text` | Subscriber JSON array; confirmed owner |
| `legacy_read_subscribers` | `p_owner_hash text, p_handle text` | Subscriber JSON array; service only |
| `account_register_asset` | `p_user_id uuid, p_id uuid, p_mime text, p_byte_size bigint` | Asset metadata; service only; confirmed actor rechecked |
| `legacy_register_asset` | `p_owner_hash text, p_id uuid, p_mime text, p_byte_size bigint` | Asset metadata; service only |
| `get_public_asset` | `p_id uuid` | Published asset metadata or null; public |
| `account_get_asset` | `p_id uuid` | Owned or published asset metadata or null; confirmed account |
| `legacy_get_asset` | `p_owner_hash text, p_id uuid` | Owned or published asset metadata or null; service only |
| `claim_legacy_profiles` | `p_user_id uuid, p_legacy_hash text` | Claim result; service only |
| `preview_legacy_claim` | `p_user_id uuid, p_legacy_hash text` | Claim summary; service only |
| `discard_failed_asset` | `p_id uuid, p_object_path text` | boolean; service only; atomically claim unreferenced cleanup |

Editor result: `{ profile, revision, published, isPublishedVersion, canEdit }`. A missing profile returns revision zero and `canEdit: true`. Reading someone else's handle returns only its publication, revision zero, and `canEdit: false`.

Subscriber result items: `{ id, username, email, capturedAt }`. Asset metadata: `{ id, objectPath, mime, byteSize }`. Claim result: `{ claimed: true, alreadyClaimed, profileCount, assetCount }`.

Claim preview: `{ profiles: [{ handle, displayName }], assetCount, alreadyClaimed }`. It returns an empty profile list after a completed same-account claim. The server displays this summary before the explicit claim POST. Failed-upload cleanup takes the exact ID/path returned by the earlier authorized registration, and atomically deletes metadata under the owner lock only if neither a draft nor a publication references it. It returns true only when that metadata was removed; missing, referenced, or concurrently transferred metadata returns false. The application may delete Storage bytes only after receiving true. A failed RPC or false result must leave bytes intact.

The server derives legacy hashes from its current HttpOnly owner cookie; hashes must never be accepted from an API body. Before a claim, the server independently verifies both that cookie and the confirmed account session. The claim RPC verifies that the target account is confirmed, locks the legacy session and account, and moves all profiles/assets in one transaction. Repeating for the same account succeeds; another account is denied. A duplicate JSON payload identity on the target account aborts the whole claim with 409 and requires explicit resolution.

## Quota rollout and migration preservation

`private.runtime_config.quota_enforcement` defaults to false. Keep it false until the migration, ownership matrix, concurrency checks, and application validation pass in staging. Changing the switch requires a trusted database operator or service connection; no public RPC exposes it.

`private.runtime_config.trials_enabled` also defaults to false, and no public RPC sets it. Leave it false until `DODO_CHECKOUT_ENABLED` and `FLOUGHT_PRO_READY` are true. When it is on, the first publish of a page with no entitlement inserts a 14-day `source = 'trial'` Pro row. Free destination links then floor at 7 and new Free subscribers stop at 5. While it is false, those caps stay at 15 and 25, and no trial row is inserted.

When enabled, every Free profile allows 15 `link`/`bento_card` blocks, one `lead_capture` block, and 25 unique subscribers, including imported profiles and legacy sessions. Inactive and scheduled blocks still count. Existing excess remains readable; saves may retain or reduce the current excess, and cannot increase it. Existing subscriber rows remain exportable; at or above 25, duplicate capture succeeds and every new unique email is rejected. Account saves serialize on an account advisory lock; subscriber inserts lock their stable profile row and check duplicates before the cap.

New legacy-cookie profile creation is forbidden in Supabase. Only a trusted migration can insert legacy profiles and set preservation markers. Existing owned legacy profiles remain editable and can register media; a fresh anonymous session cannot create profiles or reserve storage. Claims preserve markers, private/public documents, leads, revisions, assets and entitlements. Existing profile IDs and owner hashes must be imported exactly; never recreate them from display names.

Accounts receive one new published Free profile. Import tools set `published_profiles.legacy_grandfathered = true` only on publications that already existed before migration. Those publications remain live and do not consume the new allowance. An imported unpublished draft gets the default false marker when first published and consumes the new allowance. The private profile marker alone provides no quota exemption and no save RPC accepts either marker.

Free capability enforcement uses the same runtime switch. `private.public_profile_document` removes executable pixel configuration and custom SEO title/description/image from effective Free publications while retaining basic UTM settings. The owner's stored draft and historical publication remain intact. Free saves cannot change existing tracking/custom SEO values or add new ones; unchanged preserved values permit unrelated edits. Free saves cannot add schedules or change/remove restrictions on a retained scheduled block. Removing the whole block is allowed. Projection keeps existing schedules intact, preventing future content from being exposed accidentally. A separate frozen-schedule policy is a required design gate before changing this behavior; never strip schedule fields to disable a paid feature.

`founder_slots` keeps its name but its 100 rows now count early-customer annual purchases (`proAnnualEarly`, $36.00 per year for the first 100 annual customers). There are no lifetime passes; the retired `founderLifetime` and `lifetime` product keys stay allowed in the `billing_checkouts` check constraint only so existing rows remain valid. `billing_checkouts.provider_session_history` records every provider session a checkout has had so payments on an earlier session of a revived checkout are still matched, and `billing_release_founder_reservations()` also revokes unpaid checkouts of any product after 60 minutes. See `docs/operations/billing.md`.

`profile_entitlements` is server writable, Free by default. Pro requires `tier = 'pro'`, `status = 'active'`, and an absent or future `ends_at`. Trusted billing code owns provider identifiers and expiry updates. Test grants must require an explicit staging configuration in the application; this schema adds no automatic staging or production grant.

## Required integration gate

Use a disposable Supabase staging project to apply every migration and exercise anonymous, unconfirmed, owner A, owner B, legacy A, and service-role requests. Verify direct table writes, raw publication reads, save/registration mutations and legacy/claim RPCs fail for clients; unpublished drafts, leads, hashes, private media and entitlements never cross owners. Verify new legacy creation and media reservations without an existing owned legacy profile fail. Execute stale saves, competing handle claims, parallel Free publications, duplicate/capped subscriber inserts including imported excess, simultaneous claims by different accounts, repeat claims, renames, and asset publication/replacement. Exercise Free/Pro/expired projection, unchanged paid fields, rejected new paid fields, unchanged future schedules and attempted schedule removal. Confirm failed claim/save transactions leave every table unchanged. Confirm private bucket downloads enforce publication references and no public bucket URL serves drafts.

Storage uploads are not transactional with SQL. Register the asset, upload through the server to the returned object path, and compensate failed uploads by first calling `discard_failed_asset`. Delete the Storage object only after its true result claims the unreferenced metadata; false or RPC failure preserves the object. Do not return a usable URL before upload success. An orphan sweeper and production backup/restore rehearsal remain operational work; never delete legacy media or local `.data` during rollout.

Official references: [Supabase function security](https://supabase.com/docs/guides/database/functions), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [private storage access](https://supabase.com/docs/guides/storage/security/access-control).
