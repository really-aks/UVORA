/**
 * Shared server-side types for UVORA Admin V1 Cloudflare Pages Functions.
 * Pure TypeScript interfaces compatible with Cloudflare D1 without adding external packages.
 */

export interface D1ExecResult {
  count: number;
  duration: number;
}

export interface D1Meta {
  changes?: number;
  last_row_id?: number;
  duration?: number;
}

export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: D1Meta;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(column?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result<Record<string, unknown>>>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(query: string): Promise<D1ExecResult>;
}

export interface AdminEnv {
  UVORA_DB?: D1Database;
  ADMIN_PASSWORD_HASH?: string;
  ADMIN_SESSION_SECRET?: string;
  ADMIN_LOGIN_PEPPER?: string;
  ALLOWED_ORIGINS?: string;
  UVORA_ENV?: string;
}

export const SUBMISSION_TYPES = ['contact', 'feedback'] as const;
export type SubmissionType = (typeof SUBMISSION_TYPES)[number];

export const SUBMISSION_STATUSES = ['new', 'reviewing', 'resolved', 'archived'] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const NOTIFICATION_STATUSES = ['not_configured', 'accepted', 'failed'] as const;
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];
export type NotificationProvider = 'resend' | 'brevo';

export interface SubmissionListItem {
  id: string;
  type: SubmissionType;
  category: string;
  name: string | null;
  email: string | null;
  subject: string | null;
  preview: string;
  sourcePath: string;
  status: SubmissionStatus;
  notificationStatus: NotificationStatus;
  notificationProvider: NotificationProvider | null;
  noteCount: number;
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
}

export interface SubmissionNote {
  id: string;
  submissionId: string;
  note: string;
  createdAt: string;
}

export interface SubmissionDetail {
  id: string;
  type: SubmissionType;
  category: string;
  name: string | null;
  email: string | null;
  subject: string | null;
  message: string;
  steps: string | null;
  sourcePath: string;
  browserContext: string | null;
  status: SubmissionStatus;
  notificationStatus: NotificationStatus;
  notificationProvider: NotificationProvider | null;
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
  notes: SubmissionNote[];
}

export interface SubmissionCounts {
  inbox: number;
  contact: number;
  feedback: number;
  archived: number;
  newCount: number;
  failedNotifications: number;
}

export interface CleanupRunSummary {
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

export interface RetentionSummary {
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
    failedNotificationsCount: number;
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

export interface RetentionCandidate {
  id: string;
  type: SubmissionType;
  category: string;
  status: SubmissionStatus;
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

export interface DeletionEventRecord {
  id: string;
  submissionIdHash: string;
  submissionType: SubmissionType;
  submissionCategory: string;
  deletedNoteCount: number;
  source: 'admin_manual' | 'retention_cleanup';
  reason: string;
  cleanupRunId: string | null;
  deletedAt: string;
}

export interface GovernanceEventRecord {
  id: string;
  submissionIdHash: string;
  submissionType: SubmissionType;
  submissionCategory: string;
  action: 'hold_set' | 'hold_released';
  reason: string;
  source: 'admin_manual' | 'system_auto';
  createdAt: string;
}
