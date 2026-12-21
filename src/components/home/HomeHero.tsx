import { ArrowRight, Search, Upload } from 'lucide-react';
import { type DragEvent, type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { EDITORIAL_MEDIA } from '../../assets/editorial';
import {
  DISCOVER_TOOLS,
  EXPLAINER_ARTICLES,
  HOW_TO_GUIDES,
  TECH_ARTICLES,
} from '../../data/knowledge';
import { ACTIVE_FILE_STUDIO_PRODUCTS, FILE_STUDIO_CATEGORIES } from '../../lib/files/core';
import { matchStudioToolsForFile } from '../../lib/files/routeMatcher';
import { EditorialVisual } from '../ui/EditorialVisual';

export function HomeHero() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [droppedMatch, setDroppedMatch] = useState<{
    fileName: string;
    matches: ReturnType<typeof matchStudioToolsForFile>;
  } | null>(null);

  const isMac =
    typeof navigator !== 'undefined' &&
    /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
  const shortcutLabel = isMac ? '⌘K' : 'Ctrl K';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    const matches = matchStudioToolsForFile(file);
    if (matches.length === 1) {
      navigate(matches[0].routePath);
      return;
    }
    setDroppedMatch({ fileName: file.name, matches });
  };

  const ledgerItems = [
    {
      count: ACTIVE_FILE_STUDIO_PRODUCTS.length,
      label: 'File Studio tools',
      detail: `${FILE_STUDIO_CATEGORIES.length} categories · local RAM`,
      to: '/files',
      accent: 'text-[#0F766E] dark:text-[#2DD4BF]',
    },
    {
      count: DISCOVER_TOOLS.length,
      label: 'Verified software',
      detail: 'Official links & pricing',
      to: '/discover',
      accent: 'text-[#B45309] dark:text-[#F59E0B]',
    },
    {
      count: HOW_TO_GUIDES.length,
      label: 'How-To manuals',
      detail: 'Practical step-by-step guides',
      to: '/how-to',
      accent: 'text-[#15803D] dark:text-[#4ADE80]',
    },
    {
      count: TECH_ARTICLES.length,
      label: 'Tech briefings',
      detail: 'Source-linked reporting',
      to: '/tech',
      accent: 'text-[#B91C1C] dark:text-[#F87171]',
    },
    {
      count: EXPLAINER_ARTICLES.length,
      label: 'Explainers',
      detail: 'Evergreen monographs',
      to: '/explainers',
      accent: 'text-[#3730A3] dark:text-[#A5B4FC]',
    },
  ];

  return (
    <section
      id="home-hero"
      aria-label="UVORA overview"
      className="pt-4 sm:pt-8 space-y-10 sm:space-y-12"
    >
      {/* Asymmetric Editorial Masthead */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#586071] dark:text-[#939CAD]">
            <span className="text-[#0F766E] dark:text-[#2DD4BF] font-semibold">
              Browser-local digital ecosystem
            </span>
            <span aria-hidden="true">/</span>
            <span className="font-mono text-[11px] tabular-nums">
              Zero file uploads · No account required
            </span>
          </div>

          <h1 className="font-display text-[clamp(2.35rem,5.2vw,4.15rem)] font-bold tracking-[-0.036em] leading-[1.02] text-[#141821] dark:text-[#F2F4F7] text-balance">
            One place for everyday files, verified software, and clear tech reading.
          </h1>

          <p className="font-serif text-[1.2rem] sm:text-[1.35rem] leading-[1.45] text-[#3F4756] dark:text-[#C5CDD9] max-w-[56ch]">
            Work on PDFs, spreadsheets, images, and archives directly in browser memory — then explore independent guides, directory profiles, and primary-source briefings.
          </p>

          {/* Direct Universal Search */}
          <form onSubmit={handleSubmit} className="max-w-xl">
            <label htmlFor="uvora-home-search" className="sr-only">
              Search UVORA tools, apps, guides, and briefings
            </label>
            <div className="flex items-center gap-2 min-h-[52px] px-3.5 py-1 rounded-[10px] bg-white dark:bg-[#121620] border border-[#141821]/18 dark:border-white/16 focus-within:border-[#0F766E] dark:focus-within:border-[#2DD4BF] focus-within:ring-2 focus-within:ring-[#0F766E]/15 dark:focus-within:ring-[#2DD4BF]/20 transition-all">
              <Search className="w-4 h-4 text-[#586071] dark:text-[#939CAD] shrink-0" aria-hidden="true" />
              <input
                id="uvora-home-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search PDF viewer, CSV, Ollama, SHA-256..."
                className="flex-1 min-w-0 min-h-[44px] bg-transparent text-base sm:text-sm text-[#141821] dark:text-[#F2F4F7] placeholder:text-[#6B7384] dark:placeholder:text-[#7E8799] focus:outline-none"
              />
              <kbd className="hidden sm:inline-block uv-kbd shrink-0">{shortcutLabel}</kbd>
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-[6px] bg-[#141821] dark:bg-[#F2F4F7] text-white dark:text-[#0B0D12] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer shrink-0"
              >
                Search
              </button>
            </div>
          </form>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
            <Link
              to="/files"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-[8px] bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#062422] text-sm font-semibold hover:opacity-92 transition-opacity whitespace-nowrap"
            >
              <span>Open File Studio</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/discover"
              className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-[#141821] dark:text-[#F2F4F7] hover:text-[#B45309] dark:hover:text-[#F59E0B] uv-hairline-link py-2 transition-colors whitespace-nowrap"
            >
              <span>Browse Discover directory</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Right Column: Editorial Figure + Functional Drop Router */}
        <div className="lg:col-span-5 space-y-4">
          <figure className="space-y-2.5">
            <div className="rounded-[10px] overflow-hidden border border-[#141821]/12 dark:border-white/12 bg-[#EAE7DF] dark:bg-[#121620]">
              <EditorialVisual
                src={EDITORIAL_MEDIA.heroArchitecture}
                alt="Architectural light falling across clean geometric workspace planes"
                aspectClass="aspect-[4/3]"
                priority
              />
            </div>
            <figcaption className="flex items-center justify-between gap-3 text-xs text-[#586071] dark:text-[#8D97A7]">
              <span className="font-serif italic">Local-first workspace &amp; editorial archive</span>
              <span className="font-mono text-[11px] tabular-nums">Fig. 01</span>
            </figcaption>
          </figure>

          {/* Compact Real File Drop Router */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!dragActive) setDragActive(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragActive(false);
            }}
            onDrop={handleDrop}
            className={`rounded-[10px] border border-dashed px-4 py-3.5 transition-colors ${
              dragActive
                ? 'border-[#0F766E] dark:border-[#2DD4BF] bg-[#0F766E]/[0.07] dark:bg-[#2DD4BF]/[0.09]'
                : 'border-[#141821]/20 dark:border-white/18 bg-[#F1EFEA]/80 dark:bg-[#121620]/70'
            }`}
          >
            {droppedMatch ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[#0F766E] dark:text-[#2DD4BF] truncate">
                    Match for {droppedMatch.fileName}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDroppedMatch(null)}
                    className="text-[#586071] hover:text-[#141821] dark:hover:text-white cursor-pointer shrink-0"
                  >
                    Clear
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {droppedMatch.matches.slice(0, 3).map((tool) => (
                    <Link
                      key={tool.id}
                      to={tool.routePath}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-white dark:bg-[#0B0D12] border border-[#141821]/14 dark:border-white/14 text-xs font-medium text-[#141821] dark:text-[#F2F4F7] hover:border-[#0F766E] dark:hover:border-[#2DD4BF]"
                    >
                      <span>{tool.shortTitle}</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Upload className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#141821] dark:text-[#F2F4F7]">
                      Drop a file to match a Studio tool
                    </p>
                    <p className="text-[11px] text-[#586071] dark:text-[#8D97A7] truncate">
                      PDF, CSV, XLSX, JSON, ZIP, PNG, JPG — stays in browser memory
                    </p>
                  </div>
                </div>
                <Link
                  to="/files/tools"
                  className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  All tools
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Horizontal Hairline Ecosystem Ledger (real counts from source modules) */}
      <nav
        aria-label="Published ecosystem inventory"
        className="border-t border-b border-[#141821]/[0.14] dark:border-white/[0.12] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 divide-[#141821]/[0.08] dark:divide-white/[0.08]"
      >
        {ledgerItems.map((item, idx) => (
          <Link
            key={item.to}
            to={item.to}
            className={`group py-5 px-2 sm:px-4 first:sm:pl-0 last:sm:pr-0 flex flex-col gap-1 hover:bg-[#141821]/[0.025] dark:hover:bg-white/[0.025] transition-colors ${
              idx > 0 ? 'lg:border-l lg:border-[#141821]/[0.1] dark:lg:border-white/[0.09]' : ''
            }`}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className={`font-display text-2xl sm:text-[1.75rem] font-bold tracking-[-0.03em] tabular-nums ${item.accent}`}>
                {item.count}
              </span>
              <ArrowRight
                className="w-3.5 h-3.5 text-[#586071] dark:text-[#8D97A7] opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all"
                aria-hidden="true"
              />
            </div>
            <span className="text-sm font-semibold text-[#141821] dark:text-[#F2F4F7]">
              {item.label}
            </span>
            <span className="text-xs text-[#586071] dark:text-[#8D97A7]">
              {item.detail}
            </span>
          </Link>
        ))}
      </nav>
    </section>
  );
}
