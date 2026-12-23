/**
 * Client-side submission helper for UVORA Contact Us (/api/contact) and Feedback (/api/feedback).
 * Keeps zero credentials in frontend code and distinguishes provider acceptance from inbox delivery.
 */

export type ContactCategory =
  | 'general'
  | 'technical_support'
  | 'business_partnership'
  | 'copyright_content'
  | 'privacy_request'
  | 'other';

export const CONTACT_CATEGORY_OPTIONS: ReadonlyArray<{ value: ContactCategory; label: string }> = [
  { value: 'general', label: 'General enquiry' },
  { value: 'technical_support', label: 'Technical support' },
  { value: 'business_partnership', label: 'Business and partnership enquiry' },
  { value: 'copyright_content', label: 'Copyright or content concern' },
  { value: 'privacy_request', label: 'Privacy request' },
  { value: 'other', label: 'Other' },
];

export type FeedbackCategory =
  | 'bug_report'
  | 'feature_suggestion'
  | 'tool_improvement'
  | 'ui_ux_feedback'
  | 'general_feedback';

export const FEEDBACK_CATEGORY_OPTIONS: ReadonlyArray<{ value: FeedbackCategory; label: string }> = [
  { value: 'bug_report', label: 'Bug report' },
  { value: 'feature_suggestion', label: 'Feature suggestion' },
  { value: 'tool_improvement', label: 'Tool improvement' },
  { value: 'ui_ux_feedback', label: 'UI/UX feedback' },
  { value: 'general_feedback', label: 'General feedback' },
];

export type SubmissionOutcome =
  | {
      status: 'accepted';
      requestId: string;
      stored?: boolean;
      notificationStatus?: 'not_configured' | 'accepted' | 'failed';
      provider?: string;
      duplicate?: boolean;
      note: string;
    }
  | {
      status: 'storage_unavailable';
      code: 'STORAGE_UNAVAILABLE';
      message: string;
      requestId?: string;
    }
  | {
      status: 'unconfigured';
      message: string;
      missingKeys: string[];
      requestId?: string;
    }
  | {
      status: 'validation_error';
      message: string;
      fields: Record<string, string>;
    }
  | {
      status: 'rate_limited';
      message: string;
      retryAfterSec?: number;
    }
  | {
      status: 'failed';
      code: string;
      message: string;
      requestId?: string;
    };

export function createIdempotencyKey(prefix: 'c' | 'f'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  return `${prefix}_${rand}`;
}

/**
 * Returns minimal, non-sensitive browser environment context for bug/feedback reports.
 * Never reads filenames, file contents, passwords, cookies, or browsing history.
 */
export function collectSafeBrowserContext(): string {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'Unknown browser';
  }
  const ua = navigator.userAgent || '';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Firefox\//.test(ua)
      ? 'Firefox'
      : /Chrome\//.test(ua) && !/Edg\//.test(ua)
        ? 'Chrome/Chromium'
        : /Safari\//.test(ua) && !/Chrome\//.test(ua)
          ? 'Safari'
          : 'Browser';
  const os = /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/i.test(ua)
      ? 'iOS'
      : /Windows/i.test(ua)
        ? 'Windows'
        : /Mac OS X|Macintosh/i.test(ua)
          ? 'macOS'
          : /Linux/i.test(ua)
            ? 'Linux'
            : 'Unknown OS';
  return `${browser} · ${os} · ${window.innerWidth}×${window.innerHeight}`;
}

async function postSubmission(
  endpoint: '/api/contact' | '/api/feedback',
  payload: Record<string, unknown>
): Promise<SubmissionOutcome> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    // Static preview (e.g. Google AI Studio preview) or Vite dev without Cloudflare Pages Functions returns SPA HTML.
    if (!contentType.includes('application/json')) {
      return {
        status: 'unconfigured',
        message:
          'No live Cloudflare Pages Functions submission API is reachable on this host (typical in Google AI Studio preview or local Vite dev). Your draft is preserved below so you can copy or download it.',
        missingKeys: ['Cloudflare Pages Functions (/api/contact, /api/feedback)'],
      };
    }

    const data = (await response.json()) as {
      ok?: boolean;
      code?: string;
      status?: string;
      stored?: boolean;
      notificationStatus?: 'not_configured' | 'accepted' | 'failed';
      provider?: string;
      duplicate?: boolean;
      requestId?: string;
      note?: string;
      message?: string;
      missingKeys?: string[];
      fields?: Record<string, string>;
    };

    if (response.ok && data.ok && data.status === 'accepted') {
      const defaultAcceptedNote = data.stored
        ? data.notificationStatus === 'failed'
          ? 'Saved securely in the UVORA inbox. Optional email notification could not be sent right now, but your saved submission was not lost.'
          : 'Saved securely in the UVORA inbox.'
        : 'Accepted by the configured delivery provider. Inbox placement depends on destination mail filtering.';
      return {
        status: 'accepted',
        requestId: data.requestId || 'unknown',
        stored: data.stored,
        notificationStatus: data.notificationStatus,
        provider: data.provider,
        duplicate: data.duplicate,
        note: data.note || defaultAcceptedNote,
      };
    }

    if (data.code === 'EMAIL_NOT_CONFIGURED') {
      return {
        status: 'unconfigured',
        message:
          data.message ||
          'Server email notification is not configured. Your draft is preserved below so you can copy or download it.',
        missingKeys: Array.isArray(data.missingKeys) ? data.missingKeys : [],
        requestId: data.requestId,
      };
    }

    if (response.status === 503 || data.code === 'STORAGE_UNAVAILABLE') {
      return {
        status: 'storage_unavailable',
        code: 'STORAGE_UNAVAILABLE',
        message:
          data.message ||
          'Form submission storage is unavailable in this environment. Your draft is preserved below so you can retry, copy, or download it.',
        requestId: data.requestId,
      };
    }

    if (response.status === 422 || data.code === 'VALIDATION_ERROR') {
      return {
        status: 'validation_error',
        message: data.message || 'Please check the highlighted fields and try again.',
        fields: data.fields || {},
      };
    }

    if (response.status === 429 || data.code === 'RATE_LIMITED') {
      const retryHeader = response.headers.get('retry-after');
      const retryAfterSec = retryHeader ? Number.parseInt(retryHeader, 10) : undefined;
      return {
        status: 'rate_limited',
        message: data.message || 'Too many submissions. Please wait a few minutes and try again.',
        retryAfterSec: Number.isFinite(retryAfterSec) ? retryAfterSec : undefined,
      };
    }

    return {
      status: 'failed',
      code: data.code || `HTTP_${response.status}`,
      message:
        data.message ||
        'The submission could not be accepted right now. Your input has been kept — please retry or copy/download the draft.',
      requestId: data.requestId,
    };
  } catch (err) {
    const isTimeout = err instanceof DOMException && err.name === 'AbortError';
    return {
      status: 'failed',
      code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
      message: isTimeout
        ? 'The request timed out before receiving a server response. Your input is preserved — please retry or copy/download the draft.'
        : 'Network error while reaching the submission service. Check your connection and retry, or copy/download the draft.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export interface ContactSubmitInput {
  name: string;
  email: string;
  category: ContactCategory;
  subject: string;
  message: string;
  routePath: string;
  website: string; // honeypot
  idempotencyKey: string;
}

export function submitContactEnquiry(input: ContactSubmitInput): Promise<SubmissionOutcome> {
  return postSubmission('/api/contact', { ...input });
}

export interface FeedbackSubmitInput {
  category: FeedbackCategory;
  summary: string;
  message: string;
  steps: string;
  replyEmail: string;
  routePath: string;
  browserContext: string;
  submittedAt: string;
  website: string; // honeypot
  idempotencyKey: string;
}

export function submitFeedbackReport(input: FeedbackSubmitInput): Promise<SubmissionOutcome> {
  return postSubmission('/api/feedback', { ...input });
}
