# Billing SQLite reference fixtures

These SQLite modules are test-only models of billing behavior. They are not an application backend and do not prove PostgreSQL migration behavior. The live billing routes require Supabase and use database RPCs.

The fixtures exercise checkout preparation and founder reservation/revival behavior from `20261021140100_billing_founder_lifecycle.sql`, paid-receipt slot recovery from `20261021140200_billing_apply_snapshot.sql`, and the unassigned-founder health predicate from `20261021140300_billing_unresolved_events.sql`. Keep the SQL contract checks alongside these reference tests.
