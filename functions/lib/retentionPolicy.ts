/**
 * Pure retention-eligibility and governance policy helpers for UVORA D1 lifecycle management.
 * Pure Web Standards (no Node-only modules, zero external dependencies).
 *
 * IMPORTANT:
 * - No retention durations are approved or activated in this module.
 * - Automatic deletion remains disabled.
 * - Contact and Feedback submissions cannot be manually deleted before 28 days after resolution.
 * - No unapproved exceptions (e.g. erasure_request, spam_or_duplicate, test_data_cleanup) bypass this floor.
 * - `updated_at` is intentionally never accepted or inspected as a retention clock.
 */

import type { SubmissionStatus, SubmissionType } from './adminTypes';

export const PROTECTED_CATEGORIES = ['privacy_request', 'copyright_content'] as const;
export type ProtectedCategory = (typeof PROTECTED_CATEGORIES)[number];

export const DELETION_REASONS = [
  'operator_manual_delete',
  'spam_or_duplicate',
  'erasure_request',
  'test_data_cleanup',
] as const;
export type DeletionReason = (typeof DELETION_REASONS)[number];

export const MIN_HOLD_REASON_LENGTH = 5;
export const MAX_HOLD_REASON_LENGTH = 240;
export const MIN_POST_RESOLUTION_RETENTION_DAYS = 28;

const CANONICAL_UTC_ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function isProtectedCategory(category: string): category is ProtectedCategory {
  return (PROTECTED_CATEGORIES as readonly string[]).includes(category);
}

export function isDeletionReason(value: unknown): value is DeletionReason {
  return typeof value === 'string' && (DELETION_REASONS as readonly string[]).includes(value);
}

/**
 * Validates that a timestamp string is a real, canonical UTC ISO-8601 instant
 * (YYYY-MM-DDTHH:mm:ss.sssZ), rejecting offsets, missing milliseconds, or rollover dates.
 */
export function isCanonicalUtcIso(value: string | null | undefined): value is string {
  if (typeof value !== 'string' || !CANONICAL_UTC_ISO_RE.test(value)) return false;
  const parsedMs = Date.parse(value);
  if (!Number.isFinite(parsedMs)) return false;
  return new Date(parsedMs).toISOString() === value;
}

/**
 * Sanitizes operator-supplied governance reason text (control chars stripped, collapsed whitespace).
 * Callers must also remind operators not to include visitor PII in hold reasons.
 */
export function sanitizeGovernanceReason(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_HOLD_REASON_LENGTH);
}

export interface RetentionPolicyConfig {
  /** Must be explicitly true before any record can evaluate as eligible for deletion. */
  policyApproved: boolean;
  /** Optional approved retention window in positive days (ignored unless policyApproved === true). */
  retentionDays?: number;
}

export interface RetentionLifecycleInput {
  type: SubmissionType;
  category: string;
  status: SubmissionStatus;
  resolvedAt: string | null;
  archivedAt: string | null;
  reopenedAt: string | null;
  retentionAnchorAt: string | null;
  legalHold: boolean;
}

export type RetentionExclusionReason =
  | 'protected_category'
  | 'legal_hold'
  | 'active_status'
  | 'archived_without_resolution'
  | 'missing_retention_anchor'
  | 'invalid_retention_anchor'
  | 'inconsistent_lifecycle'
  | 'policy_not_approved'
  | 'within_retention_window';

export interface RetentionEligibilityResult {
  eligible: boolean;
  reason: RetentionExclusionReason | 'eligible_for_review';
  eligibleAt: string | null;
}

/**
 * Evaluates whether a submission is eligible for retention deletion.
 * Intentionally accepts no `updatedAt` field so edits or notes can never shift retention timing.
 * Never returns `eligible: true` unless an approved policy with a positive `retentionDays` is supplied.
 */
export function evaluateRetentionEligibility(
  record: RetentionLifecycleInput,
  policy: RetentionPolicyConfig = { policyApproved: false },
  nowMs = Date.now()
): RetentionEligibilityResult {
  // 1. Mandatory category protection (applies even if legalHold is accidentally false).
  if (isProtectedCategory(record.category)) {
    return { eligible: false, reason: 'protected_category', eligibleAt: null };
  }

  // 2. Explicit legal hold blocks all automated retention eligibility.
  if (record.legalHold) {
    return { eligible: false, reason: 'legal_hold', eligibleAt: null };
  }

  // 3. Unresolved submissions are never retention-eligible.
  if (record.status === 'new' || record.status === 'reviewing') {
    return { eligible: false, reason: 'active_status', eligibleAt: null };
  }

  // 4. Archived without ever being resolved must never be deleted solely based on archive status.
  if (record.status === 'archived' && !record.resolvedAt && !record.retentionAnchorAt) {
    return { eligible: false, reason: 'archived_without_resolution', eligibleAt: null };
  }

  // 5. Reject inconsistent lifecycle states rather than guessing.
  if (record.status === 'archived' && (!record.archivedAt || !isCanonicalUtcIso(record.archivedAt))) {
    return { eligible: false, reason: 'inconsistent_lifecycle', eligibleAt: null };
  }
  if (record.status === 'resolved' && record.archivedAt !== null) {
    return { eligible: false, reason: 'inconsistent_lifecycle', eligibleAt: null };
  }
  if (record.resolvedAt !== null && !isCanonicalUtcIso(record.resolvedAt)) {
    return { eligible: false, reason: 'inconsistent_lifecycle', eligibleAt: null };
  }
  if (record.retentionAnchorAt !== null && record.resolvedAt !== record.retentionAnchorAt) {
    return { eligible: false, reason: 'inconsistent_lifecycle', eligibleAt: null };
  }

  // 6. Require a present, canonical, non-future UTC retention anchor.
  if (!record.retentionAnchorAt) {
    return { eligible: false, reason: 'missing_retention_anchor', eligibleAt: null };
  }
  if (!isCanonicalUtcIso(record.retentionAnchorAt)) {
    return { eligible: false, reason: 'invalid_retention_anchor', eligibleAt: null };
  }
  const anchorMs = Date.parse(record.retentionAnchorAt);
  if (anchorMs > nowMs) {
    return { eligible: false, reason: 'invalid_retention_anchor', eligibleAt: null };
  }

  // 7. No retention period is approved/activated by default.
  if (
    policy.policyApproved !== true ||
    typeof policy.retentionDays !== 'number' ||
    !Number.isFinite(policy.retentionDays) ||
    policy.retentionDays <= 0
  ) {
    return { eligible: false, reason: 'policy_not_approved', eligibleAt: null };
  }

  const eligibleAtMs = anchorMs + policy.retentionDays * MS_PER_DAY;
  if (!Number.isFinite(eligibleAtMs)) {
    return { eligible: false, reason: 'invalid_retention_anchor', eligibleAt: null };
  }

  const eligibleAt = new Date(eligibleAtMs).toISOString();
  if (nowMs < eligibleAtMs) {
    return { eligible: false, reason: 'within_retention_window', eligibleAt };
  }

  return { eligible: true, reason: 'eligible_for_review', eligibleAt };
}

export type ManualDeletionBlockReason =
  | 'protected_category'
  | 'legal_hold'
  | 'active_status'
  | 'archived_without_resolution'
  | 'missing_retention_anchor'
  | 'invalid_retention_anchor'
  | 'inconsistent_lifecycle'
  | 'within_min_retention_window';

export interface ManualDeletionEligibilityResult {
  allowed: boolean;
  reason: ManualDeletionBlockReason | 'min_retention_met';
  eligibleAt: string | null;
}

/**
 * Evaluates whether a submission meets the mandatory 28-day minimum post-resolution retention
 * requirement for manual deletion. Applies uniformly to all deletion reasons until legal counsel
 * confirms any explicit exceptions.
 *
 * - Resolved records require `retention_anchor_at + 28 days <= now`.
 * - Archived records with a valid original resolution anchor follow the same rule.
 * - Active (new/reviewing) and unanchored records are blocked.
 * - Reopening resets `resolved_at` and `retention_anchor_at`, restarting the clock upon re-resolution.
 * - Legal holds and protected categories remain hard-blocked regardless of age.
 */
export function evaluateManualDeletionEligibility(
  record: RetentionLifecycleInput,
  nowMs = Date.now()
): ManualDeletionEligibilityResult {
  if (isProtectedCategory(record.category)) {
    return { allowed: false, reason: 'protected_category', eligibleAt: null };
  }
  if (record.legalHold) {
    return { allowed: false, reason: 'legal_hold', eligibleAt: null };
  }
  if (record.status === 'new' || record.status === 'reviewing') {
    return { allowed: false, reason: 'active_status', eligibleAt: null };
  }
  if (record.status === 'archived' && !record.resolvedAt && !record.retentionAnchorAt) {
    return { allowed: false, reason: 'archived_without_resolution', eligibleAt: null };
  }
  if (record.status === 'archived' && (!record.archivedAt || !isCanonicalUtcIso(record.archivedAt))) {
    return { allowed: false, reason: 'inconsistent_lifecycle', eligibleAt: null };
  }
  if (record.status === 'resolved' && record.archivedAt !== null) {
    return { allowed: false, reason: 'inconsistent_lifecycle', eligibleAt: null };
  }
  if (record.resolvedAt !== null && !isCanonicalUtcIso(record.resolvedAt)) {
    return { allowed: false, reason: 'inconsistent_lifecycle', eligibleAt: null };
  }
  if (record.retentionAnchorAt !== null && record.resolvedAt !== record.retentionAnchorAt) {
    return { allowed: false, reason: 'inconsistent_lifecycle', eligibleAt: null };
  }
  if (!record.retentionAnchorAt) {
    return { allowed: false, reason: 'missing_retention_anchor', eligibleAt: null };
  }
  if (!isCanonicalUtcIso(record.retentionAnchorAt)) {
    return { allowed: false, reason: 'invalid_retention_anchor', eligibleAt: null };
  }
  const anchorMs = Date.parse(record.retentionAnchorAt);
  if (anchorMs > nowMs) {
    return { allowed: false, reason: 'invalid_retention_anchor', eligibleAt: null };
  }

  const eligibleAtMs = anchorMs + MIN_POST_RESOLUTION_RETENTION_DAYS * MS_PER_DAY;
  if (!Number.isFinite(eligibleAtMs)) {
    return { allowed: false, reason: 'invalid_retention_anchor', eligibleAt: null };
  }
  const eligibleAt = new Date(eligibleAtMs).toISOString();
  if (nowMs < eligibleAtMs) {
    return { allowed: false, reason: 'within_min_retention_window', eligibleAt };
  }
  return { allowed: true, reason: 'min_retention_met', eligibleAt };
}
