# Backup and restore runbook

Operational targets are owner-owned numbers. Fill these before launch sign-off:

| Metric | Owner target | Notes |
| --- | --- | --- |
| RPO (max acceptable data loss) | _TBD_ | Supabase PITR/daily backup window |
| RTO (max time to restore service) | _TBD_ | Includes DNS/proxy rollback |

## Supabase (production)

1. Enable **Point-in-Time Recovery** or daily backups on the Flought Postgres project (Tokyo).
2. Before cutover, capture a logical dump for rehearsal:
   - `supabase db dump --linked -f backups/flought-schema.sql` (schema)
   - `supabase db dump --linked --data-only -f backups/flought-data.sql` (data)
   - Or `pg_dump` with the connection string from the dashboard (never commit output).
3. Export Storage bucket **`profile-media`** (objects under `assets/`) via dashboard or API; keep hashes alongside SQL dumps.
4. Record migration checkpoint JSON (`--state` path) and verification output from `npm run migrate:verify`.

## Local SQLite (development)

1. Stop the dev server (`npm run dev`) so WAL checkpoints are quiet.
2. Copy the entire data directory (default `.data/`) including `flought.sqlite`, `flought.sqlite-wal`, and `flought.sqlite-shm`, plus `assets/`.
3. Never delete or rewrite `.data/` during backup drills; scripts open SQLite **read-only** only.
4. SQLite `entitlements.notify_email` is not migrated; Supabase has no matching column yet (notification email comes from the account after cutover).

## Restore drill checklist

1. Create an isolated Supabase project or restore snapshot into a scratch instance.
2. Apply migrations in one ordered step for the `20261021*` batch (after earlier `20261019*` / `20261020*` history is already present):
   - `20261021000100_ingest_caps.sql`
   - `20261021130000_analytics_breakdown_grouped.sql`
   - `20261021140100_billing_founder_lifecycle.sql`
   - `20261021140200_billing_apply_snapshot.sql`
   - `20261021140300_billing_unresolved_events.sql`
   - `20261021140400_rate_limit_windows.sql`
   - `20261021150000_domains_provider.sql` (hostname provider metadata; run with the batch above)
   - `20261021150100_hostname_requires_published.sql` (public hostname resolves only published profiles)
3. Run `npm run migrate:apply` with `--state` outside `.data/` against a restored SQLite snapshot (read-only source).
4. Restore Storage objects before verifying public asset URLs.
5. Verification:
   - `npm run migrate:verify` — row counts and digests match.
   - Open one **published** profile on the canonical site URL; theme matches pre-migration appearance.
   - Resolve `/api/assets/{id}` for a published image; HTTP 200 and bytes hash matches export manifest.
   - Sign in as owner; draft remains private on `/studio`.
6. Document date, operator, dump IDs, and pass/fail in cutover evidence (separate file).

## Rollback

- Before accepting new writes on Supabase: revert traffic to the previous origin and untouched `.data/` snapshot.
- After new writes: set `FLOUGHT_WRITE_MAINTENANCE=true`, fence writes, export delta, and prefer forward repair over restoring stale SQLite.
