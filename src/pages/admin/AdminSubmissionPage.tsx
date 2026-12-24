import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, ShieldAlert, StickyNote, Trash2 } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  deleteAdminSubmission,
  fetchAdminSubmissionDetail,
  patchAdminSubmissionHold,
  patchAdminSubmissionStatus,
  postAdminSubmissionNote,
} from '../../lib/admin/adminApi';
import {
  formatAdminTimestamp,
  getManualDeletionStatus,
  getProtectionSummary,
  isRecordDeletionBlocked,
} from '../../lib/admin/adminRetentionHelpers';
import {
  ADMIN_CATEGORY_LABELS,
  ADMIN_STATUS_OPTIONS,
  type AdminDeletionReason,
  type AdminSubmissionDetail,
  type AdminSubmissionStatus,
} from '../../lib/admin/adminTypes';
import { AdminDeleteDialog, AdminHoldDialog } from './AdminGovernanceDialogs';

interface AdminSubmissionPageProps {
  submissionId: string;
  onUnauthorized: () => void;
}

const MAX_NOTE_LENGTH = 4000;

function formatLocalDate(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatNotificationLabel(detail: AdminSubmissionDetail): string {
  if (detail.notificationStatus === 'accepted') {
    return detail.notificationProvider
      ? `Accepted by ${detail.notificationProvider} (inbox placement depends on provider filtering)`
      : 'Accepted by email provider (inbox placement depends on provider filtering)';
  }
  if (detail.notificationStatus === 'failed') {
    return 'Email notification failed — submission is safely stored in D1';
  }
  return 'No email notification configured (saved in D1 only)';
}

export function AdminSubmissionPage({
  submissionId,
  onUnauthorized,
}: AdminSubmissionPageProps) {
  const navigate = useNavigate();
  const [detail, setDetail] = useState<AdminSubmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [savingStatus, setSavingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );

  const [noteInput, setNoteInput] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteFeedback, setNoteFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );

  const [holdDialogOpen, setHoldDialogOpen] = useState(false);
  const [holdSubmitting, setHoldSubmitting] = useState(false);
  const [holdError, setHoldError] = useState<string | null>(null);
  const [holdFeedback, setHoldFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchAdminSubmissionDetail(submissionId);
    if (!result.ok) {
      if (result.status === 401) {
        onUnauthorized();
        return;
      }
      setError(result.message);
      setLoading(false);
      return;
    }
    setDetail(result.data.submission);
    setLoading(false);
  }, [submissionId, onUnauthorized]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleStatusChange = async (nextStatus: AdminSubmissionStatus) => {
    if (!detail || savingStatus || nextStatus === detail.status) return;
    setSavingStatus(true);
    setStatusFeedback(null);
    const result = await patchAdminSubmissionStatus(detail.id, nextStatus);
    if (!result.ok) {
      if (result.status === 401) {
        onUnauthorized();
        return;
      }
      setStatusFeedback({ kind: 'err', text: result.message });
      setSavingStatus(false);
      return;
    }
    setDetail((prev) =>
      prev
        ? {
            ...prev,
            status: result.data.status,
            updatedAt: result.data.updatedAt,
            resolvedAt: result.data.resolvedAt,
            archivedAt: result.data.archivedAt,
            reopenedAt: result.data.reopenedAt,
            retentionAnchorAt: result.data.retentionAnchorAt,
          }
        : prev
    );
    setStatusFeedback({ kind: 'ok', text: `Status updated to ${result.data.status}.` });
    setSavingStatus(false);
  };

  const handleConfirmHold = async (reason: string) => {
    if (!detail || holdSubmitting) return;
    setHoldSubmitting(true);
    setHoldError(null);
    setHoldFeedback(null);
    const nextHeld = !detail.legalHold;
    const result = await patchAdminSubmissionHold(detail.id, nextHeld, reason);
    if (!result.ok) {
      if (result.status === 401) {
        onUnauthorized();
        return;
      }
      setHoldError(result.message);
      setHoldSubmitting(false);
      return;
    }
    setHoldSubmitting(false);
    setHoldDialogOpen(false);
    setHoldFeedback({
      kind: 'ok',
      text: nextHeld
        ? 'Legal hold placed.'
        : result.data.protectedByCategory
          ? 'Hold flag cleared. Category protection remains active and no data was deleted.'
          : 'Legal hold released. No data was deleted.',
    });
    await loadDetail();
  };

  const handleConfirmDelete = async (confirmId: string, reason: AdminDeletionReason) => {
    if (!detail || deleteSubmitting) return;
    setDeleteSubmitting(true);
    setDeleteError(null);
    const result = await deleteAdminSubmission(detail.id, confirmId, reason);
    if (!result.ok) {
      if (result.status === 401) {
        onUnauthorized();
        return;
      }
      setDeleteError(result.message);
      setDeleteSubmitting(false);
      return;
    }
    setDeleteSubmitting(false);
    setDeleteDialogOpen(false);
    navigate('/admin', { replace: true });
  };

  const handleAddNote = async (event: FormEvent) => {
    event.preventDefault();
    if (!detail || savingNote) return;
    setNoteFeedback(null);
    const trimmed = noteInput.trim();
    if (!trimmed) {
      setNoteFeedback({ kind: 'err', text: 'Write a private note before saving.' });
      return;
    }

    setSavingNote(true);
    const result = await postAdminSubmissionNote(detail.id, trimmed);
    if (!result.ok) {
      if (result.status === 401) {
        onUnauthorized();
        return;
      }
      setNoteFeedback({ kind: 'err', text: result.message });
      setSavingNote(false);
      return;
    }
    setDetail((prev) =>
      prev
        ? {
            ...prev,
            updatedAt: result.data.note.createdAt,
            notes: [...prev.notes, result.data.note],
          }
        : prev
    );
    setNoteInput('');
    setNoteFeedback({ kind: 'ok', text: 'Private note saved.' });
    setSavingNote(false);
  };

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/admin"
          className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0F766E] dark:hover:text-[#2DD4BF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF] rounded-[6px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to inbox</span>
        </Link>
      </div>

      {loading && (
        <div
          role="status"
          className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] px-5 py-12 flex items-center justify-center gap-2.5 text-sm text-slate-600 dark:text-slate-400"
        >
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          <span>Loading submission…</span>
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-[12px] border border-[#C23B2B]/35 bg-[#C23B2B]/10 p-5 flex items-start gap-3 text-sm text-[#7F1D1D] dark:text-[#FECACA]"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Submission unavailable</p>
            <p className="text-xs">{error}</p>
          </div>
        </div>
      )}

      {!loading && !error && detail && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Message Column */}
          <article className="lg:col-span-8 rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] p-5 sm:p-6 space-y-6">
            <header className="space-y-2 border-b border-slate-200 dark:border-white/10 pb-4">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0F766E] dark:text-[#2DD4BF]">
                <span>{detail.type}</span>
                <span aria-hidden="true">·</span>
                <span>{ADMIN_CATEGORY_LABELS[detail.category] || detail.category}</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#0F141E] dark:text-white break-words">
                {detail.subject || ADMIN_CATEGORY_LABELS[detail.category] || detail.category}
              </h1>
              <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 break-all">
                {detail.id}
              </p>
            </header>

            <section aria-labelledby="admin-msg-heading" className="space-y-2">
              <h2
                id="admin-msg-heading"
                className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400"
              >
                Message
              </h2>
              <div className="rounded-[10px] border border-slate-200 dark:border-white/10 bg-[#F8F9FB] dark:bg-[#090D14] p-4 text-sm text-[#0F141E] dark:text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
                {detail.message}
              </div>
            </section>

            {detail.steps && (
              <section aria-labelledby="admin-steps-heading" className="space-y-2">
                <h2
                  id="admin-steps-heading"
                  className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400"
                >
                  Steps to reproduce
                </h2>
                <div className="rounded-[10px] border border-slate-200 dark:border-white/10 bg-[#F8F9FB] dark:bg-[#090D14] p-4 text-sm text-[#0F141E] dark:text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
                  {detail.steps}
                </div>
              </section>
            )}

            {/* Private Administrator Notes */}
            <section
              aria-labelledby="admin-notes-heading"
              className="space-y-4 border-t border-slate-200 dark:border-white/10 pt-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="admin-notes-heading"
                  className="font-display text-base font-bold text-[#0F141E] dark:text-white inline-flex items-center gap-2"
                >
                  <StickyNote className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                  <span>Private notes</span>
                </h2>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Visible only in /admin
                </span>
              </div>

              {detail.notes.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No private notes yet.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {detail.notes.map((n) => (
                    <li
                      key={n.id}
                      className="rounded-[10px] border border-slate-200 dark:border-white/10 bg-[#F8F9FB] dark:bg-[#090D14] p-3.5 space-y-1.5"
                    >
                      <p className="text-sm text-[#0F141E] dark:text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
                        {n.note}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        <time dateTime={n.createdAt}>{formatLocalDate(n.createdAt)}</time>
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleAddNote} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="admin-note-textarea"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Add a private note
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {noteInput.length} / {MAX_NOTE_LENGTH}
                  </span>
                </div>
                <textarea
                  id="admin-note-textarea"
                  rows={3}
                  maxLength={MAX_NOTE_LENGTH}
                  value={noteInput}
                  onChange={(e) => {
                    setNoteInput(e.target.value);
                    if (noteFeedback) setNoteFeedback(null);
                  }}
                  placeholder="Record follow-up thoughts or resolution context…"
                  className="w-full p-3 rounded-[8px] border border-slate-300 dark:border-white/15 bg-[#F8F9FB] dark:bg-[#090D14] text-base sm:text-sm text-[#0F141E] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF]"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={savingNote}
                    className="min-h-[44px] sm:min-h-[38px] px-4 rounded-[8px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#042F2E] text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-55 cursor-pointer"
                  >
                    {savingNote && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                    <span>{savingNote ? 'Saving…' : 'Save note'}</span>
                  </button>

                  <div aria-live="polite">
                    {noteFeedback && (
                      <p
                        role={noteFeedback.kind === 'err' ? 'alert' : 'status'}
                        className={`text-xs inline-flex items-center gap-1.5 ${
                          noteFeedback.kind === 'err'
                            ? 'text-[#C23B2B] dark:text-[#FB8072]'
                            : 'text-[#0F766E] dark:text-[#2DD4BF]'
                        }`}
                      >
                        {noteFeedback.kind === 'ok' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{noteFeedback.text}</span>
                      </p>
                    )}
                  </div>
                </div>
              </form>
            </section>
          </article>

          {/* Metadata & Status Column */}
          <aside className="lg:col-span-4 space-y-4">
            <section
              aria-labelledby="admin-status-heading"
              className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] p-5 space-y-3"
            >
              <h2
                id="admin-status-heading"
                className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400"
              >
                Status
              </h2>
              <div className="space-y-2">
                <label htmlFor="admin-detail-status" className="sr-only">
                  Submission status
                </label>
                <select
                  id="admin-detail-status"
                  value={detail.status}
                  disabled={savingStatus}
                  onChange={(e) => void handleStatusChange(e.target.value as AdminSubmissionStatus)}
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-[8px] border border-slate-300 dark:border-white/15 bg-[#F8F9FB] dark:bg-[#090D14] text-base sm:text-sm font-medium text-[#0F141E] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF] disabled:opacity-55"
                >
                  {ADMIN_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div aria-live="polite" className="min-h-[18px]">
                  {savingStatus && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">Saving status…</p>
                  )}
                  {!savingStatus && statusFeedback && (
                    <p
                      role={statusFeedback.kind === 'err' ? 'alert' : 'status'}
                      className={`text-xs ${
                        statusFeedback.kind === 'err'
                          ? 'text-[#C23B2B] dark:text-[#FB8072]'
                          : 'text-[#0F766E] dark:text-[#2DD4BF]'
                      }`}
                    >
                      {statusFeedback.text}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section
              aria-labelledby="admin-meta-heading"
              className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] p-5 space-y-3"
            >
              <h2
                id="admin-meta-heading"
                className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400"
              >
                Details
              </h2>
              <dl className="space-y-3 text-xs">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Name</dt>
                  <dd className="font-medium text-[#0F141E] dark:text-slate-100 mt-0.5 break-words">
                    {detail.name || 'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Reply email</dt>
                  <dd className="font-medium text-[#0F141E] dark:text-slate-100 mt-0.5 break-all">
                    {detail.email || 'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Source page</dt>
                  <dd className="font-mono text-[11px] text-[#0F141E] dark:text-slate-100 mt-0.5 break-all">
                    {detail.sourcePath}
                  </dd>
                </div>
                {detail.browserContext && (
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">
                      Browser context (consented)
                    </dt>
                    <dd className="text-[#0F141E] dark:text-slate-100 mt-0.5 break-words">
                      {detail.browserContext}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Submitted</dt>
                  <dd className="text-[#0F141E] dark:text-slate-100 mt-0.5 tabular-nums">
                    <time dateTime={detail.createdAt}>{formatLocalDate(detail.createdAt)}</time>
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Last updated</dt>
                  <dd className="text-[#0F141E] dark:text-slate-100 mt-0.5 tabular-nums">
                    <time dateTime={detail.updatedAt}>{formatLocalDate(detail.updatedAt)}</time>
                  </dd>
                </div>
                {detail.resolvedAt && (
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Resolved</dt>
                    <dd className="text-[#0F141E] dark:text-slate-100 mt-0.5 tabular-nums">
                      <time dateTime={detail.resolvedAt}>{formatLocalDate(detail.resolvedAt)}</time>
                    </dd>
                  </div>
                )}
                {detail.archivedAt && (
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Archived (not deleted)</dt>
                    <dd className="text-[#0F141E] dark:text-slate-100 mt-0.5 tabular-nums">
                      <time dateTime={detail.archivedAt}>{formatLocalDate(detail.archivedAt)}</time>
                    </dd>
                  </div>
                )}
                {detail.reopenedAt && (
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Reopened</dt>
                    <dd className="text-[#0F141E] dark:text-slate-100 mt-0.5 tabular-nums">
                      <time dateTime={detail.reopenedAt}>{formatLocalDate(detail.reopenedAt)}</time>
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Retention anchor</dt>
                  <dd className="text-[#0F141E] dark:text-slate-100 mt-0.5 tabular-nums">
                    {detail.retentionAnchorAt ? formatLocalDate(detail.retentionAnchorAt) : 'Not set'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Email notification</dt>
                  <dd
                    className={`mt-0.5 ${
                      detail.notificationStatus === 'failed'
                        ? 'font-medium text-[#7F1D1D] dark:text-[#FECACA]'
                        : 'text-[#0F141E] dark:text-slate-100'
                    }`}
                  >
                    {formatNotificationLabel(detail)}
                  </dd>
                  {detail.notificationStatus === 'failed' && (
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Blind in-app retry is intentionally disabled because the email adapter has no
                      idempotency key or persisted provider message ID to prevent duplicates. Check
                      the provider dashboard logs before contacting the sender.
                    </p>
                  )}
                </div>
              </dl>
            </section>

            <section
              aria-labelledby="admin-hold-heading"
              className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] p-5 space-y-3"
            >
              <h2
                id="admin-hold-heading"
                className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400"
              >
                Legal protection &amp; hold
              </h2>
              <p
                className={`text-xs font-semibold ${
                  isRecordDeletionBlocked(detail)
                    ? 'text-[#78350F] dark:text-[#FDE68A]'
                    : 'text-[#0F141E] dark:text-slate-200'
                }`}
              >
                {getProtectionSummary(detail)}
              </p>
              {detail.holdReason && (
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Reason: {detail.holdReason}
                </p>
              )}
              {detail.holdSetAt && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Hold set: {formatLocalDate(detail.holdSetAt)}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setHoldError(null);
                  setHoldDialogOpen(true);
                }}
                className="w-full min-h-[44px] sm:min-h-[38px] px-3.5 rounded-[8px] border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
                <span>{detail.legalHold ? 'Release legal hold' : 'Set legal hold'}</span>
              </button>
              <div aria-live="polite">
                {holdFeedback && (
                  <p role={holdFeedback.kind === 'err' ? 'alert' : 'status'} className="text-xs text-[#0F766E] dark:text-[#2DD4BF]">
                    {holdFeedback.text}
                  </p>
                )}
              </div>
            </section>

            <section
              aria-labelledby="admin-delete-heading"
              className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] p-5 space-y-3"
            >
              <h2
                id="admin-delete-heading"
                className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400"
              >
                Permanent deletion
              </h2>
              {(() => {
                const manualStatus = getManualDeletionStatus(detail);
                if (!manualStatus.canDelete) {
                  return (
                    <p className="text-xs text-[#78350F] dark:text-[#FDE68A] leading-relaxed">
                      {manualStatus.explanation}
                    </p>
                  );
                }
                return (
                  <>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {manualStatus.explanation} Removes this submission and its private notes permanently from the active database.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteDialogOpen(true);
                      }}
                      className="w-full min-h-[44px] sm:min-h-[38px] px-3.5 rounded-[8px] border border-[#C23B2B]/35 bg-white dark:bg-transparent hover:bg-[#C23B2B]/10 text-xs font-semibold text-[#C23B2B] dark:text-[#FCA5A5] inline-flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C23B2B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete submission…</span>
                    </button>
                  </>
                );
              })()}
            </section>
          </aside>
        </div>
      )}

      {detail && (
        <>
          <AdminHoldDialog
            open={holdDialogOpen}
            submissionId={detail.id}
            mode={detail.legalHold ? 'release' : 'set'}
            protectedByCategory={detail.protectedByCategory}
            currentReason={detail.holdReason}
            submitting={holdSubmitting}
            error={holdError}
            onCancel={() => {
              if (!holdSubmitting) setHoldDialogOpen(false);
            }}
            onConfirm={(reason) => void handleConfirmHold(reason)}
          />

          {(() => {
            const manualStatus = getManualDeletionStatus(detail);
            return (
              <AdminDeleteDialog
                open={deleteDialogOpen}
                submissionId={detail.id}
                legalHold={detail.legalHold}
                protectedByCategory={detail.protectedByCategory}
                retentionLocked={manualStatus.blockedByRetention}
                retentionEligibleAt={
                  manualStatus.eligibleAt ? formatAdminTimestamp(manualStatus.eligibleAt) : null
                }
                retentionMessage={manualStatus.explanation}
                noteCount={detail.notes.length}
                submitting={deleteSubmitting}
                error={deleteError}
                onCancel={() => {
                  if (!deleteSubmitting) setDeleteDialogOpen(false);
                }}
                onConfirm={(confirmId, reason) => void handleConfirmDelete(confirmId, reason)}
              />
            );
          })()}
        </>
      )}
    </div>
  );
}
