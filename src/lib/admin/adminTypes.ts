/**
 * Frontend TypeScript types for UVORA Admin V1.
 * Contains zero secrets, hashes, tokens, or internal server-only fields.
 */

export type AdminSubmissionType = 'contact' | 'feedback';
export type AdminSubmissionStatus = 'new' | 'reviewing' | 'resolved' | 'archived';
export type AdminNotificationStatus = 'not_configured' | 'accepted' | 'failed';
export type AdminNotificationProvider = 'resend' | 'brevo';

export type AdminViewSection = 'inbox' | 'contact' | 'feedback' | 'archived' | 'retention';

export interface AdminSubmissionListItem {
  id: string;
  type: AdminSubmissionType;
  category: string;
  name: string | null;
  email: string | null;
  subject: string | null;
  preview: string;
  sourcePath: string;
  status: AdminSubmissionStatus;
  notificationStatus: AdminNotificationStatus;
  notificationProvider: AdminNotificationProvider | null;
  noteCount: number;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  archivedAt?: string | null;
  reopenedAt?: string | null;
  retentionAnchorAt?: string | null;
  legalHold?: boolean;
  holdReason?: string | null;
  holdSetAt?: string | null;
  protectedByCategory?: boolean;
}

export interface AdminSubmissionNote {
  id: string;
  submissionId: string;
  note: string;
  createdAt: string;
}

export interface AdminSubmissionDetail {
  id: string;
  type: AdminSubmissionType;
  category: string;
  name: string | null;
  email: string | null;
  subject: string | null;
  message: string;
  steps: string | null;
  sourcePath: string;
  browserContext: string | null;
  status: AdminSubmissionStatus;
  notificationStatus: AdminNotificationStatus;
  notificationProvider: AdminNotificationProvider | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  archivedAt: string | null;
  reopenedAt: string | null;
  retentionAnchorAt: string | null;
  legalHold: boolean;
  holdReason: string | null;
  holdSetAt: string | null;
  protectedByCategory: boolean;
  notes: AdminSubmissionNote[];
}

export interface AdminSubmissionCounts {
  inbox: number;
  contact: number;
  feedback: number;
  archived: number;
  newCount: number;
  failedNotifications?: number;
}

export const ADMIN_DELETION_REASONS = [
  'operator_manual_delete',
  'spam_or_duplicate',
  'erasure_request',
  'test_data_cleanup',
] as const;
export type AdminDeletionReason = (typeof ADMIN_DELETION_REASONS)[number];

export interface AdminRetentionSummary {
  automaticDeletionEnabled: false;
  retentionPolicyApproved: false;
  generatedAt: string;
  counts: {
    totalSubmissions: number;
    byStatus: {
      new: number;
      reviewing: number;
      resolved: number;
      archived: number;
    };
    byType: {
      contact: number;
      feedback: number;
    };
    protectedByCategory: number;
    legalHoldActive: number;
    withRetentionAnchor: number;
    archivedWithoutResolution: number;
    missingRetentionAnchor: number;
    totalNotes: number;
    deletionEventsCount: number;
    governanceEventsCount: number;
    cleanupRunsCount: number;
    failedNotificationsCount?: number;
  };
  sessionStats: {
    total: number;
    expired: number;
    revoked: number;
  };
  loginAttemptStats: {
    total: number;
  };
}

export interface AdminRetentionCandidate {
  id: string;
  type: AdminSubmissionType;
  category: string;
  status: AdminSubmissionStatus;
  createdAt: string;
  resolvedAt: string | null;
  archivedAt: string | null;
  reopenedAt: string | null;
  retentionAnchorAt: string | null;
  legalHold: boolean;
  protectedByCategory: boolean;
  noteCount: number;
  eligibility: {
    eligible: boolean;
    reason: string;
    eligibleAt: string | null;
  };
}

export interface AdminCleanupRunSummary {
  id: string;
  mode: 'dry_run' | 'live';
  status: 'running' | 'completed' | 'failed' | 'skipped_locked';
  startedAt: string;
  completedAt: string | null;
  examinedCount: number;
  eligibleCount: number;
  deletedSubmissionsCount: number;
  deletedNotesCount: number;
  deletedSessionsCount: number;
  deletedLoginAttemptsCount: number;
  skippedProtectedCount: number;
  skippedHeldCount: number;
  skippedUnanchoredCount: number;
  errorCode: string | null;
}

export interface AdminDeletionEvent {
  id: string;
  submissionIdHash: string;
  submissionType: AdminSubmissionType;
  submissionCategory: string;
  deletedNoteCount: number;
  source: 'admin_manual' | 'retention_cleanup';
  reason: string;
  cleanupRunId: string | null;
  deletedAt: string;
}

export interface AdminGovernanceEvent {
  id: string;
  submissionIdHash: string;
  submissionType: AdminSubmissionType;
  submissionCategory: string;
  action: 'hold_set' | 'hold_released';
  reason: string;
  source: 'admin_manual' | 'system_auto';
  createdAt: string;
}

export const ADMIN_STATUS_OPTIONS: ReadonlyArray<{ value: AdminSubmissionStatus; label: string }> = [
  { value: 'new', label: 'New' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'archived', label: 'Archived' },
];

export const ADMIN_NOTIFICATION_STATUS_OPTIONS: ReadonlyArray<{
  value: 'all' | AdminNotificationStatus;
  label: string;
}> = [
  { value: 'all', label: 'All email statuses' },
  { value: 'failed', label: 'Email failed' },
  { value: 'accepted', label: 'Accepted by provider' },
  { value: 'not_configured', label: 'No email sent' },
];

export const ADMIN_CATEGORY_LABELS: Record<string, string> = {
  general: 'General enquiry',
  technical_support: 'Technical support',
  business_partnership: 'Business & partnership',
  copyright_content: 'Copyright or content',
  privacy_request: 'Privacy request',
  other: 'Other',
  bug_report: 'Bug report',
  feature_suggestion: 'Feature suggestion',
  tool_improvement: 'Tool improvement',
  ui_ux_feedback: 'UI/UX feedback',
  general_feedback: 'General feedback',
};
