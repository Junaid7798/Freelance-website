# Backups

The free Supabase plan has no automatic backups, so `scripts/backup-db.mjs` takes a weekly logical dump with `pg_dump` (version 17 or newer; 18.6 is installed).

- **Setup:** set the user environment variable `FLOUGHT_DB_URL` to the production session-pooler connection string (Supabase dashboard, Project Settings, Database). Never put it in a file in the repo or in chat. Optional: `FLOUGHT_BACKUP_DIR` (default `~/flought-backups`) and `FLOUGHT_BACKUP_KEEP` (default 8).
- **Check:** `node scripts/backup-db.mjs --check` reports whether `pg_dump`, the variable and the folder are ready.
- **Run:** `node scripts/backup-db.mjs` writes `flought-<timestamp>.dump` (custom format; schemas `public`, `private`, `auth`; no owners or grants) and removes dumps beyond the newest 8. Errors are printed with the connection string removed.
- **Schedule:** a weekly Windows scheduled task, for example `schtasks /Create /SC WEEKLY /D SUN /ST 03:00 /TN "Flought weekly backup" /TR "cmd /c cd /d <repo path> && node scripts/backup-db.mjs"`.
- **Not covered:** uploaded images in Supabase Storage are not in a database dump.
- **Restore:** `pg_restore --no-owner --dbname <target connection string> <file>` into an empty Supabase project, never over production without the owner. Restore into the `flought-restore-drill` project first to practise.
- **Not verified:** the script has been tested for argument building, retention and error handling, and `--check` runs here, but no dump of the real database has been taken yet because the connection string is not set on this machine.

Upgrade to Supabase Pro ($25 a month) at about 10 paying customers; it adds automatic backups.
