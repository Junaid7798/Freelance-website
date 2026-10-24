# Backups

The free Supabase plan has no automatic backups, so `scripts/backup-db.mjs` takes a weekly logical dump with `pg_dump` (version 17 or newer; 18.6 is installed).

- **Setup:** set the user environment variable `FLOUGHT_DB_URL` to the production session-pooler connection string (Supabase dashboard, Project Settings, Database). Never put it in a file in the repo or in chat. Optional: `FLOUGHT_BACKUP_DIR` (default `~/flought-backups`) and `FLOUGHT_BACKUP_KEEP` (default 8).
- **Check:** `node scripts/backup-db.mjs --check` reports whether `pg_dump`, the variable and the folder are ready.
- **Run:** `node scripts/backup-db.mjs` writes `flought-<timestamp>.dump` (custom format; schemas `public`, `private`, `auth`; no owners or grants) and removes dumps beyond the newest 8. Errors are printed with the connection string removed.
- **Schedule:** a weekly Windows scheduled task, for example `schtasks /Create /SC WEEKLY /D SUN /ST 03:00 /TN "Flought weekly backup" /TR "cmd /c cd /d <repo path> && node scripts/backup-db.mjs"`.
- **Not covered by the dump:** uploaded images in Supabase Storage. `scripts/backup-storage.mjs` copies them (next section).
- **Restore:** `pg_restore --no-owner --dbname <target connection string> <file>` into an empty Supabase project, never over production without the owner. Restore into the `flought-restore-drill` project first to practise.
- **Not verified:** the script has been tested for argument building, retention and error handling, and `--check` runs here, but no dump of the real database has been taken yet because the connection string is not set on this machine.

## Storage backup (uploaded images)

`scripts/backup-storage.mjs` copies the `profile-media` bucket (objects are `assets/<uuid>`) to a local folder through the Storage REST API. It is incremental: `manifest.json` records name, size, `updated_at` and etag, so a rerun downloads only new or changed files, or files whose local copy is missing.

- **Setup:** set the user environment variables `NEXT_PUBLIC_SUPABASE_URL` (project URL) and `SUPABASE_SECRET_KEY` (the service key). Never put the key in a file in the repo or in chat; it is never printed and is removed from error text. Optional: `FLOUGHT_BACKUP_DIR` (default `~/flought-backups/storage`; files are mirrored as `<folder>/profile-media/assets/<uuid>`).
- **Check:** `node scripts/backup-storage.mjs --check` verifies the variables, that the folder is writable and that Storage answers to the key. It downloads nothing.
- **Run:** `node scripts/backup-storage.mjs`. Transient errors (network, 429, 5xx) are retried; any failed file makes the exit code non-zero, and the next run retries it. Object names that would resolve outside the folder are skipped and reported.
- **Never deletes:** a file removed from the bucket stays in the backup. Clear old copies by hand if you want them gone.
- **Schedule (Windows), same day as the database backup:**
  `schtasks /Create /SC WEEKLY /D SUN /ST 03:30 /TN "Flought weekly storage backup" /TR "cmd /c cd /d <repo path> && node scripts/backup-storage.mjs"`
  The task runs as the signed-in user, so the user environment variables are available. Check the result with `schtasks /Query /TN "Flought weekly storage backup" /V /FO LIST` (Last Result 0 means success).
- **Restore:** upload the files back to the `profile-media` bucket at the same object paths (Supabase dashboard, or the Storage API with the service key). The `profile_assets` rows in the database dump say which paths exist.
- **Not verified:** tested only against an injected fake Storage API; it has not been run against the real project.

Upgrade to Supabase Pro ($25 a month) at about 10 paying customers; it adds automatic backups.
