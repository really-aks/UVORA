/**
 * Frontend TypeScript types for UVORA Admin V1.
 * Contains zero secrets, hashes, tokens, or internal server-only fields.
 */

export type AdminSubmissionType = 'contact' | 'feedback';
export type AdminSubmissionStatus = 'new' | 'reviewing' | 'resolved' | 'archived';
export type AdminNotificationStatus = 'not_configured' | 'accepted' | 'failed';
export type AdminNotificationProvider = 'resend' | 'brevo';

export type AdminViewSection = 'inbox' | 'contact' | 'feedback' | 'archived';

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
  notes: AdminSubmissionNote[];
}

export interface AdminSubmissionCounts {
  inbox: number;
  contact: number;
  feedback: number;
  archived: number;
  newCount: number;
}

export const ADMIN_STATUS_OPTIONS: ReadonlyArray<{ value: AdminSubmissionStatus; label: string }> = [
  { value: 'new', label: 'New' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'archived', label: 'Archived' },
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
