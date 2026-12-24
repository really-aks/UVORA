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
export const MIN_POST_RESOLUTION_RETENTION_DAYS = 28;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const CANONICAL_UTC_ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

export const ADMIN_DELETION_REASON_OPTIONS: ReadonlyArray<{
  value: AdminDeletionReason;
  label: string;
  description: string;
}> = [
  {
    value: 'operator_manual_delete',
    label: 'Manual operator removal',
    description: 'Explicit one-off removal after the 28-day post-resolution minimum.',
  },
  {
    value: 'spam_or_duplicate',
    label: 'Spam or duplicate submission',
    description: 'Unsolicited spam or duplicate report (28-day minimum still enforced until counsel approves exceptions).',
  },
  {
    value: 'erasure_request',
    label: 'Verified erasure request',
    description: 'Individual data-erasure request (28-day minimum still enforced until counsel approves exceptions).',
  },
  {
    value: 'test_data_cleanup',
    label: 'Test data cleanup',
    description: 'Non-visitor test submission (28-day minimum still enforced until counsel approves exceptions).',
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
  policy_not_approved: 'Automatic deletion disabled — 28-day post-resolution minimum enforced manually',
  within_retention_window: 'Within retention window',
  within_min_retention_window: 'Within 28-day minimum post-resolution retention period',
  eligible_for_review: 'Eligible for manual review',
  min_retention_met: 'Minimum 28-day post-resolution retention period met',
};

function isCanonicalUtcIso(value: string | null | undefined): value is string {
  if (typeof value !== 'string' || !CANONICAL_UTC_ISO_RE.test(value)) return false;
  const parsedMs = Date.parse(value);
  if (!Number.isFinite(parsedMs)) return false;
  return new Date(parsedMs).toISOString() === value;
}

export function getEligibilityExplanation(reason: string): string {
  return RETENTION_EXCLUSION_LABELS[reason] || `Ineligible (${reason})`;
}

export function isRecordDeletionBlocked(record: {
  legalHold: boolean;
  protectedByCategory: boolean;
}): boolean {
  return Boolean(record.legalHold || record.protectedByCategory);
}

export interface ManualDeletionStatus {
  canDelete: boolean;
  blockedByProtection: boolean;
  blockedByRetention: boolean;
  reason: string;
  shortLabel: string;
  explanation: string;
  eligibleAt: string | null;
}

export function getManualDeletionStatus(
  record: {
    status: string;
    resolvedAt: string | null;
    archivedAt?: string | null;
    retentionAnchorAt?: string | null;
    legalHold: boolean;
    protectedByCategory: boolean;
  },
  nowMs = Date.now()
): ManualDeletionStatus {
  if (record.protectedByCategory) {
    return {
      canDelete: false,
      blockedByProtection: true,
      blockedByRetention: false,
      reason: 'protected_category',
      shortLabel: 'Protected — deletion blocked',
      explanation: 'Protected categories (privacy or copyright) cannot be deleted.',
      eligibleAt: null,
    };
  }
  if (record.legalHold) {
    return {
      canDelete: false,
      blockedByProtection: true,
      blockedByRetention: false,
      reason: 'legal_hold',
      shortLabel: 'Held — deletion blocked',
      explanation: 'An active legal hold blocks deletion regardless of age.',
      eligibleAt: null,
    };
  }
  if (record.status === 'new' || record.status === 'reviewing') {
    return {
      canDelete: false,
      blockedByProtection: false,
      blockedByRetention: true,
      reason: 'active_status',
      shortLabel: 'Needs resolution + 28d',
      explanation: `Mark as resolved first. Submissions cannot be deleted until at least ${MIN_POST_RESOLUTION_RETENTION_DAYS} days after resolution.`,
      eligibleAt: null,
    };
  }
  const resolvedAt = record.resolvedAt ?? null;
  const archivedAt = record.archivedAt ?? null;
  const anchorAt = record.retentionAnchorAt ?? null;
  if (record.status === 'archived' && !resolvedAt && !anchorAt) {
    return {
      canDelete: false,
      blockedByProtection: false,
      blockedByRetention: true,
      reason: 'archived_without_resolution',
      shortLabel: 'No resolution anchor',
      explanation: 'Archived without a resolution timestamp. Standard manual deletion requires a valid resolution anchor.',
      eligibleAt: null,
    };
  }
  if (record.status === 'archived' && !isCanonicalUtcIso(archivedAt)) {
    return {
      canDelete: false,
      blockedByProtection: false,
      blockedByRetention: true,
      reason: 'inconsistent_lifecycle',
      shortLabel: 'Lifecycle review needed',
      explanation: 'Inconsistent archive timestamp — manual deletion is blocked pending review.',
      eligibleAt: null,
    };
  }
  if (record.status === 'resolved' && archivedAt !== null) {
    return {
      canDelete: false,
      blockedByProtection: false,
      blockedByRetention: true,
      reason: 'inconsistent_lifecycle',
      shortLabel: 'Lifecycle review needed',
      explanation: 'Inconsistent lifecycle timestamps — manual deletion is blocked pending review.',
      eligibleAt: null,
    };
  }
  if (resolvedAt !== null && !isCanonicalUtcIso(resolvedAt)) {
    return {
      canDelete: false,
      blockedByProtection: false,
      blockedByRetention: true,
      reason: 'inconsistent_lifecycle',
      shortLabel: 'Lifecycle review needed',
      explanation: 'Invalid resolution timestamp — manual deletion is blocked pending review.',
      eligibleAt: null,
    };
  }
  if (anchorAt !== null && resolvedAt !== anchorAt) {
    return {
      canDelete: false,
      blockedByProtection: false,
      blockedByRetention: true,
      reason: 'inconsistent_lifecycle',
      shortLabel: 'Lifecycle review needed',
      explanation: 'Retention anchor does not match the resolution timestamp — manual deletion is blocked pending review.',
      eligibleAt: null,
    };
  }
  if (!anchorAt) {
    return {
      canDelete: false,
      blockedByProtection: false,
      blockedByRetention: true,
      reason: 'missing_retention_anchor',
      shortLabel: 'Missing anchor',
      explanation: 'Missing retention anchor timestamp — not eligible for standard manual deletion.',
      eligibleAt: null,
    };
  }
  if (!isCanonicalUtcIso(anchorAt)) {
    return {
      canDelete: false,
      blockedByProtection: false,
      blockedByRetention: true,
      reason: 'invalid_retention_anchor',
      shortLabel: 'Invalid anchor',
      explanation: 'Invalid or non-canonical retention anchor timestamp.',
      eligibleAt: null,
    };
  }
  const anchorMs = Date.parse(anchorAt);
  if (anchorMs > nowMs) {
    return {
      canDelete: false,
      blockedByProtection: false,
      blockedByRetention: true,
      reason: 'invalid_retention_anchor',
      shortLabel: 'Invalid anchor',
      explanation: 'Retention anchor timestamp is in the future.',
      eligibleAt: null,
    };
  }
  const eligibleAtMs = anchorMs + MIN_POST_RESOLUTION_RETENTION_DAYS * MS_PER_DAY;
  const eligibleAt = new Date(eligibleAtMs).toISOString();
  if (nowMs < eligibleAtMs) {
    return {
      canDelete: false,
      blockedByProtection: false,
      blockedByRetention: true,
      reason: 'within_min_retention_window',
      shortLabel: `Retained until ${formatAdminDate(eligibleAt)}`,
      explanation: `Minimum ${MIN_POST_RESOLUTION_RETENTION_DAYS}-day post-resolution retention is active. Earliest manual deletion: ${formatAdminTimestamp(eligibleAt)}.`,
      eligibleAt,
    };
  }
  return {
    canDelete: true,
    blockedByProtection: false,
    blockedByRetention: false,
    reason: 'min_retention_met',
    shortLabel: `Eligible since ${formatAdminDate(eligibleAt)}`,
    explanation: `Minimum ${MIN_POST_RESOLUTION_RETENTION_DAYS}-day post-resolution period met on ${formatAdminTimestamp(eligibleAt)}. Automatic deletion remains disabled.`,
    eligibleAt,
  };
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
  retentionLocked?: boolean;
  retentionMessage?: string;
}): { ok: true; confirmId: string; reason: AdminDeletionReason } | { ok: false; error: string } {
  if (params.blocked) {
    return {
      ok: false,
      error: 'Protected or legally held submissions cannot be deleted.',
    };
  }
  if (params.retentionLocked) {
    return {
      ok: false,
      error:
        params.retentionMessage ||
        `This submission cannot be deleted before its ${MIN_POST_RESOLUTION_RETENTION_DAYS}-day minimum post-resolution retention period ends.`,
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

export function formatAdminDate(iso: string | null | undefined): string {
  if (!iso) return 'Unknown / none';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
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
