import { AlertCircle, Loader2, LogOut, ShieldAlert, Trash2, X } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import {
  ADMIN_DELETION_REASON_OPTIONS,
  MAX_ADMIN_HOLD_REASON_LENGTH,
  isRecordDeletionBlocked,
  validateDeletionConfirmation,
  validateHoldReasonInput,
} from '../../lib/admin/adminRetentionHelpers';
import type { AdminDeletionReason } from '../../lib/admin/adminTypes';

export interface AdminHoldDialogProps {
  open: boolean;
  submissionId: string;
  mode: 'set' | 'release';
  protectedByCategory: boolean;
  currentReason?: string | null;
  submitting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

/**
 * Accessible dialog for placing or releasing an explicit legal hold on one submission.
 * Releasing a hold always requires explicit confirmation and never deletes the record.
 */
export function AdminHoldDialog({
  open,
  submissionId,
  mode,
  protectedByCategory,
  currentReason,
  submitting,
  error,
  onCancel,
  onConfirm,
}: AdminHoldDialogProps) {
  const [reason, setReason] = useState('');
  const [releaseConfirmed, setReleaseConfirmed] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    setReason('');
    setReleaseConfirmed(false);
    setLocalError(null);
    const id = window.setTimeout(() => reasonRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open, mode, submissionId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onCancel]);

  if (!open) return null;

  const isRelease = mode === 'release';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setLocalError(null);

    if (isRelease && !releaseConfirmed) {
      setLocalError('Confirm that you understand releasing this hold does not delete the record.');
      return;
    }

    const check = validateHoldReasonInput(reason);
    if (!check.ok) {
      setLocalError(check.error);
      return;
    }

    onConfirm(check.reason);
  };

  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      role="presentation"
      onClick={() => {
        if (!submitting) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-hold-dialog-title"
        aria-describedby="admin-hold-dialog-desc"
        className="w-full max-w-lg rounded-[12px] border border-slate-200 dark:border-white/15 bg-white dark:bg-[#101622] p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="admin-hold-dialog-title"
              className="font-display text-lg font-bold tracking-[-0.02em] text-[#0F141E] dark:text-white inline-flex items-center gap-2"
            >
              <ShieldAlert className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
              <span>{isRelease ? 'Release legal hold' : 'Set legal hold'}</span>
            </h2>
            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 break-all">
              {submissionId}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            aria-label="Close legal hold dialog"
            className="min-w-[40px] min-h-[40px] rounded-[8px] border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div id="admin-hold-dialog-desc" className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {isRelease ? (
            <p>
              Releasing a legal hold only clears the explicit hold flag and records a non-PII audit entry. It{' '}
              <strong className="font-semibold text-[#0F141E] dark:text-white">
                does not automatically delete
              </strong>{' '}
              this submission.
            </p>
          ) : (
            <p>
              Setting a legal hold blocks individual deletion and excludes this submission from any future retention cleanup until explicitly released.
            </p>
          )}
          {protectedByCategory && (
            <p className="text-[#78350F] dark:text-[#FDE68A] font-medium">
              This record is in a protected category (privacy or copyright). Even if the hold flag is cleared, deletion remains blocked.
            </p>
          )}
          {isRelease && currentReason && (
            <p className="text-slate-500 dark:text-slate-400">
              Current hold reason: <span className="text-[#0F141E] dark:text-slate-200">{currentReason}</span>
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="admin-hold-reason"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {isRelease ? 'Reason for releasing hold' : 'Reason for legal hold'}
              </label>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {reason.length} / {MAX_ADMIN_HOLD_REASON_LENGTH}
              </span>
            </div>
            <textarea
              ref={reasonRef}
              id="admin-hold-reason"
              rows={3}
              maxLength={MAX_ADMIN_HOLD_REASON_LENGTH}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder={
                isRelease
                  ? 'Example: Review complete; no active preservation requirement'
                  : 'Example: Pending internal review or legal enquiry'
              }
              className="w-full p-3 rounded-[8px] border border-slate-300 dark:border-white/15 bg-[#F8F9FB] dark:bg-[#090D14] text-base sm:text-sm text-[#0F141E] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF]"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Stored in the governance audit log. Do not include names, emails, or message excerpts.
            </p>
          </div>

          {isRelease && (
            <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={releaseConfirmed}
                onChange={(e) => {
                  setReleaseConfirmed(e.target.checked);
                  if (localError) setLocalError(null);
                }}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-white/25 accent-[#0F766E]"
              />
              <span>
                I confirm releasing this hold does not delete the submission
                {protectedByCategory ? ' and category protection remains active.' : '.'}
              </span>
            </label>
          )}

          {displayError && (
            <p
              role="alert"
              className="text-xs text-[#7F1D1D] dark:text-[#FECACA] bg-[#C23B2B]/10 border border-[#C23B2B]/30 rounded-[8px] p-3 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{displayError}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="min-h-[44px] sm:min-h-[38px] px-4 rounded-[8px] border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] sm:min-h-[38px] px-4 rounded-[8px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#042F2E] text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-55 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
              <span>
                {submitting
                  ? 'Saving…'
                  : isRelease
                    ? 'Confirm release'
                    : 'Place legal hold'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export interface AdminDeleteDialogProps {
  open: boolean;
  submissionId: string;
  legalHold: boolean;
  protectedByCategory: boolean;
  retentionLocked?: boolean;
  retentionEligibleAt?: string | null;
  retentionMessage?: string | null;
  noteCount?: number;
  submitting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: (confirmId: string, reason: AdminDeletionReason) => void;
}

/**
 * Accessible dialog for permanently deleting a single unprotected, non-held submission
 * that has met the mandatory 28-day minimum post-resolution retention period.
 * Never permits bulk deletion and blocks held, protected, or retention-locked records defensively.
 */
export function AdminDeleteDialog({
  open,
  submissionId,
  legalHold,
  protectedByCategory,
  retentionLocked = false,
  retentionEligibleAt = null,
  retentionMessage = null,
  noteCount = 0,
  submitting,
  error,
  onCancel,
  onConfirm,
}: AdminDeleteDialogProps) {
  const [enteredId, setEnteredId] = useState('');
  const [reason, setReason] = useState<string>('');
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const blocked = isRecordDeletionBlocked({ legalHold, protectedByCategory });
  const cannotDelete = blocked || retentionLocked;

  useEffect(() => {
    if (!open) return;
    setEnteredId('');
    setReason('');
    setLocalError(null);
    if (!cannotDelete) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [open, submissionId, cannotDelete]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onCancel]);

  if (!open) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (submitting || cannotDelete) return;
    setLocalError(null);

    const check = validateDeletionConfirmation({
      expectedId: submissionId,
      enteredId,
      reason,
      blocked,
      retentionLocked,
      retentionMessage: retentionMessage ?? undefined,
    });
    if (!check.ok) {
      setLocalError(check.error);
      return;
    }

    onConfirm(check.confirmId, check.reason);
  };

  const displayError = localError || error;
  const idMatches = enteredId === submissionId;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      role="presentation"
      onClick={() => {
        if (!submitting) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-delete-dialog-title"
        aria-describedby="admin-delete-dialog-desc"
        className="w-full max-w-lg rounded-[12px] border border-slate-200 dark:border-white/15 bg-white dark:bg-[#101622] p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="admin-delete-dialog-title"
              className="font-display text-lg font-bold tracking-[-0.02em] text-[#7F1D1D] dark:text-[#FECACA] inline-flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Permanently delete submission</span>
            </h2>
            <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all">
              {submissionId}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            aria-label="Close deletion dialog"
            className="min-w-[40px] min-h-[40px] rounded-[8px] border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C23B2B]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div
          id="admin-delete-dialog-desc"
          className="rounded-[8px] border border-[#C23B2B]/30 bg-[#C23B2B]/5 p-3.5 space-y-2 text-xs text-slate-700 dark:text-slate-200 leading-relaxed"
        >
          <p className="font-semibold text-[#7F1D1D] dark:text-[#FECACA]">
            This action is permanent inside the active database.
          </p>
          <p>
            The submission{noteCount > 0 ? ` and its ${noteCount} private note${noteCount === 1 ? '' : 's'}` : ' and any associated private notes'} will be permanently removed from the active Cloudflare D1 database. Only a non-PII deletion audit record (hashed ID, category, note count, reason code, and timestamp) is retained.
          </p>
          <p className="text-slate-600 dark:text-slate-300">
            External copies, manual exports, email inbox copies, or retained infrastructure snapshots may not be erased by this action.
          </p>
          {retentionEligibleAt && !cannotDelete && (
            <p className="text-[#0B3D38] dark:text-[#99F6E4] font-medium">
              28-day minimum post-resolution retention met (eligible since {retentionEligibleAt}).
            </p>
          )}
        </div>

        {cannotDelete ? (
          <div className="space-y-4">
            <p role="alert" className="text-xs font-medium text-[#78350F] dark:text-[#FDE68A] leading-relaxed">
              {blocked
                ? `Deletion is blocked because this record is ${protectedByCategory ? 'in a protected category (privacy or copyright)' : 'under an active legal hold'}.`
                : retentionMessage ||
                  'Deletion is blocked until at least 28 days after the issue is marked solved with a valid retention anchor.'}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[44px] sm:min-h-[38px] px-4 rounded-[8px] border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-delete-reason"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Deletion reason
              </label>
              <select
                id="admin-delete-reason"
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (localError) setLocalError(null);
                }}
                disabled={submitting}
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-[8px] border border-slate-300 dark:border-white/15 bg-[#F8F9FB] dark:bg-[#090D14] text-base sm:text-sm text-[#0F141E] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C23B2B] disabled:opacity-55"
              >
                <option value="">Select a reason…</option>
                {ADMIN_DELETION_REASON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {reason && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {ADMIN_DELETION_REASON_OPTIONS.find((o) => o.value === reason)?.description}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-delete-confirm-id"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Type the exact submission ID to confirm
              </label>
              <input
                ref={inputRef}
                id="admin-delete-confirm-id"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={enteredId}
                onChange={(e) => {
                  setEnteredId(e.target.value);
                  if (localError) setLocalError(null);
                }}
                disabled={submitting}
                placeholder={submissionId}
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-[8px] border border-slate-300 dark:border-white/15 bg-[#F8F9FB] dark:bg-[#090D14] font-mono text-sm text-[#0F141E] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C23B2B] disabled:opacity-55"
              />
            </div>

            {displayError && (
              <p
                role="alert"
                className="text-xs text-[#7F1D1D] dark:text-[#FECACA] bg-[#C23B2B]/10 border border-[#C23B2B]/30 rounded-[8px] p-3 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{displayError}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onCancel}
                disabled={submitting}
                className="min-h-[44px] sm:min-h-[38px] px-4 rounded-[8px] border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !idMatches || !reason}
                className="min-h-[44px] sm:min-h-[38px] px-4 rounded-[8px] bg-[#C23B2B] hover:bg-[#991B1B] text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C23B2B]"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                <span>{submitting ? 'Deleting…' : 'Delete permanently'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export interface AdminRevokeSessionsDialogProps {
  open: boolean;
  submitting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Accessible confirmation dialog before revoking every active administrator session in D1.
 */
export function AdminRevokeSessionsDialog({
  open,
  submitting,
  error,
  onCancel,
  onConfirm,
}: AdminRevokeSessionsDialogProps) {
  const [confirmed, setConfirmed] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const checkboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setConfirmed(false);
    setLocalError(null);
    const id = window.setTimeout(() => checkboxRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onCancel]);

  if (!open) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setLocalError(null);
    if (!confirmed) {
      setLocalError('Confirm that you want to sign out every active administrator session.');
      return;
    }
    onConfirm();
  };

  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      role="presentation"
      onClick={() => {
        if (!submitting) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-revoke-sessions-title"
        aria-describedby="admin-revoke-sessions-desc"
        className="w-full max-w-md rounded-[12px] border border-slate-200 dark:border-white/15 bg-white dark:bg-[#101622] p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id="admin-revoke-sessions-title"
            className="font-display text-lg font-bold tracking-[-0.02em] text-[#7F1D1D] dark:text-[#FECACA] inline-flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Revoke all active sessions</span>
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            aria-label="Close revoke sessions dialog"
            className="min-w-[40px] min-h-[40px] rounded-[8px] border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C23B2B]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p
          id="admin-revoke-sessions-desc"
          className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed"
        >
          Every active administrator browser session stored in Cloudflare D1 —{' '}
          <strong className="font-semibold text-[#0F141E] dark:text-white">
            including this device
          </strong>{' '}
          — will be invalidated immediately. All devices will need to sign in again with the
          administrator password.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              ref={checkboxRef}
              type="checkbox"
              checked={confirmed}
              onChange={(e) => {
                setConfirmed(e.target.checked);
                if (localError) setLocalError(null);
              }}
              disabled={submitting}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-white/25 accent-[#C23B2B]"
            />
            <span>I want to revoke all active administrator sessions immediately.</span>
          </label>

          {displayError && (
            <p
              role="alert"
              className="text-xs text-[#7F1D1D] dark:text-[#FECACA] bg-[#C23B2B]/10 border border-[#C23B2B]/30 rounded-[8px] p-3 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{displayError}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="min-h-[44px] sm:min-h-[38px] px-4 rounded-[8px] border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !confirmed}
              className="min-h-[44px] sm:min-h-[38px] px-4 rounded-[8px] bg-[#C23B2B] hover:bg-[#991B1B] text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C23B2B]"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
              <span>{submitting ? 'Revoking…' : 'Revoke all sessions'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
