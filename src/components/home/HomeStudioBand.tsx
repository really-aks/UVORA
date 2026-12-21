import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Fingerprint,
  Image as ImageIcon,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { type KeyboardEvent, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ACTIVE_FILE_STUDIO_PRODUCTS } from '../../lib/files/core';

type StudioFilter = 'featured' | 'docs' | 'data' | 'media';

function getToolIcon(routePath: string) {
  if (routePath.includes('csv') || routePath.includes('spreadsheet')) return FileSpreadsheet;
  if (routePath.includes('zip')) return Archive;
  if (routePath.includes('hash') || routePath.includes('inspector')) return Fingerprint;
  if (routePath.includes('image')) return ImageIcon;
  if (routePath.includes('text') || routePath.includes('json') || routePath.includes('xml')) {
    return FileCode2;
  }
  if (routePath.includes('pdf') || routePath.includes('document')) return FileText;
  return Wrench;
}

function getGroup(routePath: string): StudioFilter {
  if (routePath.includes('pdf') || routePath.includes('document')) return 'docs';
  if (
    routePath.includes('csv') ||
    routePath.includes('spreadsheet') ||
    routePath.includes('json') ||
    routePath.includes('xml') ||
    routePath.includes('base64') ||
    routePath.includes('text') ||
    routePath.includes('compare')
  ) {
    return 'data';
  }
  return 'media';
}

const FILTER_TABS: Array<{ id: StudioFilter; label: string }> = [
  { id: 'featured', label: 'Core tools' },
  { id: 'docs', label: 'PDF & documents' },
  { id: 'data', label: 'Tables & text' },
  { id: 'media', label: 'Images & archives' },
];

/**
 * High-contrast dark workbench band creating intentional visual contrast against
 * the warm archival editorial bands on the homepage.
 */
export function HomeStudioBand() {
  const [filter, setFilter] = useState<StudioFilter>('featured');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % FILTER_TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + FILTER_TABS.length) % FILTER_TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = FILTER_TABS.length - 1;
    if (nextIndex === -1) return;
    event.preventDefault();
    setFilter(FILTER_TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  const flagship = useMemo(
    () =>
      ACTIVE_FILE_STUDIO_PRODUCTS.find((t) => t.routePath === '/spaces/tools/pdf-viewer') ??
      ACTIVE_FILE_STUDIO_PRODUCTS[0],
    []
  );

  const visibleTools = useMemo(() => {
    if (filter === 'featured') {
      const preferred = [
        '/spaces/tools/csv-tsv-viewer',
        '/spaces/tools/zip-archive-studio',
        '/spaces/tools/file-inspector-hash',
        '/spaces/tools/image-converter',
        '/spaces/tools/text-viewer',
        '/spaces/tools/json-formatter',
      ];
      const picked = preferred
        .map((p) => ACTIVE_FILE_STUDIO_PRODUCTS.find((t) => t.routePath === p))
        .filter((t): t is (typeof ACTIVE_FILE_STUDIO_PRODUCTS)[number] => Boolean(t));
      if (picked.length >= 6) return picked.slice(0, 6);
      const rest = ACTIVE_FILE_STUDIO_PRODUCTS.filter(
        (t) => t.id !== flagship.id && !picked.some((x) => x.id === t.id)
      );
      return [...picked, ...rest].slice(0, 6);
    }
    return ACTIVE_FILE_STUDIO_PRODUCTS.filter(
      (t) => t.id !== flagship.id && getGroup(t.routePath) === filter
    ).slice(0, 6);
  }, [filter, flagship]);

  return (
    <section
      id="home-studio"
      aria-labelledby="home-studio-heading"
      className="rounded-[14px] bg-[#10151E] dark:bg-[#10151F] border border-[#141821]/15 dark:border-white/10 text-[#F2F4F7] overflow-hidden"
    >
      {/* Top Workbench Header */}
      <div className="px-6 sm:px-8 lg:px-10 pt-8 sm:pt-10 pb-6 border-b border-white/10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium">
            <span className="text-[#2DD4BF] font-semibold">01 / File &amp; Document Studio</span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#9AA5B6]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2DD4BF]" aria-hidden="true" />
              Processed in browser RAM
            </span>
          </div>
          <h2
            id="home-studio-heading"
            className="font-display text-2xl sm:text-[2rem] font-bold tracking-[-0.028em] leading-[1.1] text-white"
          >
            {ACTIVE_FILE_STUDIO_PRODUCTS.length} operational utilities, zero server uploads.
          </h2>
          <p className="text-sm sm:text-[15px] text-[#A2ADBD] leading-relaxed max-w-[60ch]">
            Inspect, organize, convert, compare, and hash everyday files straight from disk inside your browser tab.
          </p>
        </div>

        <Link
          to="/files/tools"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5EEAD4] hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <span>Full tool directory</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Flagship Row + Filterable 6-Tool Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
        {/* Flagship Tool Spotlight */}
        <Link
          to={flagship.routePath}
          className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8 group hover:bg-white/[0.025] transition-colors"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] text-[#5EEAD4]">
                Flagship reader
              </span>
              <ArrowUpRight
                className="w-4 h-4 text-[#8D97A7] group-hover:text-[#5EEAD4] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                aria-hidden="true"
              />
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-white group-hover:text-[#5EEAD4] transition-colors">
              {flagship.title}
            </h3>
            <p className="text-sm text-[#A2ADBD] leading-relaxed">
              {flagship.summary}
            </p>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between text-xs font-mono text-[#8D97A7]">
              <span>Formats</span>
              <span className="text-[#CBD5E1]">{flagship.inputFormatsLabel}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5EEAD4]">
              <span>Launch workspace</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </div>
        </Link>

        {/* Filterable Hairline Tool Matrix */}
        <div className="lg:col-span-7 flex flex-col">
          <div
            role="tablist"
            aria-label="Filter File Studio tools"
            className="px-6 sm:px-8 border-b border-white/10 flex items-center gap-5 overflow-x-auto no-scrollbar"
          >
            {FILTER_TABS.map((tab, index) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setFilter(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={`relative py-3.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    active ? 'text-[#5EEAD4]' : 'text-[#8D97A7] hover:text-white'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#2DD4BF]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 divide-white/10 flex-1">
            {visibleTools.map((tool, index) => {
              const Icon = getToolIcon(tool.routePath);
              const needsTopBorder = index >= 2;
              const needsLeftBorder = index % 2 === 1;
              return (
                <Link
                  key={tool.id}
                  to={tool.routePath}
                  className={`group p-5 sm:p-6 flex flex-col justify-between gap-4 hover:bg-white/[0.03] transition-colors ${
                    needsTopBorder ? 'sm:border-t sm:border-white/10' : ''
                  } ${needsLeftBorder ? 'sm:border-l sm:border-white/10' : ''}`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Icon className="w-4 h-4 text-[#5EEAD4]" aria-hidden="true" />
                      <ArrowUpRight
                        className="w-3.5 h-3.5 text-[#6E7A8D] group-hover:text-white transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="font-display text-[15px] font-bold text-white group-hover:text-[#5EEAD4] transition-colors">
                      {tool.shortTitle}
                    </h3>
                    <p className="text-xs text-[#9AA5B6] leading-relaxed line-clamp-2">
                      {tool.summary}
                    </p>
                  </div>
                  <p className="font-mono text-[11px] text-[#7D899C]">
                    {tool.inputFormatsLabel}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
