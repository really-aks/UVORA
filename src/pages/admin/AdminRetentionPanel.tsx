import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  deleteAdminSubmission,
  fetchAdminDeletionEvents,
  fetchAdminGovernanceEvents,
  fetchAdminRetentionCandidates,
  fetchAdminRetentionRuns,
  fetchAdminRetentionSummary,
  patchAdminSubmissionHold,
  revokeAllAdminSessions,
} from '../../lib/admin/adminApi';
import {
  formatAdminTimestamp,
  getCandidateLifecycleNote,
  getEligibilityExplanation,
  getManualDeletionStatus,
  getProtectionSummary,
  isRecordDeletionBlocked,
} from '../../lib/admin/adminRetentionHelpers';
import {
  ADMIN_CATEGORY_LABELS,
  type AdminCleanupRunSummary,
  type AdminDeletionEvent,
  type AdminDeletionReason,
  type AdminGovernanceEvent,
  type AdminRetentionCandidate,
  type AdminRetentionSummary,
  type AdminSubmissionType,
} from '../../lib/admin/adminTypes';
import {
  AdminDeleteDialog,
  AdminHoldDialog,
  AdminRevokeSessionsDialog,
} from './AdminGovernanceDialogs';

interface AdminRetentionPanelProps {
  onUnauthorized: () => void;
  onSessionsRevoked?: (revokedCount: number) => void;
}

export function AdminRetentionPanel({
  onUnauthorized,
  onSessionsRevoked,
}: AdminRetentionPanelProps) {
  const [summary, setSummary] = useState<AdminRetentionSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState<'all' | AdminSubmissionType>('all');
  const [candidates, setCandidates] = useState<AdminRetentionCandidate[]>([]);
  const [candCursor, setCandCursor] = useState<string | null>(null);
  const [candLoading, setCandLoading] = useState(true);
  const [candLoadingMore, setCandLoadingMore] = useState(false);
  const [candError, setCandError] = useState<string | null>(null);

  const [runs, setRuns] = useState<AdminCleanupRunSummary[]>([]);
  const [runsCursor, setRunsCursor] = useState<string | null>(null);
  const [runsLoading, setRunsLoading] = useState(true);
  const [runsLoadingMore, setRunsLoadingMore] = useState(false);
  const [runsError, setRunsError] = useState<string | null>(null);

  const [deletions, setDeletions] = useState<AdminDeletionEvent[]>([]);
  const [deletionsCursor, setDeletionsCursor] = useState<string | null>(null);
  const [deletionsLoading, setDeletionsLoading] = useState(true);
  const [deletionsLoadingMore, setDeletionsLoadingMore] = useState(false);
  const [deletionsError, setDeletionsError] = useState<string | null>(null);

  const [governanceEvents, setGovernanceEvents] = useState<AdminGovernanceEvent[]>([]);
  const [govCursor, setGovCursor] = useState<string | null>(null);
  const [govLoading, setGovLoading] = useState(true);
  const [govLoadingMore, setGovLoadingMore] = useState(false);
  const [govError, setGovError] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [holdTarget, setHoldTarget] = useState<{
    candidate: AdminRetentionCandidate;
    mode: 'set' | 'release';
  } | null>(null);
  const [holdSubmitting, setHoldSubmitting] = useState(false);
  const [holdError, setHoldError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AdminRetentionCandidate | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [revokeOpen, setRevokeOpen] = useState(false);
  const [revokeSubmitting, setRevokeSubmitting] = useState(false);
  const [revokeError, setRevokeError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError(null);
    const result = await fetchAdminRetentionSummary();
    if (!result.ok) {
      if (result.status === 401) {
        onUnauthorized();
        return;
      }
      setSummaryError(result.message);
      setSummaryLoading(false);
      return;
    }
    setSummary(result.data);
    setSummaryLoading(false);
  }, [onUnauthorized]);

  const loadCandidates = useCallback(
    async (opts: { cursor?: string | null; append?: boolean } = {}) => {
      if (opts.append) setCandLoadingMore(true);
      else setCandLoading(true);
      setCandError(null);

      const result = await fetchAdminRetentionCandidates({
        type: typeFilter,
        limit: 20,
        cursor: opts.cursor ?? null,
      });
      if (!result.ok) {
        if (result.status === 401) {
          onUnauthorized();
          return;
        }
        setCandError(result.message);
        setCandLoading(false);
        setCandLoadingMore(false);
        return;
      }
      setCandCursor(result.data.nextCursor);
      setCandidates((prev) => (opts.append ? [...prev, ...result.data.items] : result.data.items));
      setCandLoading(false);
      setCandLoadingMore(false);
    },
    [typeFilter, onUnauthorized]
  );

  const loadRuns = useCallback(
    async (opts: { cursor?: string | null; append?: boolean } = {}) => {
      if (opts.append) setRunsLoadingMore(true);
      else setRunsLoading(true);
      setRunsError(null);

      const result = await fetchAdminRetentionRuns({
        limit: 10,
        cursor: opts.cursor ?? null,
      });
      if (!result.ok) {
        if (result.status === 401) {
          onUnauthorized();
          return;
        }
        setRunsError(result.message);
        setRunsLoading(false);
        setRunsLoadingMore(false);
        return;
      }
      setRunsCursor(result.data.nextCursor);
      setRuns((prev) => (opts.append ? [...prev, ...result.data.runs] : result.data.runs));
      setRunsLoading(false);
      setRunsLoadingMore(false);
    },
    [onUnauthorized]
  );

  const loadDeletions = useCallback(
    async (opts: { cursor?: string | null; append?: boolean } = {}) => {
      if (opts.append) setDeletionsLoadingMore(true);
      else setDeletionsLoading(true);
      setDeletionsError(null);

      const result = await fetchAdminDeletionEvents({
        limit: 10,
        cursor: opts.cursor ?? null,
      });
      if (!result.ok) {
        if (result.status === 401) {
          onUnauthorized();
          return;
        }
        setDeletionsError(result.message);
        setDeletionsLoading(false);
        setDeletionsLoadingMore(false);
        return;
      }
      setDeletionsCursor(result.data.nextCursor);
      setDeletions((prev) =>
        opts.append ? [...prev, ...result.data.events] : result.data.events
      );
      setDeletionsLoading(false);
      setDeletionsLoadingMore(false);
    },
    [onUnauthorized]
  );

  const loadGovernanceEvents = useCallback(
    async (opts: { cursor?: string | null; append?: boolean } = {}) => {
      if (opts.append) setGovLoadingMore(true);
      else setGovLoading(true);
      setGovError(null);

      const result = await fetchAdminGovernanceEvents({
        limit: 10,
        cursor: opts.cursor ?? null,
      });
      if (!result.ok) {
        if (result.status === 401) {
          onUnauthorized();
          return;
        }
        setGovError(result.message);
        setGovLoading(false);
        setGovLoadingMore(false);
        return;
      }
      setGovCursor(result.data.nextCursor);
      setGovernanceEvents((prev) =>
        opts.append ? [...prev, ...result.data.events] : result.data.events
      );
      setGovLoading(false);
      setGovLoadingMore(false);
    },
    [onUnauthorized]
  );

  useEffect(() => {
    void loadSummary();
    void loadRuns();
    void loadDeletions();
    void loadGovernanceEvents();
  }, [loadSummary, loadRuns, loadDeletions, loadGovernanceEvents]);

  useEffect(() => {
    void loadCandidates();
  }, [loadCandidates]);

  const refreshAll = useCallback(() => {
    void loadSummary();
    void loadCandidates();
    void loadRuns();
    void loadDeletions();
    void loadGovernanceEvents();
  }, [loadSummary, loadCandidates, loadRuns, loadDeletions, loadGovernanceEvents]);

  const handleConfirmRevokeAll = async () => {
    if (revokeSubmitting) return;
    setRevokeSubmitting(true);
    setRevokeError(null);

    const result = await revokeAllAdminSessions();
    if (!result.ok) {
      if (result.status === 401) {
        onUnauthorized();
        return;
      }
      setRevokeError(result.message);
      setRevokeSubmitting(false);
      return;
    }

    setRevokeSubmitting(false);
    setRevokeOpen(false);
    if (onSessionsRevoked) {
      onSessionsRevoked(result.data.revokedCount);
    } else {
      onUnauthorized();
    }
  };

  const handleConfirmHold = async (reason: string) => {
    if (!holdTarget || holdSubmitting) return;
    setHoldSubmitting(true);
    setHoldError(null);
    setFeedback(null);

    const held = holdTarget.mode === 'set';
    const result = await patchAdminSubmissionHold(holdTarget.candidate.id, held, reason);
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
    setHoldTarget(null);
    setFeedback({
      kind: 'ok',
      text: held
        ? `Legal hold placed on ${result.data.id}.`
        : result.data.protectedByCategory
          ? `Hold flag cleared on ${result.data.id}. Category protection remains active and no data was deleted.`
          : `Legal hold released on ${result.data.id}. No data was deleted.`,
    });
    void loadSummary();
    void loadCandidates();
    void loadGovernanceEvents();
  };

  const handleConfirmDelete = async (confirmId: string, reason: AdminDeletionReason) => {
    if (!deleteTarget || deleteSubmitting) return;
    setDeleteSubmitting(true);
    setDeleteError(null);
    setFeedback(null);

    const result = await deleteAdminSubmission(deleteTarget.id, confirmId, reason);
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
    setDeleteTarget(null);
    setFeedback({
      kind: 'ok',
      text: `Deleted ${result.data.id} permanently from the active database (${result.data.deletedNotes} note${result.data.deletedNotes === 1 ? '' : 's'} removed).`,
    });
    refreshAll();
  };

  const activeCount = summary ? summary.counts.byStatus.new + summary.counts.byStatus.reviewing : 0;
  const ineligibleCount = summary
    ? summary.retentionPolicyApproved
      ? 0
      : summary.counts.totalSubmissions
    : 0;

  return (
    <div className="space-y-6">
      {/* Policy Status Notice */}
      <div className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base sm:text-lg font-bold tracking-[-0.02em] text-[#0F141E] dark:text-white">
            Retention &amp; deletion governance
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
            Automatic deletion is <strong className="font-semibold text-[#0F141E] dark:text-slate-200">disabled</strong> and automated retention schedules are <strong className="font-semibold text-[#0F141E] dark:text-slate-200">not approved</strong>. Contact and Feedback submissions cannot be manually deleted until at least <strong className="font-semibold text-[#0F141E] dark:text-slate-200">28 days after being marked solved</strong> (a minimum floor, not an automatic deletion date). Archiving a record never deletes it.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshAll}
          disabled={summaryLoading || candLoading || runsLoading || deletionsLoading || govLoading}
          className="min-h-[44px] sm:min-h-[38px] px-3.5 rounded-[8px] border border-slate-200 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${
              summaryLoading || candLoading || runsLoading || deletionsLoading || govLoading
                ? 'animate-spin'
                : ''
            }`}
            aria-hidden="true"
          />
          <span>Refresh retention</span>
        </button>
      </div>

      {/* Action Feedback */}
      <div aria-live="polite">
        {feedback && (
          <div
            role={feedback.kind === 'err' ? 'alert' : 'status'}
            className={`rounded-[10px] border px-4 py-3 text-xs flex items-start gap-2.5 ${
              feedback.kind === 'err'
                ? 'border-[#C23B2B]/35 bg-[#C23B2B]/10 text-[#7F1D1D] dark:text-[#FECACA]'
                : 'border-[#0F766E]/35 bg-[#0F766E]/10 text-[#0B3D38] dark:border-[#2DD4BF]/35 dark:bg-[#2DD4BF]/10 dark:text-[#99F6E4]'
            }`}
          >
            {feedback.kind === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {/* A. Retention Overview */}
      <section
        aria-labelledby="retention-overview-heading"
        className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-baseline justify-between gap-2">
          <h3
            id="retention-overview-heading"
            className="font-display text-sm sm:text-base font-bold text-[#0F141E] dark:text-white"
          >
            Overview
          </h3>
          {summary && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              Generated {formatAdminTimestamp(summary.generatedAt)}
            </span>
          )}
        </div>

        {summaryLoading && (
          <div role="status" className="px-5 py-10 flex items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Loading retention summary…</span>
          </div>
        )}

        {!summaryLoading && summaryError && (
          <div role="alert" className="p-5 flex items-start gap-3 text-sm text-[#7F1D1D] dark:text-[#FECACA] bg-[#C23B2B]/10">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Unable to load retention summary</p>
              <p className="text-xs">{summaryError}</p>
            </div>
          </div>
        )}

        {!summaryLoading && !summaryError && summary && (
          <div className="divide-y divide-slate-200 dark:divide-white/10">
            <dl className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-white/10">
              <div className="p-4 sm:p-5">
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total submissions</dt>
                <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F141E] dark:text-white">
                  {summary.counts.totalSubmissions}
                </dd>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {summary.counts.byType.contact} contact · {summary.counts.byType.feedback} feedback
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Active (new / reviewing)</dt>
                <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F141E] dark:text-white">
                  {activeCount}
                </dd>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {summary.counts.byStatus.new} new · {summary.counts.byStatus.reviewing} reviewing
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Resolved</dt>
                <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F141E] dark:text-white">
                  {summary.counts.byStatus.resolved}
                </dd>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {summary.counts.withRetentionAnchor} with anchor
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Archived (not deleted)</dt>
                <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F141E] dark:text-white">
                  {summary.counts.byStatus.archived}
                </dd>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Stored in database
                </p>
              </div>
            </dl>

            <dl className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-white/10">
              <div className="p-4 sm:p-5">
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Legally protected</dt>
                <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#78350F] dark:text-[#FDE68A]">
                  {summary.counts.protectedByCategory}
                </dd>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Privacy &amp; copyright
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Active legal holds</dt>
                <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#78350F] dark:text-[#FDE68A]">
                  {summary.counts.legalHoldActive}
                </dd>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Deletion blocked
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Unknown lifecycle time</dt>
                <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F141E] dark:text-white">
                  {summary.counts.archivedWithoutResolution}
                </dd>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {summary.counts.missingRetentionAnchor} total missing anchor
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Ineligible for retention</dt>
                <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F141E] dark:text-white">
                  {ineligibleCount}
                </dd>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Policy unapproved
                </p>
              </div>
            </dl>

            {/* Explicit 4-concept distinction */}
            <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-600 dark:text-slate-400 bg-[#F8F9FB] dark:bg-[#090D14]">
              <div>
                <p className="font-semibold text-[#0F141E] dark:text-slate-200">Record status</p>
                <p className="mt-1 leading-relaxed">Workflow state (new, reviewing, resolved, archived). Archived records remain stored.</p>
              </div>
              <div>
                <p className="font-semibold text-[#0F141E] dark:text-slate-200">Legal protection</p>
                <p className="mt-1 leading-relaxed">Category protection or explicit legal hold blocks deletion regardless of status.</p>
              </div>
              <div>
                <p className="font-semibold text-[#0F141E] dark:text-slate-200">Retention eligibility</p>
                <p className="mt-1 leading-relaxed">Whether an approved policy would allow review. Currently none qualify.</p>
              </div>
              <div>
                <p className="font-semibold text-[#0F141E] dark:text-slate-200">Actual deletion</p>
                <p className="mt-1 leading-relaxed tabular-nums">
                  Only explicit manual deletion removes records ({summary.counts.deletionEventsCount} recorded audit event{summary.counts.deletionEventsCount === 1 ? '' : 's'}).
                </p>
              </div>
            </div>

            <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              <span>Notes: {summary.counts.totalNotes}</span>
              <span>Hold audit events: {summary.counts.governanceEventsCount}</span>
              <span>Cleanup runs: {summary.counts.cleanupRunsCount}</span>
              <span>
                Failed notifications: {summary.counts.failedNotificationsCount ?? 0}
              </span>
              <span>
                Sessions: {summary.sessionStats.total} ({summary.sessionStats.expired} expired · {summary.sessionStats.revoked} revoked)
              </span>
              <span>Login throttle rows: {summary.loginAttemptStats.total}</span>
            </div>
          </div>
        )}
      </section>

      {/* B. Retention Candidates (Minimal Non-PII Metadata Only) */}
      <section
        aria-labelledby="retention-candidates-heading"
        className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3
              id="retention-candidates-heading"
              className="font-display text-sm sm:text-base font-bold text-[#0F141E] dark:text-white"
            >
              Retention candidates
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Minimal metadata only — emails, messages, notes, and browser context are intentionally excluded. No bulk deletion is available.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="retention-type-filter" className="sr-only">
              Filter candidates by submission type
            </label>
            <select
              id="retention-type-filter"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | AdminSubmissionType)}
              className="min-h-[44px] sm:min-h-[36px] px-3 rounded-[8px] border border-slate-300 dark:border-white/15 bg-[#F8F9FB] dark:bg-[#090D14] text-base sm:text-xs font-medium text-[#0F141E] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF]"
            >
              <option value="all">All types</option>
              <option value="contact">Contact only</option>
              <option value="feedback">Feedback only</option>
            </select>
          </div>
        </div>

        {candLoading && (
          <div role="status" className="px-5 py-10 flex items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Loading candidates…</span>
          </div>
        )}

        {!candLoading && candError && (
          <div role="alert" className="p-5 flex items-start gap-3 text-sm text-[#7F1D1D] dark:text-[#FECACA] bg-[#C23B2B]/10">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Unable to load candidates</p>
              <p className="text-xs">{candError}</p>
            </div>
          </div>
        )}

        {!candLoading && !candError && candidates.length === 0 && (
          <div className="px-5 py-10 text-center space-y-1.5">
            <p className="font-display text-sm font-semibold text-[#0F141E] dark:text-white">
              No candidate records found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {typeFilter === 'all'
                ? 'Stored submissions will appear here with their lifecycle and retention eligibility status.'
                : 'No stored submissions match the selected type filter.'}
            </p>
          </div>
        )}

        {!candLoading && !candError && candidates.length > 0 && (
          <div className="divide-y divide-slate-200 dark:divide-white/10">
            {candidates.map((cand) => {
              const blocked = isRecordDeletionBlocked(cand);
              const manualStatus = getManualDeletionStatus(cand);
              const categoryLabel = ADMIN_CATEGORY_LABELS[cand.category] || cand.category;
              return (
                <article
                  key={cand.id}
                  className="p-4 sm:px-5 space-y-3 hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-mono text-[11px] font-semibold text-[#0F141E] dark:text-white break-all">
                          {cand.id}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="capitalize">{cand.type}</span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                        <span>{categoryLabel}</span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="capitalize font-medium text-[#0F141E] dark:text-slate-100">
                          Status: {cand.status}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="tabular-nums">{cand.noteCount} note{cand.noteCount === 1 ? '' : 's'}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span
                          className={
                            blocked
                              ? 'font-semibold text-[#78350F] dark:text-[#FDE68A]'
                              : 'text-slate-600 dark:text-slate-400'
                          }
                        >
                          {getProtectionSummary(cand)}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">/</span>
                        <span className="text-slate-700 dark:text-slate-300">
                          {cand.eligibility.eligible ? 'Eligible for review' : 'Ineligible'}:{' '}
                          {getEligibilityExplanation(cand.eligibility.reason)}
                        </span>
                      </div>

                      <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        <div>
                          <dt className="inline">Submitted: </dt>
                          <dd className="inline">{formatAdminTimestamp(cand.createdAt)}</dd>
                        </div>
                        <div>
                          <dt className="inline">Resolved: </dt>
                          <dd className="inline">{formatAdminTimestamp(cand.resolvedAt)}</dd>
                        </div>
                        <div>
                          <dt className="inline">Archived: </dt>
                          <dd className="inline">{formatAdminTimestamp(cand.archivedAt)}</dd>
                        </div>
                        <div>
                          <dt className="inline">Reopened: </dt>
                          <dd className="inline">{formatAdminTimestamp(cand.reopenedAt)}</dd>
                        </div>
                        <div>
                          <dt className="inline">Anchor: </dt>
                          <dd className="inline">{formatAdminTimestamp(cand.retentionAnchorAt)}</dd>
                        </div>
                        <div className="text-slate-600 dark:text-slate-300">
                          {getCandidateLifecycleNote(cand)}
                        </div>
                        {manualStatus.eligibleAt && (
                          <div className="text-slate-700 dark:text-slate-200 font-medium">
                            <dt className="inline">28d minimum met: </dt>
                            <dd className="inline">{formatAdminTimestamp(manualStatus.eligibleAt)}</dd>
                          </div>
                        )}
                      </dl>
                      {!manualStatus.canDelete && (
                        <p className="text-[11px] text-[#78350F] dark:text-[#FDE68A] leading-relaxed">
                          {manualStatus.explanation}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link
                        to={`/admin/submissions/${encodeURIComponent(cand.id)}`}
                        className="min-h-[44px] sm:min-h-[34px] px-3 rounded-[8px] border border-slate-200 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
                      >
                        Open
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setHoldError(null);
                          setHoldTarget({
                            candidate: cand,
                            mode: cand.legalHold ? 'release' : 'set',
                          });
                        }}
                        className="min-h-[44px] sm:min-h-[34px] px-3 rounded-[8px] border border-slate-200 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
                      >
                        <ShieldAlert className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
                        <span>{cand.legalHold ? 'Release hold' : 'Set hold'}</span>
                      </button>

                      {!manualStatus.canDelete ? (
                        <span className="text-[11px] font-medium text-[#78350F] dark:text-[#FDE68A] px-1 whitespace-nowrap">
                          {manualStatus.shortLabel}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget(cand);
                          }}
                          className="min-h-[44px] sm:min-h-[34px] px-3 rounded-[8px] border border-[#C23B2B]/35 bg-white dark:bg-transparent hover:bg-[#C23B2B]/10 text-xs font-semibold text-[#C23B2B] dark:text-[#FCA5A5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C23B2B]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!candLoading && !candError && candCursor && (
          <div className="px-4 py-4 border-t border-slate-200 dark:border-white/10 flex justify-center">
            <button
              type="button"
              disabled={candLoadingMore}
              onClick={() => void loadCandidates({ cursor: candCursor, append: true })}
              className="min-h-[44px] sm:min-h-[38px] px-5 rounded-[8px] border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              {candLoadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
              <span>{candLoadingMore ? 'Loading more…' : 'Load more candidates'}</span>
            </button>
          </div>
        )}
      </section>

      {/* C. Cleanup Run History */}
      <section
        aria-labelledby="retention-runs-heading"
        className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-white/10 space-y-0.5">
          <h3
            id="retention-runs-heading"
            className="font-display text-sm sm:text-base font-bold text-[#0F141E] dark:text-white"
          >
            Cleanup run history
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Dry-run logs inspect records without deleting anything. Scheduled Cron cleanup is not enabled.
          </p>
        </div>

        {runsLoading && (
          <div role="status" className="px-5 py-8 flex items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Loading cleanup history…</span>
          </div>
        )}

        {!runsLoading && runsError && (
          <div role="alert" className="p-5 flex items-start gap-3 text-sm text-[#7F1D1D] dark:text-[#FECACA] bg-[#C23B2B]/10">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Unable to load cleanup history</p>
              <p className="text-xs">{runsError}</p>
            </div>
          </div>
        )}

        {!runsLoading && !runsError && runs.length === 0 && (
          <div className="px-5 py-8 text-center space-y-1">
            <p className="font-display text-sm font-semibold text-[#0F141E] dark:text-white">
              No cleanup runs recorded
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No dry-run or live cleanup executions have been logged in this database.
            </p>
          </div>
        )}

        {!runsLoading && !runsError && runs.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F9FB] dark:bg-[#090D14] text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
                <tr>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Run</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Mode</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">Examined</th>
                  <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">Eligible</th>
                  <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">Deleted</th>
                  <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">Skipped</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10 tabular-nums">
                {runs.map((run) => (
                  <tr key={run.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                    <td className="py-3 px-4">
                      <p className="font-mono text-[11px] font-medium text-[#0F141E] dark:text-white whitespace-nowrap">
                        {run.id}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatAdminTimestamp(run.startedAt)}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-medium text-[#0F141E] dark:text-slate-200">
                      {run.mode === 'dry_run' ? 'Dry-run (no deletions)' : 'Live deletion'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {run.status.replace('_', ' ')}
                      {run.errorCode ? ` (${run.errorCode})` : ''}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">{run.examinedCount}</td>
                    <td className="py-3 px-4 text-right font-mono">{run.eligibleCount}</td>
                    <td className="py-3 px-4 text-right font-mono">
                      {run.deletedSubmissionsCount} / {run.deletedNotesCount} notes
                    </td>
                    <td className="py-3 px-4 text-right text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {run.skippedProtectedCount} protected · {run.skippedHeldCount} held · {run.skippedUnanchoredCount} unanchored
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!runsLoading && !runsError && runsCursor && (
          <div className="px-4 py-4 border-t border-slate-200 dark:border-white/10 flex justify-center">
            <button
              type="button"
              disabled={runsLoadingMore}
              onClick={() => void loadRuns({ cursor: runsCursor, append: true })}
              className="min-h-[44px] sm:min-h-[38px] px-5 rounded-[8px] border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              {runsLoadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
              <span>{runsLoadingMore ? 'Loading more…' : 'Load older runs'}</span>
            </button>
          </div>
        )}
      </section>

      {/* D. Deletion Audit Log (Non-PII) */}
      <section
        aria-labelledby="retention-deletions-heading"
        className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-white/10 space-y-0.5">
          <h3
            id="retention-deletions-heading"
            className="font-display text-sm sm:text-base font-bold text-[#0F141E] dark:text-white"
          >
            Deletion audit log
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Non-PII audit trail of permanent record deletions. Shows only hashed IDs, category, note count, reason code, source, and timestamp.
          </p>
        </div>

        {deletionsLoading && (
          <div role="status" className="px-5 py-8 flex items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Loading deletion audit log…</span>
          </div>
        )}

        {!deletionsLoading && deletionsError && (
          <div role="alert" className="p-5 flex items-start gap-3 text-sm text-[#7F1D1D] dark:text-[#FECACA] bg-[#C23B2B]/10">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Unable to load deletion audit log</p>
              <p className="text-xs">{deletionsError}</p>
            </div>
          </div>
        )}

        {!deletionsLoading && !deletionsError && deletions.length === 0 && (
          <div className="px-5 py-8 text-center space-y-1">
            <p className="font-display text-sm font-semibold text-[#0F141E] dark:text-white">
              No deletion events recorded
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No permanent deletions have been logged in this database.
            </p>
          </div>
        )}

        {!deletionsLoading && !deletionsError && deletions.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F9FB] dark:bg-[#090D14] text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
                <tr>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Timestamp</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Hashed ID</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Type / category</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Reason</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Source</th>
                  <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10 tabular-nums">
                {deletions.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                    <td className="py-3 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {formatAdminTimestamp(ev.deletedAt)}
                    </td>
                    <td
                      className="py-3 px-4 font-mono text-[11px] text-[#0F141E] dark:text-white whitespace-nowrap"
                      title={ev.submissionIdHash}
                    >
                      {ev.submissionIdHash.slice(0, 12)}…
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                      <span className="capitalize">{ev.submissionType}</span> ·{' '}
                      {ADMIN_CATEGORY_LABELS[ev.submissionCategory] || ev.submissionCategory}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      {ev.reason}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                      {ev.source === 'admin_manual' ? 'Manual admin' : 'Retention cleanup'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">{ev.deletedNoteCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!deletionsLoading && !deletionsError && deletionsCursor && (
          <div className="px-4 py-4 border-t border-slate-200 dark:border-white/10 flex justify-center">
            <button
              type="button"
              disabled={deletionsLoadingMore}
              onClick={() => void loadDeletions({ cursor: deletionsCursor, append: true })}
              className="min-h-[44px] sm:min-h-[38px] px-5 rounded-[8px] border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              {deletionsLoadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
              <span>{deletionsLoadingMore ? 'Loading more…' : 'Load older deletion events'}</span>
            </button>
          </div>
        )}
      </section>

      {/* E. Legal-Hold Governance Audit Log (Non-PII) */}
      <section
        aria-labelledby="retention-governance-heading"
        className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-white/10 space-y-0.5">
          <h3
            id="retention-governance-heading"
            className="font-display text-sm sm:text-base font-bold text-[#0F141E] dark:text-white"
          >
            Legal-hold audit log
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Non-PII audit trail of legal hold placements and releases. Shows only hashed IDs, category, action, sanitized hold reason, source, and timestamp.
          </p>
        </div>

        {govLoading && (
          <div role="status" className="px-5 py-8 flex items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Loading legal-hold audit log…</span>
          </div>
        )}

        {!govLoading && govError && (
          <div role="alert" className="p-5 flex items-start gap-3 text-sm text-[#7F1D1D] dark:text-[#FECACA] bg-[#C23B2B]/10">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Unable to load legal-hold audit log</p>
              <p className="text-xs">{govError}</p>
            </div>
          </div>
        )}

        {!govLoading && !govError && governanceEvents.length === 0 && (
          <div className="px-5 py-8 text-center space-y-1">
            <p className="font-display text-sm font-semibold text-[#0F141E] dark:text-white">
              No legal-hold events recorded
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Legal hold placements and releases will appear here once recorded.
            </p>
          </div>
        )}

        {!govLoading && !govError && governanceEvents.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F9FB] dark:bg-[#090D14] text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
                <tr>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Timestamp</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Hashed ID</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Type / category</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Action</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Source</th>
                  <th className="py-2.5 px-4 font-semibold">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10 tabular-nums">
                {governanceEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                    <td className="py-3 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {formatAdminTimestamp(ev.createdAt)}
                    </td>
                    <td
                      className="py-3 px-4 font-mono text-[11px] text-[#0F141E] dark:text-white whitespace-nowrap"
                      title={ev.submissionIdHash}
                    >
                      {ev.submissionIdHash.slice(0, 12)}…
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                      <span className="capitalize">{ev.submissionType}</span> ·{' '}
                      {ADMIN_CATEGORY_LABELS[ev.submissionCategory] || ev.submissionCategory}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-medium text-[#0F141E] dark:text-slate-200">
                      {ev.action === 'hold_set' ? 'Hold placed' : 'Hold released'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                      {ev.source === 'admin_manual' ? 'Manual admin' : 'System'}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 break-words max-w-[260px]">
                      {ev.reason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!govLoading && !govError && govCursor && (
          <div className="px-4 py-4 border-t border-slate-200 dark:border-white/10 flex justify-center">
            <button
              type="button"
              disabled={govLoadingMore}
              onClick={() => void loadGovernanceEvents({ cursor: govCursor, append: true })}
              className="min-h-[44px] sm:min-h-[38px] px-5 rounded-[8px] border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              {govLoadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
              <span>{govLoadingMore ? 'Loading more…' : 'Load older hold events'}</span>
            </button>
          </div>
        )}
      </section>

      {/* F. Session Security */}
      <section
        aria-labelledby="admin-session-security-heading"
        className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <h3
            id="admin-session-security-heading"
            className="font-display text-sm sm:text-base font-bold text-[#0F141E] dark:text-white"
          >
            Session security
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
            Immediately invalidate every active administrator cookie stored in Cloudflare D1 — including this browser. Use this if a device or session may be compromised, or immediately after rotating administrator secrets.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setRevokeError(null);
            setRevokeOpen(true);
          }}
          className="min-h-[44px] sm:min-h-[38px] px-4 rounded-[8px] border border-[#C23B2B]/40 bg-white dark:bg-transparent hover:bg-[#C23B2B]/10 text-xs font-semibold text-[#C23B2B] dark:text-[#FCA5A5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C23B2B]"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign out all devices</span>
        </button>
      </section>

      <AdminHoldDialog
        open={Boolean(holdTarget)}
        submissionId={holdTarget?.candidate.id ?? ''}
        mode={holdTarget?.mode ?? 'set'}
        protectedByCategory={holdTarget?.candidate.protectedByCategory ?? false}
        submitting={holdSubmitting}
        error={holdError}
        onCancel={() => {
          if (!holdSubmitting) setHoldTarget(null);
        }}
        onConfirm={(reason) => void handleConfirmHold(reason)}
      />

      {(() => {
        const targetManualStatus = deleteTarget ? getManualDeletionStatus(deleteTarget) : null;
        return (
          <AdminDeleteDialog
            open={Boolean(deleteTarget)}
            submissionId={deleteTarget?.id ?? ''}
            legalHold={deleteTarget?.legalHold ?? false}
            protectedByCategory={deleteTarget?.protectedByCategory ?? false}
            retentionLocked={Boolean(targetManualStatus?.blockedByRetention)}
            retentionEligibleAt={
              targetManualStatus?.eligibleAt
                ? formatAdminTimestamp(targetManualStatus.eligibleAt)
                : null
            }
            retentionMessage={targetManualStatus?.explanation ?? null}
            noteCount={deleteTarget?.noteCount ?? 0}
            submitting={deleteSubmitting}
            error={deleteError}
            onCancel={() => {
              if (!deleteSubmitting) setDeleteTarget(null);
            }}
            onConfirm={(confirmId, reason) => void handleConfirmDelete(confirmId, reason)}
          />
        );
      })()}

      <AdminRevokeSessionsDialog
        open={revokeOpen}
        submitting={revokeSubmitting}
        error={revokeError}
        onCancel={() => {
          if (!revokeSubmitting) setRevokeOpen(false);
        }}
        onConfirm={() => void handleConfirmRevokeAll()}
      />
    </div>
  );
}
