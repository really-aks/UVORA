import {
  AlertCircle,
  Archive,
  ChevronRight,
  Inbox,
  Loader2,
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldAlert,
  StickyNote,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { fetchAdminSubmissions } from '../../lib/admin/adminApi';
import {
  ADMIN_CATEGORY_LABELS,
  ADMIN_NOTIFICATION_STATUS_OPTIONS,
  ADMIN_STATUS_OPTIONS,
  type AdminNotificationStatus,
  type AdminSubmissionCounts,
  type AdminSubmissionListItem,
  type AdminSubmissionStatus,
  type AdminViewSection,
} from '../../lib/admin/adminTypes';
import { AdminRetentionPanel } from './AdminRetentionPanel';

interface AdminDashboardPageProps {
  onUnauthorized: () => void;
  onSessionsRevoked?: (revokedCount: number) => void;
}

const SECTION_ITEMS: ReadonlyArray<{
  id: AdminViewSection;
  label: string;
  countKey: keyof AdminSubmissionCounts;
}> = [
  { id: 'inbox', label: 'Inbox', countKey: 'inbox' },
  { id: 'contact', label: 'Contact', countKey: 'contact' },
  { id: 'feedback', label: 'Feedback', countKey: 'feedback' },
  { id: 'archived', label: 'Archived', countKey: 'archived' },
];

const STATUS_BADGE_CLASSES: Record<AdminSubmissionStatus, string> = {
  new: 'border-[#0F766E]/35 bg-[#0F766E]/10 text-[#0B3D38] dark:border-[#2DD4BF]/35 dark:bg-[#2DD4BF]/10 dark:text-[#99F6E4]',
  reviewing:
    'border-[#B45309]/35 bg-[#B45309]/10 text-[#78350F] dark:border-[#FBBF24]/35 dark:bg-[#FBBF24]/10 dark:text-[#FDE68A]',
  resolved:
    'border-[#15803D]/35 bg-[#15803D]/10 text-[#14532D] dark:border-[#4ADE80]/35 dark:bg-[#4ADE80]/10 dark:text-[#BBF7D0]',
  archived:
    'border-slate-300 bg-slate-100 text-slate-700 dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-300',
};

function formatLocalDate(iso: string): string {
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

function getSectionIcon(id: AdminViewSection) {
  if (id === 'contact') return <Mail className="w-4 h-4" aria-hidden="true" />;
  if (id === 'feedback') return <MessageSquare className="w-4 h-4" aria-hidden="true" />;
  if (id === 'archived') return <Archive className="w-4 h-4" aria-hidden="true" />;
  return <Inbox className="w-4 h-4" aria-hidden="true" />;
}

export function AdminDashboardPage({
  onUnauthorized,
  onSessionsRevoked,
}: AdminDashboardPageProps) {
  const [section, setSection] = useState<AdminViewSection>('inbox');
  const [statusFilter, setStatusFilter] = useState<'active' | 'all' | AdminSubmissionStatus>('active');
  const [notificationFilter, setNotificationFilter] = useState<'all' | AdminNotificationStatus>('all');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [items, setItems] = useState<AdminSubmissionListItem[]>([]);
  const [counts, setCounts] = useState<AdminSubmissionCounts>({
    inbox: 0,
    contact: 0,
    feedback: 0,
    archived: 0,
    newCount: 0,
    failedNotifications: 0,
  });
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(
    async (opts: { cursor?: string | null; append?: boolean } = {}) => {
      if (section === 'retention') return;
      if (opts.append) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      const typeParam =
        section === 'contact' ? 'contact' : section === 'feedback' ? 'feedback' : 'all';
      const statusParam = section === 'archived' ? 'archived' : statusFilter;

      const result = await fetchAdminSubmissions({
        type: typeParam,
        status: statusParam,
        notificationStatus: notificationFilter,
        q: appliedSearch,
        cursor: opts.cursor ?? null,
        limit: 25,
      });

      if (!result.ok) {
        if (result.status === 401) {
          onUnauthorized();
          return;
        }
        setError(result.message);
        setLoading(false);
        setLoadingMore(false);
        return;
      }

      setCounts(result.data.counts);
      setNextCursor(result.data.nextCursor);
      setItems((prev) => (opts.append ? [...prev, ...result.data.items] : result.data.items));
      setLoading(false);
      setLoadingMore(false);
    },
    [section, statusFilter, notificationFilter, appliedSearch, onUnauthorized]
  );

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const handleSelectSection = (next: AdminViewSection) => {
    setSection(next);
    if (next === 'archived') {
      setStatusFilter('archived');
    } else if (statusFilter === 'archived') {
      setStatusFilter('active');
    }
  };

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    setAppliedSearch(searchInput.trim());
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setNotificationFilter('all');
    setStatusFilter(section === 'archived' ? 'archived' : 'active');
  };

  const hasActiveFilters =
    Boolean(appliedSearch) ||
    notificationFilter !== 'all' ||
    (section !== 'archived' && statusFilter !== 'active');
  const failedNotificationsCount = counts.failedNotifications ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-white">
            Submissions
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Contact enquiries and feedback stored in Cloudflare D1.
          </p>
        </div>

        {section !== 'retention' && (
          <button
            type="button"
            onClick={() => void loadList()}
            disabled={loading}
            className="min-h-[44px] sm:min-h-[38px] px-3.5 rounded-[8px] border border-slate-200 dark:border-white/15 bg-white dark:bg-[#101622] hover:bg-slate-50 dark:hover:bg-white/[0.06] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        )}
      </div>

      {/* Section Navigation */}
      <nav
        aria-label="Submission inbox sections"
        className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-white/10 pb-3"
      >
        {SECTION_ITEMS.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectSection(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] sm:min-h-[38px] px-3.5 rounded-[8px] border text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF] ${
                active
                  ? 'border-[#0F766E] bg-[#0F766E] text-white dark:border-[#2DD4BF] dark:bg-[#14B8A6] dark:text-[#042F2E]'
                  : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06]'
              }`}
            >
              {getSectionIcon(item.id)}
              <span>{item.label}</span>
              <span
                className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded-[4px] ${
                  active
                    ? 'bg-white/20 text-white dark:bg-black/15 dark:text-[#042F2E]'
                    : 'bg-slate-100 text-slate-600 dark:bg-white/[0.08] dark:text-slate-300'
                }`}
              >
                {counts[item.countKey]}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setSection('retention')}
          aria-current={section === 'retention' ? 'page' : undefined}
          className={`min-h-[44px] sm:min-h-[38px] px-3.5 rounded-[8px] border text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF] ${
            section === 'retention'
              ? 'border-[#0F766E] bg-[#0F766E] text-white dark:border-[#2DD4BF] dark:bg-[#14B8A6] dark:text-[#042F2E]'
              : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06]'
          }`}
        >
          <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          <span>Retention</span>
        </button>
      </nav>

      {section === 'retention' ? (
        <AdminRetentionPanel
          onUnauthorized={onUnauthorized}
          onSessionsRevoked={onSessionsRevoked}
        />
      ) : (
        <>
          {failedNotificationsCount > 0 && (
            <div
              role="status"
              className="rounded-[12px] border border-[#B45309]/35 bg-[#B45309]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#78350F] dark:text-[#FDE68A]"
            >
              <div className="flex items-start gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  <strong className="font-semibold tabular-nums">
                    {failedNotificationsCount}
                  </strong>{' '}
                  submission{failedNotificationsCount === 1 ? '' : 's'} had a failed optional email
                  notification. All records remain safely stored in Cloudflare D1.
                </p>
              </div>
              {notificationFilter !== 'failed' && (
                <button
                  type="button"
                  onClick={() => {
                    setSection('inbox');
                    setStatusFilter('all');
                    setNotificationFilter('failed');
                  }}
                  className="min-h-[36px] px-3 rounded-[8px] border border-[#B45309]/40 bg-white/80 dark:bg-black/20 hover:bg-white dark:hover:bg-black/35 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  View failed emails
                </button>
              )}
            </div>
          )}
      {/* Search & Status Filter */}
      <form
        onSubmit={handleSearchSubmit}
        className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3"
      >
        <div className="flex-1 relative">
          <label htmlFor="admin-search-input" className="sr-only">
            Search submissions
          </label>
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="admin-search-input"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by subject, message, name, email, or reference ID"
            className="w-full min-h-[44px] sm:min-h-[40px] pl-9 pr-3 rounded-[8px] border border-slate-300 dark:border-white/15 bg-[#F8F9FB] dark:bg-[#090D14] text-base sm:text-sm text-[#0F141E] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF]"
          />
        </div>

        {section !== 'archived' && (
          <div className="sm:w-44">
            <label htmlFor="admin-status-filter" className="sr-only">
              Filter by status
            </label>
            <select
              id="admin-status-filter"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'active' | 'all' | AdminSubmissionStatus)
              }
              className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-[8px] border border-slate-300 dark:border-white/15 bg-[#F8F9FB] dark:bg-[#090D14] text-base sm:text-sm text-[#0F141E] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF]"
            >
              <option value="active">Active (not archived)</option>
              <option value="all">All statuses</option>
              {ADMIN_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="sm:w-44">
          <label htmlFor="admin-notification-filter" className="sr-only">
            Filter by email notification status
          </label>
          <select
            id="admin-notification-filter"
            value={notificationFilter}
            onChange={(e) =>
              setNotificationFilter(e.target.value as 'all' | AdminNotificationStatus)
            }
            className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-[8px] border border-slate-300 dark:border-white/15 bg-[#F8F9FB] dark:bg-[#090D14] text-base sm:text-sm text-[#0F141E] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF]"
          >
            {ADMIN_NOTIFICATION_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="min-h-[44px] sm:min-h-[40px] px-4 rounded-[8px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#042F2E] text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
          >
            Search
          </button>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="min-h-[44px] sm:min-h-[40px] px-3 rounded-[8px] border border-slate-200 dark:border-white/15 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </form>

      {/* States */}
      <div aria-live="polite">
        {loading && (
          <div
            role="status"
            className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] px-5 py-12 flex items-center justify-center gap-2.5 text-sm text-slate-600 dark:text-slate-400"
          >
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Loading submissions…</span>
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="rounded-[12px] border border-[#C23B2B]/35 bg-[#C23B2B]/10 p-5 flex items-start gap-3 text-sm text-[#7F1D1D] dark:text-[#FECACA]"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-2">
              <p className="font-semibold">Unable to load submissions</p>
              <p className="text-xs leading-relaxed">{error}</p>
            </div>
          </div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] px-5 py-12 text-center space-y-2">
            <p className="font-display text-base font-semibold text-[#0F141E] dark:text-white">
              {hasActiveFilters ? 'No matching submissions' : 'No submissions yet'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              {hasActiveFilters
                ? 'No stored records matched your current search or filter settings.'
                : section === 'archived'
                  ? 'Archived Contact and Feedback items will appear here.'
                  : 'Real Contact enquiries and Feedback reports submitted through UVORA will appear here once stored in Cloudflare D1.'}
            </p>
          </div>
        )}
      </div>

      {/* Submission List */}
      {!loading && !error && items.length > 0 && (
        <div className="rounded-[12px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] divide-y divide-slate-200 dark:divide-white/10 overflow-hidden">
          {items.map((item) => {
            const categoryLabel = ADMIN_CATEGORY_LABELS[item.category] || item.category;
            const title = item.subject || `${categoryLabel}`;
            const sender = item.name || item.email || (item.type === 'feedback' ? 'Anonymous feedback' : 'No name provided');
            return (
              <Link
                key={item.id}
                to={`/admin/submissions/${encodeURIComponent(item.id)}`}
                className="block p-4 sm:px-5 hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-mono font-semibold uppercase tracking-[0.06em] text-slate-600 dark:text-slate-300">
                        {item.type}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        /
                      </span>
                      <span className="text-slate-600 dark:text-slate-400">{categoryLabel}</span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-[4px] border text-[11px] font-semibold capitalize ${STATUS_BADGE_CLASSES[item.status]}`}
                      >
                        {item.status}
                      </span>
                      {item.noteCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                          <StickyNote className="w-3 h-3" aria-hidden="true" />
                          <span className="tabular-nums">{item.noteCount}</span>
                        </span>
                      )}
                      {(item.legalHold || item.protectedByCategory) && (
                        <span className="font-medium text-[#78350F] dark:text-[#FDE68A]">
                          · {item.protectedByCategory ? 'Protected category' : 'Legal hold'}
                        </span>
                      )}
                      {item.notificationStatus === 'failed' && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] border border-[#C23B2B]/35 bg-[#C23B2B]/10 text-[10px] font-semibold text-[#7F1D1D] dark:text-[#FECACA]">
                          Email failed
                        </span>
                      )}
                    </div>

                    <p className="font-display text-sm sm:text-base font-semibold text-[#0F141E] dark:text-white truncate">
                      {title}
                    </p>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 break-words">
                      {item.preview}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="truncate max-w-[240px]">{sender}</span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={item.createdAt} className="tabular-nums">
                        {formatLocalDate(item.createdAt)}
                      </time>
                      <span aria-hidden="true" className="hidden sm:inline">
                        ·
                      </span>
                      <span className="font-mono text-[10px] hidden sm:inline">{item.id}</span>
                    </div>
                  </div>

                  <ChevronRight
                    className="w-4 h-4 text-slate-400 shrink-0 mt-1"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {!loading && !error && nextCursor && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void loadList({ cursor: nextCursor, append: true })}
            className="min-h-[44px] px-5 rounded-[8px] border border-slate-300 dark:border-white/15 bg-white dark:bg-[#101622] hover:bg-slate-50 dark:hover:bg-white/[0.06] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            <span>{loadingMore ? 'Loading more…' : 'Load older submissions'}</span>
          </button>
        </div>
      )}
        </>
      )}
    </div>
  );
}
