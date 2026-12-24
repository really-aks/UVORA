import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Info,
  Loader2,
  Mail,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { type FormEvent, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '../components/ui/Button';
import { copyTextSafely } from '../lib/clipboard';
import {
  CONTACT_CATEGORY_OPTIONS,
  type ContactCategory,
  type SubmissionOutcome,
  createIdempotencyKey,
  submitContactEnquiry,
} from '../lib/contact/submissionClient';

const EMAIL_CHECK_RE = /^[^\s@<>()[\]\\,;:"']{1,64}@[A-Za-z0-9.-]{1,189}\.[A-Za-z]{2,24}$/;

export default function ContactPage() {
  const [searchParams] = useSearchParams();
  const fromRoute = searchParams.get('from') || '/contact';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState<ContactCategory>('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [outcome, setOutcome] = useState<SubmissionOutcome | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [downloadDone, setDownloadDone] = useState(false);
  const idempotencyRef = useRef<string>(createIdempotencyKey('c'));

  const categoryLabel =
    CONTACT_CATEGORY_OPTIONS.find((c) => c.value === category)?.label || 'General enquiry';

  const plainTextCopy = useMemo(
    () =>
      [
        '=== UVORA CONTACT ENQUIRY ===',
        `Category: ${categoryLabel}`,
        `Name: ${name.trim() || 'Not provided'}`,
        `Reply Email: ${email.trim() || '(Not provided)'}`,
        `Subject: ${subject.trim() || categoryLabel}`,
        `Originating Route: ${fromRoute}`,
        '',
        'Message:',
        message.trim() || '(Not provided)',
      ].join('\n'),
    [categoryLabel, name, email, subject, fromRoute, message]
  );

  const validateLocal = (): boolean => {
    const next: Record<string, string> = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_CHECK_RE.test(trimmedEmail)) {
      next.email = 'Please enter a valid reply email address.';
    }
    if (message.trim().length < 10) {
      next.message = 'Please enter a message of at least 10 characters.';
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setOutcome(null);

    if (!validateLocal()) {
      setOutcome({
        status: 'validation_error',
        message: 'Please correct the highlighted fields before submitting.',
        fields: {},
      });
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitContactEnquiry({
        name: name.trim(),
        email: email.trim(),
        category,
        subject: subject.trim(),
        message: message.trim(),
        routePath: fromRoute.startsWith('/') ? fromRoute : '/contact',
        website: honeypot,
        idempotencyKey: idempotencyRef.current,
      });
      setOutcome(result);
      if (result.status === 'validation_error') {
        setFieldErrors(result.fields);
      } else if (result.status === 'accepted') {
        // Rotate key only after accepted submission so retries don't duplicate.
        idempotencyRef.current = createIdempotencyKey('c');
        setFieldErrors({});
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    const res = await copyTextSafely(plainTextCopy);
    setCopyStatus(res.ok ? 'copied' : 'failed');
    if (res.ok) window.setTimeout(() => setCopyStatus('idle'), 2400);
  };

  const handleDownload = () => {
    const blob = new Blob([plainTextCopy], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'uvora-contact-enquiry.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadDone(true);
    window.setTimeout(() => setDownloadDone(false), 2400);
  };

  const handleReset = () => {
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
    setFieldErrors({});
    setOutcome(null);
    setCopyStatus('idle');
    setDownloadDone(false);
    idempotencyRef.current = createIdempotencyKey('c');
  };

  return (
    <div className="w-full max-w-4xl space-y-8 pb-14 uv-enter">
      <header className="rounded-[18px] surface-flat p-5 sm:p-8 space-y-2.5">
        <p className="uv-spec-label text-[#0F766E] dark:text-[#2DD4BF]">
          Contact Us
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0B1120] dark:text-white leading-[1.06]">
          Contact UVORA
        </h1>
        <p className="text-sm sm:text-base text-[#46536B] dark:text-[#94A3B8] max-w-2xl">
          Send a general enquiry, technical support question, partnership message, copyright concern, or privacy request. Submitted securely via{' '}
          <code className="font-mono text-xs">/api/contact</code> to UVORA’s private inbox when database storage is enabled.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 rounded-[16px] surface-flat p-5 sm:p-6">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Honeypot — hidden from real visitors & assistive tech */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="uvora-contact-website">Website</label>
              <input
                id="uvora-contact-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="uvora-contact-name"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Name <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <input
                  id="uvora-contact-name"
                  name="name"
                  type="text"
                  maxLength={120}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full min-h-[44px] px-3.5 rounded-[8px] bg-[#F6F7F9] dark:bg-[#090B10] border border-slate-300 dark:border-white/15 text-base sm:text-sm text-[#0F141E] dark:text-[#F4F6F9] focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="uvora-contact-email"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Reply Email <span className="text-[#C23B2B] dark:text-[#FB8072]">*</span>
                </label>
                <input
                  id="uvora-contact-email"
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'uvora-contact-email-error' : undefined}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: '' }));
                    }
                  }}
                  placeholder="you@domain.com"
                  className="w-full min-h-[44px] px-3.5 rounded-[8px] bg-[#F6F7F9] dark:bg-[#090B10] border border-slate-300 dark:border-white/15 text-base sm:text-sm text-[#0F141E] dark:text-[#F4F6F9] focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF]"
                />
                {fieldErrors.email && (
                  <p id="uvora-contact-email-error" className="text-xs text-[#C23B2B] dark:text-[#FB8072]" role="alert">
                    {fieldErrors.email}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="uvora-contact-category"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Enquiry Category <span className="text-[#C23B2B] dark:text-[#FB8072]">*</span>
                </label>
                <select
                  id="uvora-contact-category"
                  name="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ContactCategory)}
                  className="w-full min-h-[44px] px-3.5 rounded-[8px] bg-[#F6F7F9] dark:bg-[#090B10] border border-slate-300 dark:border-white/15 text-base sm:text-sm text-[#0F141E] dark:text-[#F4F6F9] focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF]"
                >
                  {CONTACT_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-white dark:bg-[#11151E]">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="uvora-contact-subject"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Subject <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <input
                  id="uvora-contact-subject"
                  name="subject"
                  type="text"
                  maxLength={140}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Short topic line"
                  className="w-full min-h-[44px] px-3.5 rounded-[8px] bg-[#F6F7F9] dark:bg-[#090B10] border border-slate-300 dark:border-white/15 text-base sm:text-sm text-[#0F141E] dark:text-[#F4F6F9] focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="uvora-contact-message"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Message <span className="text-[#C23B2B] dark:text-[#FB8072]">*</span>
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {message.length} / 4000
                </span>
              </div>
              <textarea
                id="uvora-contact-message"
                name="message"
                rows={6}
                required
                maxLength={4000}
                aria-invalid={Boolean(fieldErrors.message)}
                aria-describedby={fieldErrors.message ? 'uvora-contact-message-error' : undefined}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (fieldErrors.message) {
                    setFieldErrors((prev) => ({ ...prev, message: '' }));
                  }
                }}
                placeholder="Write your enquiry clearly. Do not include passwords, API keys, or sensitive personal documents."
                className="w-full p-3.5 rounded-[8px] bg-[#F6F7F9] dark:bg-[#090B10] border border-slate-300 dark:border-white/15 text-base sm:text-sm text-[#0F141E] dark:text-[#F4F6F9] focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF]"
              />
              {fieldErrors.message && (
                <p id="uvora-contact-message-error" className="text-xs text-[#C23B2B] dark:text-[#FB8072]" role="alert">
                  {fieldErrors.message}
                </p>
              )}
            </div>

            {/* Truthful Submission Status Region */}
            <div aria-live="polite" className="space-y-2">
              {!outcome && !submitting && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Status: Ready to submit.
                </p>
              )}
              {submitting && (
                <div className="rounded-[10px] border border-slate-300 dark:border-white/15 bg-white/60 dark:bg-white/[0.04] px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  <span>Submitting securely to /api/contact…</span>
                </div>
              )}
              {outcome?.status === 'accepted' && (
                <div
                  role="status"
                  className="rounded-[10px] border border-[#0F766E]/35 dark:border-[#2DD4BF]/35 bg-[#0F766E]/[0.07] dark:bg-[#2DD4BF]/[0.08] p-4 space-y-1 text-xs text-[#0B3D38] dark:text-[#CCFBF1]"
                >
                  <p className="font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {outcome.stored
                        ? outcome.notificationStatus === 'failed'
                          ? 'Enquiry saved (optional email notification failed)'
                          : 'Enquiry saved'
                        : `Accepted by delivery service${outcome.provider ? ` (${outcome.provider})` : ''}`}
                      {outcome.duplicate ? ' — duplicate prevented' : ''}
                    </span>
                  </p>
                  <p>
                    Reference ID: <code className="font-mono">{outcome.requestId}</code>.{' '}
                    {outcome.note}
                  </p>
                </div>
              )}
              {outcome?.status === 'storage_unavailable' && (
                <div
                  role="alert"
                  className="rounded-[10px] border border-[#B45309]/35 dark:border-[#FBBF24]/35 bg-[#B45309]/[0.06] dark:bg-[#FBBF24]/[0.07] p-4 space-y-1.5 text-xs text-[#78350F] dark:text-[#FDE68A]"
                >
                  <p className="font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Submission storage unavailable</span>
                  </p>
                  <p>{outcome.message}</p>
                </div>
              )}
              {outcome?.status === 'unconfigured' && (
                <div
                  role="status"
                  className="rounded-[10px] border border-[#B45309]/35 dark:border-[#FBBF24]/35 bg-[#B45309]/[0.06] dark:bg-[#FBBF24]/[0.07] p-4 space-y-1.5 text-xs text-[#78350F] dark:text-[#FDE68A]"
                >
                  <p className="font-semibold flex items-center gap-2">
                    <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Submission API unavailable on this host</span>
                  </p>
                  <p>{outcome.message}</p>
                </div>
              )}
              {(outcome?.status === 'validation_error' ||
                outcome?.status === 'rate_limited' ||
                outcome?.status === 'failed') && (
                <div
                  role="alert"
                  className="rounded-[10px] border border-[#C23B2B]/35 bg-[#C23B2B]/10 p-4 space-y-1 text-xs text-[#7F1D1D] dark:text-[#FECACA]"
                >
                  <p className="font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {outcome.status === 'rate_limited'
                        ? 'Rate limited'
                        : outcome.status === 'validation_error'
                          ? 'Validation error'
                          : 'Submission failed'}
                    </span>
                  </p>
                  <p>{outcome.message}</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Button type="submit" variant="primary" size="md" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Sending…</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>Send Enquiry</span>
                  </>
                )}
              </Button>
              <Button type="button" variant="secondary" size="md" onClick={handleCopy}>
                {copyStatus === 'copied' ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy Draft</span>
                  </>
                )}
              </Button>
              <Button type="button" variant="secondary" size="md" onClick={handleDownload}>
                {downloadDone ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Saved .txt</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Download .txt</span>
                  </>
                )}
              </Button>
              <Button type="button" variant="ghost" size="md" onClick={handleReset}>
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Clear</span>
              </Button>
            </div>

            {copyStatus === 'failed' && (
              <p
                role="alert"
                className="text-xs text-[#92400E] dark:text-[#FBBF24]"
              >
                Clipboard access was blocked. Use Download .txt to save a copy of your enquiry.
              </p>
            )}
          </form>
        </section>

        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-[16px] surface-flat p-5 space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <h2 className="font-display text-sm font-bold text-[#0F141E] dark:text-[#F4F6F9] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
              <span>Privacy &amp; Security</span>
            </h2>
            <p>
              Only the fields you type above (plus the originating page path) are sent to{' '}
              <code className="font-mono">/api/contact</code>. File Studio documents, filenames, and passwords are never attached or collected.
            </p>
            <p>
              On deployed Cloudflare Pages with the required <code className="font-mono">UVORA_DB</code> database bound, your message is saved in UVORA’s private Cloudflare D1 database (and may optionally trigger a plain-text email notification if enabled). There is no email-only fallback if database storage is unavailable. No credentials live in browser code.
            </p>
            <p>
              Contact submissions are kept in Cloudflare D1 for a{' '}
              <strong className="text-[#0F141E] dark:text-[#F4F6F9]">
                minimum of 28 days after an issue is marked solved
              </strong>
              . This is a minimum commitment, not an automatic deletion date — automatic deletion is
              disabled, and legal holds or legal requirements continue to apply. On static or local
              preview environments without serverless API support, use Copy Draft or Download .txt
              to save your enquiry.
            </p>
            <p>
              Direct email:{' '}
              <a
                href="mailto:uvora.contact@gmail.com"
                className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] underline underline-offset-4"
              >
                uvora.contact@gmail.com
              </a>{' '}
              (for general support, privacy, grievance, copyright, and takedown requests). Direct
              email is separate from optional outbound server notifications triggered by this form.
            </p>
            <Link
              to="/privacy"
              className="inline-block font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline underline-offset-4"
            >
              Read Privacy Policy →
            </Link>
          </div>

          <div className="rounded-[16px] surface-flat p-5 space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <h2 className="font-display text-sm font-bold text-[#0F141E] dark:text-[#F4F6F9] flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#6D28D9] dark:text-[#A78BFA]" aria-hidden="true" />
              <span>Reporting a Bug or Tool Idea?</span>
            </h2>
            <p>
              Use the dedicated Feedback form to include route context, reproduction steps, and optional minimal browser details.
            </p>
            <Link
              to="/feedback"
              className="inline-block font-semibold text-[#6D28D9] dark:text-[#A78BFA] hover:underline underline-offset-4"
            >
              Open Feedback Form →
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
