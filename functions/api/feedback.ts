/**
 * Cloudflare Pages Function: POST /api/feedback
 * Validates Feedback / Bug Report submissions on the server and forwards them as plain-text email
 * via the operator-configured transactional email provider (Resend or Brevo).
 */

import { sendPlainEmail } from '../lib/emailProvider';
import {
  type SubmissionEnv,
  buildJsonHeaders,
  checkAllowedOrigin,
  checkRateLimit,
  formatFeedbackPlainText,
  getTrustedClientIp,
  hashClientIdentifier,
  lookupIdempotencyKey,
  readBoundedJson,
  recordIdempotencyKey,
  validateFeedbackPayload,
  verifyTurnstileToken,
} from '../lib/submission';

export interface PagesFunctionContext {
  request: Request;
  env: SubmissionEnv;
}

export async function handleFeedbackRequest(
  context: PagesFunctionContext,
  fetchImpl: typeof fetch = fetch
): Promise<Response> {
  const { request, env } = context;
  const originCheck = checkAllowedOrigin(request, env);
  const headers = buildJsonHeaders(originCheck.allowOriginHeader);

  if (request.method === 'OPTIONS') {
    if (!originCheck.allowed) {
      return new Response(JSON.stringify({ ok: false, code: 'ORIGIN_DENIED', message: 'Origin is not permitted.' }), {
        status: 403,
        headers,
      });
    }
    return new Response(null, {
      status: 204,
      headers: {
        ...headers,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  if (request.method !== 'POST') {
    return new Response(
      JSON.stringify({ ok: false, code: 'METHOD_NOT_ALLOWED', message: 'Only POST requests are allowed.' }),
      { status: 405, headers: { ...headers, Allow: 'POST, OPTIONS' } }
    );
  }

  if (!originCheck.allowed) {
    return new Response(
      JSON.stringify({ ok: false, code: 'ORIGIN_DENIED', message: 'Cross-origin request denied.' }),
      { status: 403, headers }
    );
  }

  const parsed = await readBoundedJson(request);
  if (!parsed.ok) {
    return new Response(JSON.stringify({ ok: false, code: parsed.code, message: parsed.message }), {
      status: parsed.status,
      headers,
    });
  }

  const validated = validateFeedbackPayload(parsed.body);
  if (!validated.ok) {
    return new Response(
      JSON.stringify({
        ok: false,
        code: validated.code,
        message: validated.message,
        ...(validated.fields ? { fields: validated.fields } : {}),
      }),
      { status: validated.code === 'SPAM_DETECTED' ? 400 : 422, headers }
    );
  }

  // Enforce rate limiting BEFORE idempotency lookup so floods carrying previously seen keys
  // still receive 429. Note: rate buckets are per-isolate RAM and supplement (not replace) edge WAF rules.
  const rawIp = getTrustedClientIp(request);
  const clientKey = `feedback:${await hashClientIdentifier(rawIp)}`;
  const rate = checkRateLimit(clientKey);
  if (!rate.allowed) {
    return new Response(
      JSON.stringify({
        ok: false,
        code: 'RATE_LIMITED',
        message: `Too many requests. Please wait ${rate.retryAfterSec} seconds before trying again.`,
      }),
      { status: 429, headers: { ...headers, 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  const duplicateHit = lookupIdempotencyKey(validated.data.idempotencyKey);
  if (duplicateHit) {
    return new Response(
      JSON.stringify({
        ok: true,
        status: 'accepted',
        duplicate: true,
        requestId: duplicateHit,
        note: 'This feedback report was already accepted by the delivery service. Please avoid resending.',
      }),
      { status: 200, headers }
    );
  }

  const turnstile = await verifyTurnstileToken(
    validated.data.turnstileToken,
    env.TURNSTILE_SECRET_KEY,
    rawIp === 'unknown' ? null : rawIp,
    fetchImpl
  );
  if (!turnstile.ok) {
    return new Response(
      JSON.stringify({
        ok: false,
        code: 'TURNSTILE_FAILED',
        message: 'Anti-spam verification failed. Please complete the check and try again.',
      }),
      { status: 403, headers }
    );
  }

  const requestId = `uvf_${crypto.randomUUID().slice(0, 12)}`;
  const email = formatFeedbackPlainText(validated.data, requestId);
  const delivery = await sendPlainEmail(env, email, fetchImpl);

  if (!delivery.ok) {
    if (delivery.status === 'unconfigured') {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'EMAIL_NOT_CONFIGURED',
          message:
            'Server email delivery is not configured yet. Your feedback report has been kept below so you can copy or download it.',
          missingKeys: delivery.missingKeys,
          requestId,
        }),
        { status: 503, headers }
      );
    }
    return new Response(
      JSON.stringify({
        ok: false,
        code: 'PROVIDER_ERROR',
        message:
          'The configured email delivery provider could not accept your feedback right now. Your report is preserved.',
        requestId,
      }),
      { status: 502, headers }
    );
  }

  recordIdempotencyKey(validated.data.idempotencyKey, requestId);
  return new Response(
    JSON.stringify({
      ok: true,
      status: 'accepted',
      provider: delivery.provider,
      requestId,
      note:
        'Accepted by the configured delivery provider. Inbox arrival depends on destination mail server filtering.',
    }),
    { status: 200, headers }
  );
}

export const onRequest = (context: PagesFunctionContext) => handleFeedbackRequest(context);
