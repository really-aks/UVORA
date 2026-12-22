/**
 * Server-side validation, security guards, rate limiting, and Turnstile verification
 * for UVORA Contact Us and Feedback Cloudflare Pages Functions.
 *
 * Pure Web Standards (no Node-only modules, zero external dependencies).
 * Never logs user message bodies, email addresses, IP addresses, or secrets.
 */

import type { D1Database } from './adminTypes';

export const MAX_REQUEST_BYTES = 16 * 1024; // 16 KB hard limit
export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const RATE_LIMIT_MAX_REQUESTS = 5;
export const IDEMPOTENCY_TTL_MS = 5 * 60 * 1000; // 5 minutes

export const CONTACT_CATEGORIES = [
  'general',
  'technical_support',
  'business_partnership',
  'copyright_content',
  'privacy_request',
  'other',
] as const;
export type ContactCategory = (typeof CONTACT_CATEGORIES)[number];

export const CONTACT_CATEGORY_LABELS: Record<ContactCategory, string> = {
  general: 'General enquiry',
  technical_support: 'Technical support',
  business_partnership: 'Business and partnership enquiry',
  copyright_content: 'Copyright or content concern',
  privacy_request: 'Privacy request',
  other: 'Other',
};

export const FEEDBACK_CATEGORIES = [
  'bug_report',
  'feature_suggestion',
  'tool_improvement',
  'ui_ux_feedback',
  'general_feedback',
] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export const FEEDBACK_CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  bug_report: 'Bug report',
  feature_suggestion: 'Feature suggestion',
  tool_improvement: 'Tool improvement',
  ui_ux_feedback: 'UI/UX feedback',
  general_feedback: 'General feedback',
};

export interface SubmissionEnv {
  UVORA_DB?: D1Database;
  EMAIL_PROVIDER?: string;
  RESEND_API_KEY?: string;
  BREVO_API_KEY?: string;
  CONTACT_FROM_EMAIL?: string;
  CONTACT_RECIPIENT_EMAIL?: string;
  ALLOWED_ORIGINS?: string;
  TURNSTILE_SECRET_KEY?: string;
  UVORA_ENV?: string;
}

export interface ValidatedContactPayload {
  kind: 'contact';
  name: string;
  email: string;
  category: ContactCategory;
  subject: string;
  message: string;
  routePath: string;
  idempotencyKey: string;
  turnstileToken: string;
}

export interface ValidatedFeedbackPayload {
  kind: 'feedback';
  category: FeedbackCategory;
  summary: string;
  message: string;
  steps: string;
  replyEmail: string;
  routePath: string;
  browserContext: string;
  submittedAt: string;
  idempotencyKey: string;
  turnstileToken: string;
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: 'VALIDATION_ERROR' | 'SPAM_DETECTED'; message: string; fields?: Record<string, string> };

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"']{1,64}@[A-Za-z0-9.-]{1,189}\.[A-Za-z]{2,24}$/;
const SAFE_ROUTE_RE = /^\/(?!\/)[a-zA-Z0-9/_-]{0,120}$/;

/** Strip ASCII control chars except newline/tab where allowed, and collapse CR/LF for headers. */
export function sanitizeSingleLine(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeMultiline(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeRoutePath(input: unknown): string {
  if (typeof input !== 'string') return '/';
  const trimmed = input.trim().split('?')[0].split('#')[0];
  return SAFE_ROUTE_RE.test(trimmed) ? trimmed : '/';
}

export function isValidEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  if (/[\r\n]/.test(email)) return false;
  return EMAIL_RE.test(email);
}

export function validateContactPayload(raw: unknown): ValidationResult<ValidatedContactPayload> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, code: 'VALIDATION_ERROR', message: 'Invalid JSON request body.' };
  }
  const obj = raw as Record<string, unknown>;

  // Honeypot check: real browsers leave this hidden field empty (or omit it).
  if (obj.website !== undefined && obj.website !== null && (typeof obj.website !== 'string' || obj.website.trim().length > 0)) {
    return { ok: false, code: 'SPAM_DETECTED', message: 'Submission rejected by spam protection.' };
  }

  const fields: Record<string, string> = {};
  const name = sanitizeSingleLine(obj.name, 120);
  const email = sanitizeSingleLine(obj.email, 254).toLowerCase();
  const category = typeof obj.category === 'string' ? obj.category.trim() : '';
  const subject = sanitizeSingleLine(obj.subject, 140);
  const message = sanitizeMultiline(obj.message, 4000);
  const routePath = sanitizeRoutePath(obj.routePath);
  const idempotencyKey = sanitizeSingleLine(obj.idempotencyKey, 80);
  const turnstileToken = typeof obj.turnstileToken === 'string' ? obj.turnstileToken.trim().slice(0, 2048) : '';

  if (!isValidEmail(email)) {
    fields.email = 'Please provide a valid reply email address.';
  }
  if (!CONTACT_CATEGORIES.includes(category as ContactCategory)) {
    fields.category = 'Please choose a valid enquiry category.';
  }
  if (message.length < 10) {
    fields.message = 'Please enter a message of at least 10 characters.';
  } else if (typeof obj.message === 'string' && obj.message.length > 4000) {
    fields.message = 'Message must be 4,000 characters or fewer.';
  }

  if (Object.keys(fields).length > 0) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Please correct the highlighted fields and try again.',
      fields,
    };
  }

  return {
    ok: true,
    data: {
      kind: 'contact',
      name,
      email,
      category: category as ContactCategory,
      subject,
      message,
      routePath,
      idempotencyKey,
      turnstileToken,
    },
  };
}

export function validateFeedbackPayload(raw: unknown): ValidationResult<ValidatedFeedbackPayload> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, code: 'VALIDATION_ERROR', message: 'Invalid JSON request body.' };
  }
  const obj = raw as Record<string, unknown>;

  if (obj.website !== undefined && obj.website !== null && (typeof obj.website !== 'string' || obj.website.trim().length > 0)) {
    return { ok: false, code: 'SPAM_DETECTED', message: 'Submission rejected by spam protection.' };
  }

  const fields: Record<string, string> = {};
  const category = typeof obj.category === 'string' ? obj.category.trim() : '';
  const summary = sanitizeSingleLine(obj.summary, 140);
  const message = sanitizeMultiline(obj.message, 4000);
  const steps = sanitizeMultiline(obj.steps, 2000);
  const replyEmail = sanitizeSingleLine(obj.replyEmail, 254).toLowerCase();
  const routePath = sanitizeRoutePath(obj.routePath);
  const browserContext = sanitizeSingleLine(obj.browserContext, 180);
  const submittedAtRaw = sanitizeSingleLine(obj.submittedAt, 40);
  const submittedAt = /^\d{4}-\d{2}-\d{2}T[\d:.+-]+Z?$/.test(submittedAtRaw)
    ? submittedAtRaw
    : new Date().toISOString();
  const idempotencyKey = sanitizeSingleLine(obj.idempotencyKey, 80);
  const turnstileToken = typeof obj.turnstileToken === 'string' ? obj.turnstileToken.trim().slice(0, 2048) : '';

  if (!FEEDBACK_CATEGORIES.includes(category as FeedbackCategory)) {
    fields.category = 'Please choose a valid feedback category.';
  }
  if (summary.length < 3) {
    fields.summary = 'Please enter a short summary (at least 3 characters).';
  }
  if (message.length < 10) {
    fields.message = 'Please enter at least 10 characters of detail.';
  } else if (typeof obj.message === 'string' && obj.message.length > 4000) {
    fields.message = 'Feedback details must be 4,000 characters or fewer.';
  }
  if (replyEmail && !isValidEmail(replyEmail)) {
    fields.replyEmail = 'Reply email looks invalid. Leave it blank or enter a valid email address.';
  }

  if (Object.keys(fields).length > 0) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Please correct the highlighted fields and try again.',
      fields,
    };
  }

  return {
    ok: true,
    data: {
      kind: 'feedback',
      category: category as FeedbackCategory,
      summary,
      message,
      steps,
      replyEmail,
      routePath,
      browserContext,
      submittedAt,
      idempotencyKey,
      turnstileToken,
    },
  };
}

/**
 * Checks whether the request Origin matches the serving host or an explicit allowlist.
 * Never returns wildcard Access-Control-Allow-Origin: *.
 */
export function checkAllowedOrigin(request: Request, env: SubmissionEnv): {
  allowed: boolean;
  allowOriginHeader: string | null;
} {
  const origin = request.headers.get('origin');
  if (!origin) {
    // Same-origin non-CORS or server-side test request without Origin header.
    return { allowed: true, allowOriginHeader: null };
  }

  let reqUrl: URL;
  let originUrl: URL;
  try {
    reqUrl = new URL(request.url);
    originUrl = new URL(origin);
  } catch {
    return { allowed: false, allowOriginHeader: null };
  }

  if (originUrl.origin === reqUrl.origin) {
    return { allowed: true, allowOriginHeader: originUrl.origin };
  }

  const configured = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => {
      const trimmed = s.trim();
      if (!trimmed) return null;
      try {
        return new URL(trimmed).origin;
      } catch {
        return null;
      }
    })
    .filter((s): s is string => Boolean(s));
  if (configured.includes(originUrl.origin)) {
    return { allowed: true, allowOriginHeader: originUrl.origin };
  }

  return { allowed: false, allowOriginHeader: null };
}

const IPV4_RE = /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;
const IPV6_CANDIDATE_RE = /^[0-9a-fA-F:.]+$/;

function isValidIpLiteral(value: string): boolean {
  if (!value || value.length > 45) return false;
  if (IPV4_RE.test(value)) return true;
  if (!value.includes(':') || !IPV6_CANDIDATE_RE.test(value)) return false;
  // Reject triple colons or more than one `::` compression marker.
  if (value.includes(':::')) return false;
  const doubleColonParts = value.split('::');
  if (doubleColonParts.length > 2) return false;
  // Validate embedded IPv4 tail if present (e.g. ::ffff:192.0.2.1).
  if (value.includes('.')) {
    const lastColon = value.lastIndexOf(':');
    const tail = value.slice(lastColon + 1);
    if (!IPV4_RE.test(tail)) return false;
    const prefix = value.slice(0, lastColon);
    const groups = prefix.split(':').filter(Boolean);
    if (doubleColonParts.length === 1 && groups.length !== 6) return false;
    if (doubleColonParts.length === 2 && groups.length > 6) return false;
    return groups.every((g) => /^[0-9a-fA-F]{1,4}$/.test(g));
  }
  const groups = value.split(':').filter(Boolean);
  if (doubleColonParts.length === 1 && groups.length !== 8) return false;
  if (doubleColonParts.length === 2 && groups.length >= 8) return false;
  return groups.every((g) => /^[0-9a-fA-F]{1,4}$/.test(g));
}

/**
 * Extracts the client IP exclusively from Cloudflare's validated `cf-connecting-ip` header.
 * Never blindly trusts client-supplied `x-forwarded-for`. Returns `'unknown'` if absent or invalid.
 */
export function getTrustedClientIp(request: Request): string {
  const cfIp = (request.headers.get('cf-connecting-ip') || '').trim();
  if (isValidIpLiteral(cfIp)) {
    return cfIp.toLowerCase();
  }
  return 'unknown';
}

let ephemeralHmacKeyPromise: Promise<CryptoKey> | null = null;

async function getEphemeralHmacKey(): Promise<CryptoKey> {
  if (!ephemeralHmacKeyPromise) {
    const secretBytes = new Uint8Array(32);
    crypto.getRandomValues(secretBytes);
    ephemeralHmacKeyPromise = crypto.subtle.importKey(
      'raw',
      secretBytes,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
  }
  return ephemeralHmacKeyPromise;
}

/**
 * Keyed HMAC-SHA-256 digest using a non-extractable ephemeral per-isolate random key in RAM.
 * Prevents offline dictionary reversal of rate-limit buckets against IPv4 space without storing
 * or logging raw IP addresses. Key rotates whenever a fresh Cloudflare isolate starts.
 */
export async function hashClientIdentifier(raw: string, keyOverride?: CryptoKey): Promise<string> {
  const key = keyOverride ?? (await getEphemeralHmacKey());
  const bytes = new TextEncoder().encode(raw);
  const signature = await crypto.subtle.sign('HMAC', key, bytes);
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Per-isolate in-memory guards. These do NOT share state across distributed Cloudflare edge
// isolates and are NOT a substitute for Cloudflare edge WAF / rate-limiting rules.
export interface IdempotencyEntry {
  requestId: string;
  stored: boolean;
  notificationStatus?: 'not_configured' | 'accepted' | 'failed';
}

const rateBuckets = new Map<string, number[]>();
const idempotencyCache = new Map<string, { expiresAt: number } & IdempotencyEntry>();

export function resetClientHashKeyForTests(): void {
  ephemeralHmacKeyPromise = null;
}

export function resetInMemoryGuardsForTests(): void {
  rateBuckets.clear();
  idempotencyCache.clear();
}

export function checkRateLimit(
  clientKey: string,
  now = Date.now(),
  maxRequests = RATE_LIMIT_MAX_REQUESTS,
  windowMs = RATE_LIMIT_WINDOW_MS
): { allowed: boolean; retryAfterSec: number } {
  const cutoff = now - windowMs;
  const timestamps = (rateBuckets.get(clientKey) ?? []).filter((ts) => ts > cutoff);
  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(clientKey, timestamps);
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  rateBuckets.set(clientKey, timestamps);

  // Opportunistic pruning to prevent unbounded growth in warm isolates.
  if (rateBuckets.size > 500) {
    for (const [key, list] of rateBuckets.entries()) {
      const pruned = list.filter((ts) => ts > cutoff);
      if (pruned.length === 0) rateBuckets.delete(key);
      else rateBuckets.set(key, pruned);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function lookupIdempotencyEntry(key: string, now = Date.now()): IdempotencyEntry | null {
  if (!key) return null;
  const hit = idempotencyCache.get(key);
  if (!hit) return null;
  if (hit.expiresAt <= now) {
    idempotencyCache.delete(key);
    return null;
  }
  return {
    requestId: hit.requestId,
    stored: hit.stored,
    ...(hit.notificationStatus ? { notificationStatus: hit.notificationStatus } : {}),
  };
}

export function lookupIdempotencyKey(key: string, now = Date.now()): string | null {
  return lookupIdempotencyEntry(key, now)?.requestId ?? null;
}

export function recordIdempotencyKey(
  key: string,
  requestId: string,
  now = Date.now(),
  meta: { stored?: boolean; notificationStatus?: 'not_configured' | 'accepted' | 'failed' } = {}
): void {
  if (!key) return;
  idempotencyCache.set(key, {
    expiresAt: now + IDEMPOTENCY_TTL_MS,
    requestId,
    stored: Boolean(meta.stored),
    ...(meta.notificationStatus ? { notificationStatus: meta.notificationStatus } : {}),
  });
  if (idempotencyCache.size > 500) {
    for (const [k, v] of idempotencyCache.entries()) {
      if (v.expiresAt <= now) idempotencyCache.delete(k);
    }
  }
}

export async function verifyTurnstileToken(
  token: string,
  secretKey: string | undefined,
  remoteIp: string | null,
  fetchImpl: typeof fetch = fetch
): Promise<{ ok: boolean; skipped: boolean }> {
  if (!secretKey || !secretKey.trim()) {
    return { ok: true, skipped: true };
  }
  if (!token) {
    return { ok: false, skipped: false };
  }
  const form = new URLSearchParams();
  form.set('secret', secretKey.trim());
  form.set('response', token);
  if (remoteIp) form.set('remoteip', remoteIp);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const resp = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: controller.signal,
    });
    if (!resp.ok) return { ok: false, skipped: false };
    const data = (await resp.json()) as { success?: boolean };
    return { ok: Boolean(data.success), skipped: false };
  } catch {
    return { ok: false, skipped: false };
  } finally {
    clearTimeout(timer);
  }
}

export async function readBoundedJson(request: Request): Promise<
  | { ok: true; body: unknown }
  | { ok: false; status: number; code: 'INVALID_CONTENT_TYPE' | 'PAYLOAD_TOO_LARGE' | 'INVALID_JSON'; message: string }
> {
  const mediaType = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (mediaType !== 'application/json') {
    return {
      ok: false,
      status: 415,
      code: 'INVALID_CONTENT_TYPE',
      message: 'Content-Type must be application/json.',
    };
  }

  const contentLength = request.headers.get('content-length');
  if (contentLength) {
    const parsedLen = Number.parseInt(contentLength, 10);
    if (Number.isFinite(parsedLen) && parsedLen > MAX_REQUEST_BYTES) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Submission exceeds the 16 KB size limit.',
      };
    }
  }

  let rawText: string;
  if (request.body) {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        totalBytes += value.byteLength;
        if (totalBytes > MAX_REQUEST_BYTES) {
          await reader.cancel().catch(() => undefined);
          return {
            ok: false,
            status: 413,
            code: 'PAYLOAD_TOO_LARGE',
            message: 'Submission exceeds the 16 KB size limit.',
          };
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const merged = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    rawText = new TextDecoder().decode(merged);
  } else {
    rawText = await request.text();
    if (new TextEncoder().encode(rawText).byteLength > MAX_REQUEST_BYTES) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Submission exceeds the 16 KB size limit.',
      };
    }
  }

  try {
    return { ok: true, body: JSON.parse(rawText) };
  } catch {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_JSON',
      message: 'Request body must be valid JSON.',
    };
  }
}

export function buildJsonHeaders(allowOriginHeader: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  if (allowOriginHeader) {
    headers['Access-Control-Allow-Origin'] = allowOriginHeader;
    headers['Vary'] = 'Origin';
  }
  return headers;
}

export function formatContactPlainText(data: ValidatedContactPayload, requestId: string): {
  subject: string;
  text: string;
  replyTo: string;
} {
  const label = CONTACT_CATEGORY_LABELS[data.category];
  const subjectPart = data.subject || label;
  const subject = sanitizeSingleLine(`[UVORA Contact] ${label}: ${subjectPart}`, 180);
  const text = [
    'UVORA Contact Us Submission',
    '----------------------------',
    `Reference ID: ${requestId}`,
    `Category: ${label}`,
    `Name: ${data.name || 'Not provided'}`,
    `Reply Email: ${data.email}`,
    `Submitted from Route: ${data.routePath}`,
    `Received (UTC): ${new Date().toISOString()}`,
    '',
    'Message:',
    data.message,
  ].join('\n');
  return { subject, text, replyTo: data.email };
}

export function formatFeedbackPlainText(data: ValidatedFeedbackPayload, requestId: string): {
  subject: string;
  text: string;
  replyTo?: string;
} {
  const label = FEEDBACK_CATEGORY_LABELS[data.category];
  const subject = sanitizeSingleLine(`[UVORA Feedback] ${label}: ${data.summary}`, 180);
  const lines = [
    'UVORA Feedback / Bug Report Submission',
    '--------------------------------------',
    `Reference ID: ${requestId}`,
    `Category: ${label}`,
    `Summary: ${data.summary}`,
    `Page / Tool Route: ${data.routePath}`,
    `Browser Context: ${data.browserContext || 'Not provided'}`,
    `Reply Email: ${data.replyEmail || 'Not provided'}`,
    `Submitted (Client Timestamp): ${data.submittedAt}`,
    `Received (UTC): ${new Date().toISOString()}`,
    '',
    'Details:',
    data.message,
  ];
  if (data.steps) {
    lines.push('', 'Steps to Reproduce:', data.steps);
  }
  lines.push('', 'Privacy note: No uploaded files, filenames, document text, or passwords are collected.');
  return {
    subject,
    text: lines.join('\n'),
    ...(data.replyEmail ? { replyTo: data.replyEmail } : {}),
  };
}
