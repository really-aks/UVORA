/**
 * Server-side transactional email delivery adapter for Cloudflare Pages Functions.
 * Supports Resend and Brevo REST APIs via standard fetch() — zero Node SMTP, zero hardcoded secrets.
 *
 * Returns honest status distinctions:
 * - 'accepted': Delivery provider returned HTTP 2xx (does NOT guarantee inbox placement vs spam filtering).
 * - 'unconfigured': Required environment variables are missing (caller returns HTTP 503).
 * - 'provider_error': Provider rejected request or timed out / network failed (caller returns HTTP 502).
 */

import { isValidEmail, sanitizeSingleLine, type SubmissionEnv } from './submission';

export type SupportedEmailProvider = 'resend' | 'brevo';

export interface OutgoingPlainEmail {
  subject: string;
  text: string;
  replyTo?: string;
}

export type EmailDeliveryResult =
  | {
      ok: true;
      status: 'accepted';
      provider: SupportedEmailProvider;
      providerMessageId: string | null;
    }
  | {
      ok: false;
      status: 'unconfigured';
      missingKeys: string[];
    }
  | {
      ok: false;
      status: 'provider_error';
      provider: SupportedEmailProvider;
      httpStatus: number | null;
      message: string;
    };

export function resolveEmailConfig(env: SubmissionEnv):
  | {
      configured: true;
      provider: SupportedEmailProvider;
      apiKey: string;
      fromEmail: string;
      recipientEmail: string;
    }
  | {
      configured: false;
      missingKeys: string[];
    } {
  const rawProvider = (env.EMAIL_PROVIDER || '').trim().toLowerCase();
  const provider: SupportedEmailProvider | null =
    rawProvider === 'resend' || rawProvider === 'brevo' ? rawProvider : null;

  const missingKeys: string[] = [];
  if (!provider) {
    missingKeys.push('EMAIL_PROVIDER (must be "resend" or "brevo")');
  }

  const fromEmail = sanitizeSingleLine(env.CONTACT_FROM_EMAIL, 254);
  const recipientEmail = sanitizeSingleLine(env.CONTACT_RECIPIENT_EMAIL, 254);

  if (!isValidEmail(fromEmail)) {
    missingKeys.push('CONTACT_FROM_EMAIL');
  }
  if (!isValidEmail(recipientEmail)) {
    missingKeys.push('CONTACT_RECIPIENT_EMAIL');
  }

  const apiKey =
    provider === 'resend'
      ? (env.RESEND_API_KEY || '').trim()
      : provider === 'brevo'
        ? (env.BREVO_API_KEY || '').trim()
        : '';

  if (provider === 'resend' && !apiKey) missingKeys.push('RESEND_API_KEY');
  if (provider === 'brevo' && !apiKey) missingKeys.push('BREVO_API_KEY');

  if (!provider || missingKeys.length > 0) {
    return { configured: false, missingKeys };
  }

  return { configured: true, provider, apiKey, fromEmail, recipientEmail };
}

export async function sendPlainEmail(
  env: SubmissionEnv,
  email: OutgoingPlainEmail,
  fetchImpl: typeof fetch = fetch
): Promise<EmailDeliveryResult> {
  const cfg = resolveEmailConfig(env);
  if (!cfg.configured) {
    return { ok: false, status: 'unconfigured', missingKeys: cfg.missingKeys };
  }

  const safeSubject = sanitizeSingleLine(email.subject, 180);
  const safeReplyTo = email.replyTo && isValidEmail(email.replyTo) ? email.replyTo : undefined;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    if (cfg.provider === 'resend') {
      const payload: Record<string, unknown> = {
        from: `UVORA <${cfg.fromEmail}>`,
        to: [cfg.recipientEmail],
        subject: safeSubject,
        text: email.text,
      };
      if (safeReplyTo) payload.reply_to = safeReplyTo;

      const resp = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!resp.ok) {
        return {
          ok: false,
          status: 'provider_error',
          provider: 'resend',
          httpStatus: resp.status,
          message: 'The email delivery provider rejected the request.',
        };
      }

      const data = (await resp.json().catch(() => ({}))) as { id?: string };
      return {
        ok: true,
        status: 'accepted',
        provider: 'resend',
        providerMessageId: typeof data.id === 'string' ? data.id : null,
      };
    }

    // Brevo transactional SMTP REST endpoint
    const payload: Record<string, unknown> = {
      sender: { name: 'UVORA', email: cfg.fromEmail },
      to: [{ email: cfg.recipientEmail }],
      subject: safeSubject,
      textContent: email.text,
    };
    if (safeReplyTo) payload.replyTo = { email: safeReplyTo };

    const resp = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': cfg.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!resp.ok) {
      return {
        ok: false,
        status: 'provider_error',
        provider: 'brevo',
        httpStatus: resp.status,
        message: 'The email delivery provider rejected the request.',
      };
    }

    const data = (await resp.json().catch(() => ({}))) as { messageId?: string };
    return {
      ok: true,
      status: 'accepted',
      provider: 'brevo',
      providerMessageId: typeof data.messageId === 'string' ? data.messageId : null,
    };
  } catch {
    return {
      ok: false,
      status: 'provider_error',
      provider: cfg.provider,
      httpStatus: null,
      message: 'Could not reach the email delivery provider before timeout.',
    };
  } finally {
    clearTimeout(timer);
  }
}
