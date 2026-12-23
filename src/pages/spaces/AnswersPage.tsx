import { ArrowRight, Check, ChevronDown, ChevronUp, Link2, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { SpaceSwitcherStrip } from '../../components/navigation/SpaceSwitcherStrip';
import { GlassCard } from '../../components/ui/GlassCard';
import { EmptyState } from '../../components/ui/StateDisplay';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { SECTION_VISUALS } from '../../components/ui/UvoraBrand';
import { getEntriesBySection, getEntryPath, getSectionById } from '../../data/platformData';
import { buildShareUrl, copyTextSafely } from '../../lib/clipboard';

export default function AnswersPage() {
  const section = getSectionById('answers');
  const visual = SECTION_VISUALS.answers;
  const SectionIcon = visual.icon;
  const answers = useMemo(() => getEntriesBySection('answers'), []);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(answers[0]?.id ?? null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [failedCopyId, setFailedCopyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return answers.filter((entry) => {
      if (selectedCategory !== 'All' && entry.category !== selectedCategory) return false;
      if (!q) return true;
      const direct = entry.contentType === 'answer' ? entry.directAnswer : '';
      return `${entry.title} ${direct} ${entry.summary} ${entry.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [answers, selectedCategory, query]);

  const handleCopyAnswerLink = async (id: string, path: string) => {
    const res = await copyTextSafely(buildShareUrl(path));
    if (res.ok) {
      setFailedCopyId(null);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } else {
      setFailedCopyId(id);
    }
  };

  return (
    <div className="w-full space-y-5">
      <SpaceSwitcherStrip />

      <GlassCard
        material="crystal"
        accentEdge={visual.edge}
        ambientGlow={visual.orbGlow}
        className="rounded-[28px] p-5 sm:p-7"
      >
        <div className="flex items-center gap-3">
          <span className={`w-11 h-11 rounded-[15px] border flex items-center justify-center shrink-0 ${visual.iconBg}`}>
            <SectionIcon className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Direct Knowledge Base · {answers.length} verified answers
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
              {section.title}
            </h1>
          </div>
        </div>
        <p className="mt-3 text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed max-w-2xl">
          Every card puts the direct answer first, with expandable supporting context and shareable permalinks.
        </p>
      </GlassCard>

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div role="tablist" aria-label="Filter answers by topic" className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {section.categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'uv-accent-bg'
                  : 'surface-subtle text-slate-700 dark:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions…"
            aria-label="Search answers"
            className="w-full min-h-[42px] pl-10 pr-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-base sm:text-sm text-[#0A1124] dark:text-white"
          />
        </div>
      </div>

      {/* Direct-Answer-First Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No matching answers"
          description="Clear the search query or switch the topic filter back to All."
          actionLabel="Reset Filters"
          onAction={() => {
            setSelectedCategory('All');
            setQuery('');
          }}
        />
      ) : (
        <div className="space-y-3.5">
          {filtered.map((entry) => {
            const isExpanded = expandedId === entry.id;
            const path = getEntryPath(entry);
            const directAnswer = entry.contentType === 'answer' ? entry.directAnswer : entry.summary;

            return (
              <SurfaceCard key={entry.id} variant="solid" accentEdge={visual.edge} className="p-5 sm:p-6 space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-semibold ${visual.accentText}`}>{entry.category}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{entry.readingTime}</span>
                    </p>
                    <h2 className="mt-1 font-display text-lg font-bold text-[#0A1124] dark:text-white leading-snug">
                      {entry.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    aria-label={copiedId === entry.id ? 'Link copied' : `Copy link to ${entry.title}`}
                    onClick={() => handleCopyAnswerLink(entry.id, path)}
                    className="min-h-[38px] min-w-[38px] rounded-xl surface-subtle flex items-center justify-center text-slate-500 dark:text-slate-300 cursor-pointer shrink-0"
                  >
                    {copiedId === entry.id ? (
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Link2 className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Direct Answer Highlight */}
                <div className="rounded-[14px] p-4 border border-purple-500/20 bg-purple-500/[0.06] dark:bg-purple-500/[0.1] text-sm text-[#0A1124] dark:text-slate-100 leading-relaxed">
                  {directAnswer}
                </div>

                {failedCopyId === entry.id && (
                  <p role="alert" className="text-xs text-amber-700 dark:text-amber-300">
                    Clipboard blocked — open Full Answer to copy the permalink from your address bar.
                  </p>
                )}

                {isExpanded && (
                  <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                    {entry.body.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-900/8 dark:border-white/10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                    className="min-h-[38px] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0A1124] dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{isExpanded ? 'Hide supporting notes' : 'Read supporting explanation'}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <Link
                    to={path}
                    className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 inline-flex items-center gap-1 hover:underline"
                  >
                    <span>Full Answer</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
