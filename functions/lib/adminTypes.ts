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

export type NotificationStatus = 'not_configured' | 'accepted' | 'failed';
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
  notes: SubmissionNote[];
}

export interface SubmissionCounts {
  inbox: number;
  contact: number;
  feedback: number;
  archived: number;
  newCount: number;
}
