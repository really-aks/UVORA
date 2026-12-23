# UVORA Retention Cleanup Worker (Dry-Run Only)

This standalone Worker lives outside `functions/` (Cloudflare Pages Functions) and provides the isolated infrastructure for future retention cleanup reviews.

## Current Status (Stage 4.1B-4 + 4.1B-5)
- **Dry-run only:** There is **no live deletion code path** anywhere in this directory.
- **No Cron Trigger:** `wrangler.toml` defines no `[triggers]` block.
- **No Production D1 binding:** `wrangler.toml` contains no `[[d1_databases]]` binding and no Production database ID.
- **Policy unapproved:** `evaluateRetentionEligibility` is always called with `{ policyApproved: false }`, and passing `policyApproved: true`, `mode: 'live'`, or `DRY_RUN = "false"` is refused unconditionally in code.
- **Allowed writes:** Only `retention_locks` (distributed lease acquire/release) and `cleanup_runs` (dry-run summary audit record). It never modifies or deletes `submissions`, `submission_notes`, `admin_sessions`, or `admin_login_attempts`.

## Local / Isolated Testing
Automated tests execute `runDryRunCleanup` directly against an in-memory `node:sqlite` adapter initialized with `migrations/0001_admin_v1.sql` and `migrations/0002_retention_and_deletion.sql`:

```bash
npx tsx scripts/verify-retention-worker.ts
```

When Wrangler CLI is available in a local environment, you may test against a **disposable local-only SQLite database** (never Production) by applying both migrations locally and passing a local test D1 binding via CLI overrides.

## Future Production Requirements (NOT Executed)
Before this Worker could ever be connected to Production or perform live cleanup, all of the following must occur separately:
1. Operator and legal counsel formally approve specific retention durations per submission category.
2. `migrations/0002_retention_and_deletion.sql` is backed up and applied to Production `uvora-admin`.
3. A dedicated, separately reviewed implementation adds explicit live deletion with staged dry-run comparison, circuit breakers, and operator sign-off.
4. Cloudflare Worker D1 binding and Cron Trigger are explicitly reviewed and configured only after staging validation.
5. Public Privacy Policy and internal operational runbooks are updated to match the approved policy.
