/**
 * Pure presentation and validation helpers for the Admin Retention Dashboard,
 * legal-hold dialogs, and individual deletion confirmation workflows.
 */

import {
  ADMIN_DELETION_REASONS,
  type AdminDeletionReason,
  type AdminRetentionCandidate,
} from './adminTypes';

export const MIN_ADMIN_HOLD_REASON_LENGTH = 5;
export const MAX_ADMIN_HOLD_REASON_LENGTH = 240;

export const ADMIN_DELETION_REASON_OPTIONS: ReadonlyArray<{
  value: AdminDeletionReason;
  label: string;
  description: string;
}> = [
  {
    value: 'operator_manual_delete',
    label: 'Manual operator removal',
    description: 'Explicit one-off removal approved by the operator.',
  },
  {
    value: 'spam_or_duplicate',
    label: 'Spam or duplicate submission',
    description: 'Unsolicited spam or duplicate report no longer needed.',
  },
  {
    value: 'erasure_request',
    label: 'Verified erasure request',
    description: 'Individual data-erasure request approved for removal.',
  },
  {
    value: 'test_data_cleanup',
    label: 'Test data cleanup',
    description: 'Non-visitor test submission entered during verification.',
  },
];

export const RETENTION_EXCLUSION_LABELS: Record<string, string> = {
  protected_category: 'Protected category (privacy or copyright) — deletion blocked',
  legal_hold: 'Active legal hold — deletion blocked',
  active_status: 'Still active (new or reviewing)',
  archived_without_resolution: 'Archived without resolution timestamp — never auto-deleted',
  missing_retention_anchor: 'Missing retention anchor timestamp',
  invalid_retention_anchor: 'Invalid or future retention anchor timestamp',
  inconsistent_lifecycle: 'Inconsistent lifecycle timestamps — manual review required',
  policy_not_approved: 'Retention policy not approved yet — automatic deletion disabled',
  within_retention_window: 'Within retention window',
  eligible_for_review: 'Eligible for manual review',
};

export function getEligibilityExplanation(reason: string): string {
  return RETENTION_EXCLUSION_LABELS[reason] || `Ineligible (${reason})`;
}

export function isRecordDeletionBlocked(record: {
  legalHold: boolean;
  protectedByCategory: boolean;
}): boolean {
  return Boolean(record.legalHold || record.protectedByCategory);
}

export function getProtectionSummary(record: {
  legalHold: boolean;
  protectedByCategory: boolean;
}): string {
  if (record.protectedByCategory && record.legalHold) {
    return 'Protected category & legal hold';
  }
  if (record.protectedByCategory) {
    return 'Protected category (stays blocked even if hold is released)';
  }
  if (record.legalHold) {
    return 'Active legal hold';
  }
  return 'Not held or category-protected';
}

export function validateHoldReasonInput(raw: string): { ok: true; reason: string } | { ok: false; error: string } {
  const collapsed = raw.replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (raw.length > MAX_ADMIN_HOLD_REASON_LENGTH) {
    return {
      ok: false,
      error: `Reason must be ${MAX_ADMIN_HOLD_REASON_LENGTH} characters or fewer.`,
    };
  }
  if (collapsed.length < MIN_ADMIN_HOLD_REASON_LENGTH) {
    return {
      ok: false,
      error: `Enter at least ${MIN_ADMIN_HOLD_REASON_LENGTH} characters explaining this hold action (do not include personal data).`,
    };
  }
  return { ok: true, reason: collapsed };
}

export function validateDeletionConfirmation(params: {
  expectedId: string;
  enteredId: string;
  reason: string;
  blocked: boolean;
}): { ok: true; confirmId: string; reason: AdminDeletionReason } | { ok: false; error: string } {
  if (params.blocked) {
    return {
      ok: false,
      error: 'Protected or legally held submissions cannot be deleted.',
    };
  }
  if (params.enteredId !== params.expectedId) {
    return {
      ok: false,
      error: 'Enter the exact submission ID to confirm permanent deletion.',
    };
  }
  if (!(ADMIN_DELETION_REASONS as readonly string[]).includes(params.reason)) {
    return {
      ok: false,
      error: 'Select a valid deletion reason.',
    };
  }
  return {
    ok: true,
    confirmId: params.enteredId,
    reason: params.reason as AdminDeletionReason,
  };
}

export function getCandidateLifecycleNote(candidate: AdminRetentionCandidate): string {
  if (candidate.status === 'archived' && !candidate.resolvedAt && !candidate.retentionAnchorAt) {
    return 'Archived without resolution timestamp';
  }
  if (!candidate.retentionAnchorAt && (candidate.status === 'resolved' || candidate.status === 'archived')) {
    return 'Missing retention anchor timestamp';
  }
  if (candidate.retentionAnchorAt) {
    return 'Retention anchor recorded';
  }
  return 'Awaiting resolution';
}

export function formatAdminTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Unknown / none';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
