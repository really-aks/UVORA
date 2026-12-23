/**
 * Cloudflare Worker entrypoint for UVORA Retention Cleanup (DRY-RUN ONLY).
 *
 * - No Cron Trigger is configured in workers/retention-cleanup/wrangler.toml.
 * - No Production D1 binding is configured.
 * - Public HTTP requests cannot trigger cleanup executions.
 * - There is no live deletion code path in this stage.
 */

import { runDryRunCleanup } from './cleanupRunner';
import type { CleanupWorkerEnv } from './types';

function jsonResponse(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === 'GET') {
      return jsonResponse(
        {
          ok: true,
          service: 'uvora-retention-cleanup',
          mode: 'dry_run_only',
          liveDeletionImplemented: false,
          cronEnabled: false,
        },
        200
      );
    }
    return jsonResponse(
      {
        ok: false,
        code: 'TRIGGER_DISABLED',
        message: 'Cleanup execution cannot be triggered over HTTP.',
      },
      405
    );
  },

  async scheduled(
    _controller: { scheduledTime?: number; cron?: string },
    env: CleanupWorkerEnv
  ): Promise<void> {
    // Runs strictly in dry-run mode (refuses live mode and approved policy unconditionally).
    await runDryRunCleanup(env, { mode: 'dry_run', policyApproved: false });
  },
};
