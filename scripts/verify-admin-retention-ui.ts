/**
 * UVORA Stage 4.1B-4 — Admin Retention Dashboard UI, Helpers & API Client Verification
 * Tests retention dashboard rendering, dialog safety guards, helper validations,
 * API client request/error contracts, pagination, empty/error states, and zero-PII discipline.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import {
  deleteAdminSubmission,
  fetchAdminRetentionCandidates,
  fetchAdminRetentionRuns,
  fetchAdminRetentionSummary,
  patchAdminSubmissionHold,
} from '../src/lib/admin/adminApi';
import {
  MIN_POST_RESOLUTION_RETENTION_DAYS,
  formatAdminTimestamp,
  getCandidateLifecycleNote,
  getEligibilityExplanation,
  getManualDeletionStatus,
  getProtectionSummary,
  isRecordDeletionBlocked,
  validateDeletionConfirmation,
  validateHoldReasonInput,
} from '../src/lib/admin/adminRetentionHelpers';
import { AdminDashboardPage } from '../src/pages/admin/AdminDashboardPage';
import { AdminDeleteDialog, AdminHoldDialog } from '../src/pages/admin/AdminGovernanceDialogs';
import { AdminRetentionPanel } from '../src/pages/admin/AdminRetentionPanel';

let passed = 0;

async function check(label: string, fn: () => void | Promise<void>): Promise<void> {
  await fn();
  passed += 1;
  console.log(`PASS: ${label}`);
}

async function main() {
  // Shim window timer helpers for Node test environment when exercising adminApi.ts
  if (typeof globalThis.window === 'undefined') {
    (globalThis as unknown as { window: { setTimeout: typeof setTimeout; clearTimeout: typeof clearTimeout } }).window = {
      setTimeout,
      clearTimeout,
    };
  }

  await check('Retention helpers accurately classify protection, eligibility, and lifecycle notes', () => {
    assert.equal(isRecordDeletionBlocked({ legalHold: false, protectedByCategory: false }), false);
    assert.equal(isRecordDeletionBlocked({ legalHold: true, protectedByCategory: false }), true);
    assert.equal(isRecordDeletionBlocked({ legalHold: false, protectedByCategory: true }), true);
    assert.equal(isRecordDeletionBlocked({ legalHold: true, protectedByCategory: true }), true);

    assert.match(getProtectionSummary({ legalHold: true, protectedByCategory: true }), /Protected category & legal hold/);
    assert.match(getProtectionSummary({ legalHold: false, protectedByCategory: true }), /stays blocked even if hold is released/);
    assert.equal(getProtectionSummary({ legalHold: true, protectedByCategory: false }), 'Active legal hold');
    assert.equal(getProtectionSummary({ legalHold: false, protectedByCategory: false }), 'Not held or category-protected');

    assert.match(getEligibilityExplanation('policy_not_approved'), /28-day post-resolution minimum/i);
    assert.match(getEligibilityExplanation('protected_category'), /blocked/i);
    assert.match(getEligibilityExplanation('archived_without_resolution'), /never auto-deleted/i);
    assert.match(getEligibilityExplanation('custom_unknown_code'), /custom_unknown_code/);

    assert.equal(formatAdminTimestamp(null), 'Unknown / none');
    assert.equal(
      getCandidateLifecycleNote({
        id: 'uvc_11111111-1111-4111-8111-111111111111',
        type: 'contact',
        category: 'general',
        status: 'archived',
        createdAt: '2026-01-01T00:00:00.000Z',
        resolvedAt: null,
        archivedAt: '2026-01-02T00:00:00.000Z',
        reopenedAt: null,
        retentionAnchorAt: null,
        legalHold: false,
        protectedByCategory: false,
        noteCount: 0,
        eligibility: { eligible: false, reason: 'archived_without_resolution', eligibleAt: null },
      }),
      'Archived without resolution timestamp'
    );
  });

  await check('Hold reason and exact-ID deletion confirmation validators enforce strict rules', () => {
    assert.equal(validateHoldReasonInput('no').ok, false);
    assert.equal(validateHoldReasonInput('     ').ok, false);
    assert.equal(validateHoldReasonInput('a'.repeat(241)).ok, false);
    const validHold = validateHoldReasonInput('  Pending   internal\nreview  ');
    assert.deepEqual(validHold, { ok: true, reason: 'Pending internal review' });

    const id = 'uvc_11111111-1111-4111-8111-111111111111';
    assert.equal(validateDeletionConfirmation({ expectedId: id, enteredId: id, reason: 'erasure_request', blocked: true }).ok, false);
    assert.equal(validateDeletionConfirmation({ expectedId: id, enteredId: id.toUpperCase(), reason: 'erasure_request', blocked: false }).ok, false);
    assert.equal(validateDeletionConfirmation({ expectedId: id, enteredId: id, reason: '', blocked: false }).ok, false);
    assert.equal(validateDeletionConfirmation({ expectedId: id, enteredId: id, reason: 'other', blocked: false }).ok, false);
    assert.deepEqual(
      validateDeletionConfirmation({ expectedId: id, enteredId: id, reason: 'erasure_request', blocked: false }),
      { ok: true, confirmId: id, reason: 'erasure_request' }
    );
    assert.equal(
      validateDeletionConfirmation({
        expectedId: id,
        enteredId: id,
        reason: 'erasure_request',
        blocked: false,
        retentionLocked: true,
        retentionMessage: 'Locked until 28 days post-resolution.',
      }).ok,
      false
    );

    assert.equal(MIN_POST_RESOLUTION_RETENTION_DAYS, 28);
    const nowMs = Date.parse('2026-12-23T00:00:00.000Z');
    const resolved29d = '2026-11-24T00:00:00.000Z';
    const resolved27d = '2026-11-26T00:00:00.000Z';
    assert.equal(
      getManualDeletionStatus(
        { status: 'new', resolvedAt: null, retentionAnchorAt: null, legalHold: false, protectedByCategory: false },
        nowMs
      ).canDelete,
      false
    );
    assert.equal(
      getManualDeletionStatus(
        { status: 'resolved', resolvedAt: resolved27d, retentionAnchorAt: resolved27d, legalHold: false, protectedByCategory: false },
        nowMs
      ).blockedByRetention,
      true
    );
    assert.equal(
      getManualDeletionStatus(
        { status: 'resolved', resolvedAt: resolved29d, retentionAnchorAt: resolved29d, legalHold: false, protectedByCategory: false },
        nowMs
      ).canDelete,
      true
    );
    assert.equal(
      getManualDeletionStatus(
        { status: 'archived', resolvedAt: resolved27d, archivedAt: '2026-12-01T00:00:00.000Z', retentionAnchorAt: resolved27d, legalHold: false, protectedByCategory: false },
        nowMs
      ).canDelete,
      false
    );
    assert.equal(
      getManualDeletionStatus(
        { status: 'archived', resolvedAt: resolved29d, archivedAt: '2026-12-01T00:00:00.000Z', retentionAnchorAt: resolved29d, legalHold: false, protectedByCategory: false },
        nowMs
      ).canDelete,
      true
    );
    assert.equal(
      getManualDeletionStatus(
        { status: 'archived', resolvedAt: null, retentionAnchorAt: null, legalHold: false, protectedByCategory: false },
        nowMs
      ).canDelete,
      false
    );
    assert.equal(
      getManualDeletionStatus(
        { status: 'resolved', resolvedAt: resolved29d, retentionAnchorAt: resolved29d, legalHold: true, protectedByCategory: false },
        nowMs
      ).canDelete,
      false
    );
    assert.equal(
      getManualDeletionStatus(
        { status: 'resolved', resolvedAt: resolved29d, retentionAnchorAt: resolved29d, legalHold: false, protectedByCategory: true },
        nowMs
      ).canDelete,
      false
    );
  });

  await check('Admin API client sends CSRF, no-store, same-origin credentials, and maps errors cleanly', async () => {
    const origFetch = globalThis.fetch;
    const calls: Array<{ url: string; init?: RequestInit }> = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.includes('/retention/summary')) {
        return new Response(
          JSON.stringify({
            ok: true,
            automaticDeletionEnabled: false,
            retentionPolicyApproved: false,
            generatedAt: '2026-12-23T00:00:00.000Z',
            counts: {
              totalSubmissions: 0,
              byStatus: { new: 0, reviewing: 0, resolved: 0, archived: 0 },
              byType: { contact: 0, feedback: 0 },
              protectedByCategory: 0,
              legalHoldActive: 0,
              withRetentionAnchor: 0,
              archivedWithoutResolution: 0,
              missingRetentionAnchor: 0,
              totalNotes: 0,
              deletionEventsCount: 0,
              governanceEventsCount: 0,
              cleanupRunsCount: 0,
            },
            sessionStats: { total: 0, expired: 0, revoked: 0 },
            loginAttemptStats: { total: 0 },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/retention/candidates')) {
        return new Response(
          JSON.stringify({
            ok: true,
            automaticDeletionEnabled: false,
            retentionPolicyApproved: false,
            items: [],
            nextCursor: 'cursor_abc',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/retention/runs')) {
        return new Response(
          JSON.stringify({ ok: false, code: 'STORAGE_UNAVAILABLE', message: 'Database unavailable.' }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.endsWith('/hold')) {
        return new Response(
          JSON.stringify({
            ok: true,
            id: 'uvc_11111111-1111-4111-8111-111111111111',
            legalHold: true,
            holdReason: 'Preservation review',
            holdSetAt: '2026-12-23T00:00:00.000Z',
            protectedByCategory: false,
            updatedAt: '2026-12-23T00:00:00.000Z',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (init?.method === 'DELETE') {
        return new Response(
          JSON.stringify({ ok: false, code: 'RECORD_PROTECTED', message: 'Protected record.' }),
          { status: 409, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('<html>not json</html>', { status: 503, headers: { 'Content-Type': 'text/html' } });
    }) as typeof fetch;

    try {
      const sum = await fetchAdminRetentionSummary();
      assert.equal(sum.ok, true);
      if (sum.ok) assert.equal(sum.data.automaticDeletionEnabled, false);

      const cand = await fetchAdminRetentionCandidates({ type: 'contact', limit: 10, cursor: 'prev_1' });
      assert.equal(cand.ok, true);
      assert.ok(calls[1].url.includes('type=contact'));
      assert.ok(calls[1].url.includes('limit=10'));
      assert.ok(calls[1].url.includes('cursor=prev_1'));

      const runs = await fetchAdminRetentionRuns({ limit: 5 });
      assert.equal(runs.ok, false);
      if (!runs.ok) {
        assert.equal(runs.status, 503);
        assert.equal(runs.code, 'STORAGE_UNAVAILABLE');
      }

      const id = 'uvc_11111111-1111-4111-8111-111111111111';
      const hold = await patchAdminSubmissionHold(id, true, 'Preservation review');
      assert.equal(hold.ok, true);
      const holdHeaders = calls[3].init?.headers as Record<string, string>;
      assert.equal(holdHeaders['X-UVORA-ADMIN-REQUEST'], '1');
      assert.equal(calls[3].init?.method, 'PATCH');
      assert.equal(calls[3].init?.credentials, 'same-origin');
      assert.equal(calls[3].init?.cache, 'no-store');

      const del = await deleteAdminSubmission(id, id, 'operator_manual_delete');
      assert.equal(del.ok, false);
      if (!del.ok) {
        assert.equal(del.status, 409);
        assert.equal(del.code, 'RECORD_PROTECTED');
      }
      const delHeaders = calls[4].init?.headers as Record<string, string>;
      assert.equal(delHeaders['X-UVORA-ADMIN-REQUEST'], '1');
      assert.equal(calls[4].init?.method, 'DELETE');
      assert.deepEqual(JSON.parse(String(calls[4].init?.body)), {
        confirmId: id,
        reason: 'operator_manual_delete',
      });
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  await check('AdminHoldDialog renders release confirmation, no-auto-delete notice, and category protection warning', () => {
    const html = renderToStaticMarkup(
      createElement(AdminHoldDialog, {
        open: true,
        submissionId: 'uvc_11111111-1111-4111-8111-111111111111',
        mode: 'release',
        protectedByCategory: true,
        currentReason: 'Legal enquiry',
        submitting: false,
        error: null,
        onCancel: () => undefined,
        onConfirm: () => undefined,
      })
    );
    assert.match(html, /role="dialog"/);
    assert.match(html, /aria-modal="true"/);
    assert.match(html, /does not automatically delete/i);
    assert.match(html, /protected category/i);
    assert.match(html, /type="checkbox"/);
    assert.match(html, /Confirm release/);
    assert.match(html, /Do not include names, emails, or message excerpts/i);
  });

  await check('AdminDeleteDialog blocks protected/held records and enforces exact-ID + external snapshot notice otherwise', () => {
    const id = 'uvc_22222222-2222-4222-8222-222222222222';
    const blockedHtml = renderToStaticMarkup(
      createElement(AdminDeleteDialog, {
        open: true,
        submissionId: id,
        legalHold: true,
        protectedByCategory: false,
        noteCount: 2,
        submitting: false,
        error: null,
        onCancel: () => undefined,
        onConfirm: () => undefined,
      })
    );
    assert.match(blockedHtml, /Deletion is blocked/i);
    assert.ok(!blockedHtml.includes('Delete permanently'), 'Blocked dialog must never render delete button');

    const unprotectedHtml = renderToStaticMarkup(
      createElement(AdminDeleteDialog, {
        open: true,
        submissionId: id,
        legalHold: false,
        protectedByCategory: false,
        noteCount: 3,
        submitting: false,
        error: null,
        onCancel: () => undefined,
        onConfirm: () => undefined,
      })
    );
    assert.match(unprotectedHtml, /permanent inside the active database/i);
    assert.match(unprotectedHtml, /External copies, manual exports, email inbox copies, or retained infrastructure snapshots/i);
    assert.match(unprotectedHtml, /3 private notes/);
    assert.match(unprotectedHtml, /Type the exact submission ID to confirm/i);
    assert.match(unprotectedHtml, /Deletion reason/);
    assert.match(unprotectedHtml, /Delete permanently/);
    assert.match(unprotectedHtml, /disabled=""/);

    const retentionLockedHtml = renderToStaticMarkup(
      createElement(AdminDeleteDialog, {
        open: true,
        submissionId: id,
        legalHold: false,
        protectedByCategory: false,
        retentionLocked: true,
        retentionEligibleAt: '2027-01-20T00:00:00.000Z',
        retentionMessage: 'Locked until 28 days after being marked solved.',
        noteCount: 1,
        submitting: false,
        error: null,
        onCancel: () => undefined,
        onConfirm: () => undefined,
      })
    );
    assert.match(retentionLockedHtml, /role="alert"/);
    assert.match(retentionLockedHtml, /28 days after being marked solved/);
    assert.ok(!retentionLockedHtml.includes('Delete permanently'), 'Retention-locked dialog must never render delete button');
  });

  await check('AdminDashboardPage and AdminRetentionPanel render cleanly with zero fake stats and zero PII fields in retention view', () => {
    const dashHtml = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(AdminDashboardPage, { onUnauthorized: () => undefined })
      )
    );
    assert.match(dashHtml, /Inbox/);
    assert.match(dashHtml, /Contact/);
    assert.match(dashHtml, /Feedback/);
    assert.match(dashHtml, /Archived/);
    assert.match(dashHtml, /Retention/);

    const panelHtml = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(AdminRetentionPanel, { onUnauthorized: () => undefined })
      )
    );
    assert.match(panelHtml, /Retention &amp; deletion governance/);
    assert.match(panelHtml, /Automatic deletion is/);
    assert.match(panelHtml, /disabled/);
    assert.match(panelHtml, /not approved/);
    assert.match(panelHtml, /28 days after being marked solved/i);
    assert.match(panelHtml, /Retention candidates/);
    assert.match(panelHtml, /No bulk deletion is available/i);
    assert.match(panelHtml, /Cleanup run history/);
    assert.match(panelHtml, /emails, messages, notes, and browser context are intentionally excluded/i);

    const panelSrc = readFileSync(resolve('src/pages/admin/AdminRetentionPanel.tsx'), 'utf8');
    assert.ok(!/cand\.email|cand\.message|cand\.steps|cand\.browserContext|cand\.name|cand\.subject/.test(panelSrc),
      'Retention panel must never access PII candidate fields');
    assert.ok(!/deleteAll|bulkDelete/i.test(panelSrc), 'Retention panel must not expose bulk deletion');
  });

  console.log(`\nAdmin retention UI verification passed: ${passed} checks.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
