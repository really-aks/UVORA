import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Info,
  Loader2,
  RotateCcw,
  Send,
} from 'lucide-react';
import { type FormEvent, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '../components/ui/Button';
import { copyTextSafely } from '../lib/clipboard';
import {
  FEEDBACK_CATEGORY_OPTIONS,
  type FeedbackCategory,
  type SubmissionOutcome,
  collectSafeBrowserContext,
  createIdempotencyKey,
  submitFeedbackReport,
} from '../lib/contact/submissionClient';

const ROUTE_SUGGESTIONS = [
  '/',
  '/files',
  '/files/tools',
  '/discover',
  '/how-to',
  '/tech',
  '/explainers',
  '/spaces/tools/pdf-viewer',
  '/spaces/tools/pdf-organizer',
  '/spaces/tools/pdf-markup',
  '/spaces/tools/pdf-convert',
  '/spaces/tools/csv-tsv-viewer',
  '/spaces/tools/spreadsheet-viewer',
  '/spaces/tools/document-reader',
  '/spaces/tools/image-converter',
  '/spaces/tools/zip-archive-studio',
  '/spaces/tools/file-inspector-hash',
  '/help',
  '/settings',
];

export default function FeedbackPage() {
  const [searchParams] = useSearchParams();
  const initialRoute = searchParams.get('from') ?? '/';

  const [category, setCategory] = useState<FeedbackCategory>('bug_report');
  const [routePath, setRoutePath] = useState(initialRoute);
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [steps, setSteps] = useState('');
  const [replyEmail, setReplyEmail] = useState('');
  const [includeBrowserContext, setIncludeBrowserContext] = useState(true);
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [outcome, setOutcome] = useState<SubmissionOutcome | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [downloadDone, setDownloadDone] = useState(false);
  const idempotencyRef = useRef<string>(createIdempotencyKey('f'));

  const browserContext = useMemo(
    () => (includeBrowserContext ? collectSafeBrowserContext() : ''),
    [includeBrowserContext]
  );

  const categoryLabel =
    FEEDBACK_CATEGORY_OPTIONS.find((c) => c.value === category)?.label || 'General feedback';

  const formattedDraft = useMemo(() => {
    const lines: string[] = [
      '=== UVORA FEEDBACK REPORT ===',
      `Category: ${categoryLabel}`,
      `Page / Tool Route: ${routePath.trim() || '/'}`,
      `Summary: ${summary.trim() || '(Not provided yet)'}`,
      `Browser Context: ${browserContext || 'Omitted'}`,
      `Reply Email: ${replyEmail.trim() || 'Not provided'}`,
      '',
      'Details:',
      details.trim() || '(Not provided yet)',
    ];
    if (category === 'bug_report' && steps.trim()) {
      lines.push('', 'Steps to Reproduce:', steps.trim());
    }
    lines.push(
      '',
      'Privacy note: No uploaded file contents, filenames, document data, or passwords are collected.'
    );
    return lines.join('\n');
  }, [categoryLabel, category, routePath, summary, browserContext, replyEmail, details, steps]);

  const validateLocal = (): boolean => {
    const next: Record<string, string> = {};
    if (summary.trim().length < 3) {
      next.summary = 'Please enter a short summary (at least 3 characters).';
    }
    if (details.trim().length < 10) {
      next.message = 'Please include at least 10 characters of detail.';
    }
    if (replyEmail.trim() && !/^[^\s@<>()[\]\\,;:"']{1,64}@[A-Za-z0-9.-]{1,189}\.[A-Za-z]{2,24}$/.test(replyEmail.trim())) {
      next.replyEmail = 'Reply email looks invalid. Leave it blank or fix the address.';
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
      const result = await submitFeedbackReport({
        category,
        summary: summary.trim(),
        message: details.trim(),
        steps: category === 'bug_report' ? steps.trim() : '',
        replyEmail: replyEmail.trim(),
        routePath: routePath.trim().startsWith('/') ? routePath.trim() : '/',
        browserContext,
        submittedAt: new Date().toISOString(),
        website: honeypot,
        idempotencyKey: idempotencyRef.current,
      });
      setOutcome(result);
      if (result.status === 'validation_error') {
        setFieldErrors(result.fields);
      } else if (result.status === 'accepted') {
        idempotencyRef.current = createIdempotencyKey('f');
        setFieldErrors({});
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyDraft = async () => {
    const result = await copyTextSafely(formattedDraft);
    setCopyStatus(result.ok ? 'copied' : 'failed');
    if (result.ok) window.setTimeout(() => setCopyStatus('idle'), 2400);
  };

  const handleDownloadDraft = () => {
    const blob = new Blob([formattedDraft], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'uvora-feedback-report.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadDone(true);
    window.setTimeout(() => setDownloadDone(false), 2400);
  };

  const handleReset = () => {
    setSummary('');
    setDetails('');
    setSteps('');
    setReplyEmail('');
    setFieldErrors({});
    setOutcome(null);
    setCopyStatus('idle');
    setDownloadDone(false);
    idempotencyRef.current = createIdempotencyKey('f');
  };

  return (
    <div className="w-full max-w-4xl space-y-8 pb-14 uv-enter">
      <header className="rounded-[18px] surface-flat p-5 sm:p-8 space-y-2">
        <p className="uv-spec-label text-[#6D28D9] dark:text-[#A78BFA]">
          Feedback &amp; Issue Reports
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0B1120] dark:text-white leading-[1.06]">
          Feedback &amp; Bug Report
        </h1>
        <p className="text-sm sm:text-base text-[#46536B] dark:text-[#94A3B8] max-w-2xl">
          Share a bug report, feature suggestion, tool improvement, or UX note via{' '}
          <code className="font-mono text-xs">/api/feedback</code>, or copy/download the report locally as plain text. For general enquiries, copyright, or privacy requests, use{' '}
          <Link to="/contact" className="underline underline-offset-4 hover:text-[#0B1120] dark:hover:text-white">
            Contact Us
          </Link>
          .
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-[16px] surface-flat p-5 sm:p-6">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Honeypot */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="uvora-fb-website">Website</label>
              <input
                id="uvora-fb-website"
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
                  htmlFor="uvora-fb-category"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Feedback Category <span className="text-[#C23B2B] dark:text-[#FB8072]">*</span>
                </label>
                <select
                  id="uvora-fb-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
                  className="w-full min-h-[44px] px-3.5 rounded-[8px] bg-[#F6F7F9] dark:bg-[#090B10] border border-slate-300 dark:border-white/15 text-base sm:text-sm text-[#0F141E] dark:text-[#F4F6F9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9] dark:focus:ring-[#A78BFA]"
                >
                  {FEEDBACK_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-white dark:bg-[#11151E]">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="uvora-fb-route"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Page or Tool Route
                </label>
                <input
                  id="uvora-fb-route"
                  type="text"
                  list="uvora-route-suggestions"
                  value={routePath}
                  onChange={(e) => setRoutePath(e.target.value)}
                  placeholder="/files/tools"
                  className="w-full min-h-[44px] px-3.5 rounded-[8px] bg-[#F6F7F9] dark:bg-[#090B10] border border-slate-300 dark:border-white/15 text-base sm:text-sm font-mono text-[#0F141E] dark:text-[#F4F6F9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9] dark:focus:ring-[#A78BFA]"
                />
                <datalist id="uvora-route-suggestions">
                  {ROUTE_SUGGESTIONS.map((r) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="uvora-fb-summary"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Short Summary <span className="text-[#C23B2B] dark:text-[#FB8072]">*</span>
              </label>
              <input
                id="uvora-fb-summary"
                type="text"
                maxLength={140}
                aria-invalid={Boolean(fieldErrors.summary)}
                aria-describedby={fieldErrors.summary ? 'uvora-fb-summary-error' : undefined}
                value={summary}
                onChange={(e) => {
                  setSummary(e.target.value);
                  if (fieldErrors.summary) setFieldErrors((p) => ({ ...p, summary: '' }));
                }}
                placeholder={
                  category === 'bug_report'
                    ? 'e.g. PDF Organizer button disabled after reordering'
                    : 'e.g. Add keyboard shortcut to switch tools'
                }
                className="w-full min-h-[44px] px-3.5 rounded-[8px] bg-[#F6F7F9] dark:bg-[#090B10] border border-slate-300 dark:border-white/15 text-base sm:text-sm text-[#0F141E] dark:text-[#F4F6F9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9] dark:focus:ring-[#A78BFA]"
              />
              {fieldErrors.summary && (
                <p id="uvora-fb-summary-error" className="text-xs text-[#C23B2B] dark:text-[#FB8072]" role="alert">
                  {fieldErrors.summary}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="uvora-fb-details"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  {category === 'bug_report' ? 'What happened vs. what you expected' : 'Details'}{' '}
                  <span className="text-[#C23B2B] dark:text-[#FB8072]">*</span>
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {details.length} / 4000
                </span>
              </div>
              <textarea
                id="uvora-fb-details"
                rows={4}
                maxLength={4000}
                aria-invalid={Boolean(fieldErrors.message)}
                aria-describedby={fieldErrors.message ? 'uvora-fb-details-error' : undefined}
                value={details}
                onChange={(e) => {
                  setDetails(e.target.value);
                  if (fieldErrors.message) setFieldErrors((p) => ({ ...p, message: '' }));
                }}
                placeholder="Describe the issue or suggestion without pasting file contents, passwords, or private data."
                className="w-full p-3.5 rounded-[8px] bg-[#F6F7F9] dark:bg-[#090B10] border border-slate-300 dark:border-white/15 text-base sm:text-sm text-[#0F141E] dark:text-[#F4F6F9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9] dark:focus:ring-[#A78BFA]"
              />
              {fieldErrors.message && (
                <p id="uvora-fb-details-error" className="text-xs text-[#C23B2B] dark:text-[#FB8072]" role="alert">
                  {fieldErrors.message}
                </p>
              )}
            </div>

            {category === 'bug_report' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="uvora-fb-steps"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Steps to Reproduce <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <textarea
                  id="uvora-fb-steps"
                  rows={3}
                  maxLength={2000}
                  value={steps}
                  onChange={(e) => setSteps(e.target.value)}
                  placeholder={'1. Open ...\n2. Select ...\n3. Observe ...'}
                  className="w-full p-3.5 rounded-[8px] bg-[#F6F7F9] dark:bg-[#090B10] border border-slate-300 dark:border-white/15 text-base sm:text-sm text-[#0F141E] dark:text-[#F4F6F9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9] dark:focus:ring-[#A78BFA]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="uvora-fb-email"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Reply Email <span className="font-normal text-slate-500">(optional — only if you want a follow-up)</span>
              </label>
              <input
                id="uvora-fb-email"
                type="email"
                maxLength={254}
                autoComplete="email"
                aria-invalid={Boolean(fieldErrors.replyEmail)}
                aria-describedby={fieldErrors.replyEmail ? 'uvora-fb-email-error' : undefined}
                value={replyEmail}
                onChange={(e) => {
                  setReplyEmail(e.target.value);
                  if (fieldErrors.replyEmail) setFieldErrors((p) => ({ ...p, replyEmail: '' }));
                }}
                placeholder="you@domain.com"
                className="w-full min-h-[44px] px-3.5 rounded-[8px] bg-[#F6F7F9] dark:bg-[#090B10] border border-slate-300 dark:border-white/15 text-base sm:text-sm text-[#0F141E] dark:text-[#F4F6F9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9] dark:focus:ring-[#A78BFA]"
              />
              {fieldErrors.replyEmail && (
                <p id="uvora-fb-email-error" className="text-xs text-[#C23B2B] dark:text-[#FB8072]" role="alert">
                  {fieldErrors.replyEmail}
                </p>
              )}
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeBrowserContext}
                onChange={(e) => setIncludeBrowserContext(e.target.checked)}
                className="mt-0.5 rounded border-slate-400"
              />
              <span>
                Include minimal browser context ({collectSafeBrowserContext()}). Never includes filenames, file contents, passwords, or browsing history.
              </span>
            </label>

            {/* Truthful Status Region */}
            <div aria-live="polite" className="space-y-2">
              {!outcome && !submitting && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Status: Ready to submit.
                </p>
              )}
              {submitting && (
                <div className="rounded-[10px] border border-slate-300 dark:border-white/15 bg-white/60 dark:bg-white/[0.04] px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  <span>Submitting securely to /api/feedback…</span>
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
                          ? 'Feedback saved (optional email notification failed)'
                          : 'Feedback saved'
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
                    <span>Submit Feedback</span>
                  </>
                )}
              </Button>
              <Button type="button" variant="secondary" size="md" onClick={handleCopyDraft}>
                {copyStatus === 'copied' ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Draft Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy Draft</span>
                  </>
                )}
              </Button>
              <Button type="button" variant="secondary" size="md" onClick={handleDownloadDraft}>
                {downloadDone ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Downloaded .txt</span>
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
                <span>Reset</span>
              </Button>
            </div>

            {copyStatus === 'failed' && (
              <p role="alert" className="text-xs text-[#92400E] dark:text-[#FBBF24]">
                Clipboard access was blocked. Copy from the preview panel or use Download .txt.
              </p>
            )}
          </form>
        </section>

        <aside className="lg:col-span-5 space-y-3 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-[16px] surface-flat p-5 space-y-2.5">
            <h2 className="uv-spec-label text-[#525D70] dark:text-[#94A3B8]">
              Plain-Text Report Preview
            </h2>
            <textarea
              readOnly
              aria-label="Formatted feedback draft preview"
              rows={15}
              value={formattedDraft}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full p-3.5 rounded-[12px] bg-white/55 dark:bg-[#05070C]/60 border border-[#0B1120]/10 dark:border-white/10 font-mono text-xs text-[#0B1120] dark:text-[#E2E8F0] leading-relaxed"
            />
          </div>

          <div className="rounded-[16px] surface-flat p-5 space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <h2 className="font-display text-sm font-bold text-[#0F141E] dark:text-[#F4F6F9]">
              Privacy &amp; Data Handling
            </h2>
            <p>
              Only the fields you enter above (plus the optional minimal browser context if left checked) are sent to{' '}
              <code className="font-mono">/api/feedback</code>. Uploaded file contents, filenames, document data, and passwords are never collected.
            </p>
            <p>
              On deployed Cloudflare Pages, <code className="font-mono">UVORA_DB</code> (Cloudflare D1) storage is required — there is no email-only fallback if storage is unavailable. If optional server email notifications are enabled separately and fail, a saved report remains stored in D1. Feedback submissions are kept for a <strong className="text-[#0F141E] dark:text-[#F4F6F9]">minimum of 28 days after an issue is marked solved</strong>; this is not an automatic deletion date, and automatic deletion remains disabled (legal holds and applicable legal requirements continue to apply).
            </p>
            <p>
              On static or local preview environments without serverless API support, use Copy Draft or Download .txt to save your report, or email{' '}
              <a
                href="mailto:uvora.contact@gmail.com"
                className="font-semibold text-[#6D28D9] dark:text-[#A78BFA] underline underline-offset-4"
              >
                uvora.contact@gmail.com
              </a>
              .
            </p>
            <Link
              to="/privacy"
              className="inline-block font-semibold text-[#6D28D9] dark:text-[#A78BFA] hover:underline underline-offset-4"
            >
              Read Privacy Policy →
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
