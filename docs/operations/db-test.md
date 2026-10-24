# Local database tests (`npm run db:test`)

The Supabase migrations in `supabase/migrations/` are otherwise only checked by regex tests. `npm run db:test`
applies all of them, in filename order, to a throwaway local PostgreSQL and runs scenario assertions against real
database behaviour. Nothing leaves the machine: it never contacts Supabase, Dodo or Vercel and never reads `.env`.

## Run it

```
npm run db:test
```

Needs the PostgreSQL server binaries (`initdb`, `pg_ctl`, `psql`). They are found through `FLOUGHT_PG_BIN`, `PATH`,
scoop's `postgresql` app or `Program Files\PostgreSQL`. If none are found it prints a skip message and exits 0, like
`npm run rls:check`. A run takes about 15 seconds.

The harness creates a cluster in `os.tmpdir()/flought-db-test` (trust auth, 127.0.0.1 only, port 54329), applies
`stubs.sql` and the migrations (each in one transaction), runs `scenarios/*.sql` in order (one psql session each),
then stops the server and deletes the directory in a `finally`. A server left by an earlier run is stopped first.
Overrides: `FLOUGHT_DB_TEST_PORT`, `FLOUGHT_DB_TEST_DIR`, `FLOUGHT_DB_TEST_KEEP=1` (keep the directory).

## Layout

- `scripts/db-test/stubs.sql`: stand-ins for Supabase roles (`anon`, `authenticated`, `service_role`), the `auth` and
  `storage` schemas, `auth.uid()/jwt()/role()`, default privileges for the API roles and `public.rls_auto_enable()`.
- `scripts/db-test/scenarios/*.sql`: assertions written as `DO` blocks that `raise exception` on failure. A scenario
  passes when psql exits 0. Add a file here to add a scenario; keep the number prefix for ordering and clean up after it.
- `scripts/db-test/lib/billing-helpers.sql`: shared helpers (`\ir`-included by the billing scenarios).

A migration that does not apply on a clean database is reported as `MIGRATION DEFECT`, and the run exits 1. For one
known pattern (a `CASE` inside a PL/pgSQL `IF ... THEN` condition) the harness applies a parenthesised copy in memory so
the later migrations and scenarios can still run. The repository files are never modified.

## What it does not prove

- RLS with real JWTs, the Supabase API gateway, PostgREST role switching and `authenticator` behaviour. Use
  `npm run rls:check` against a real project for that. The stubs only mimic `request.jwt.claims`.
- Storage (the `storage.buckets` and `storage.objects` stubs hold only the columns the migrations touch), realtime,
  auth flows, Edge Functions, cron and any Supabase-managed extension or event trigger.
- Server behaviour on Supabase's exact Postgres build (production is Postgres 17; the harness runs whatever is installed,
  18.x at the time of writing) or with production data and concurrency. The scenarios are single-session.
- The application code: Dodo webhooks, route handlers and the TypeScript that calls these RPCs.
