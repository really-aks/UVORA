import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { type KeyboardEvent, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  DISCOVER_CATEGORIES,
  DISCOVER_COLLECTIONS,
  DISCOVER_TOOLS,
  PRICING_MODEL_LABELS,
  getDiscoverCategory,
} from '../../data/knowledge';
import { SectionHeader } from '../ui/SectionHeader';

/**
 * Editorial Software Catalog Band — uses scannable horizontal hairline rows
 * instead of repetitive boxed cards.
 */
export function HomeDiscoverBand() {
  const [filter, setFilter] = useState<string>('featured');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const tabs = useMemo(() => {
    const present = new Set(DISCOVER_TOOLS.map((t) => t.primaryCategory));
    const cats = DISCOVER_CATEGORIES.filter((c) => present.has(c.id)).slice(0, 4);
    return [
      { id: 'featured', label: 'Featured' },
      ...cats.map((c) => ({ id: c.id, label: c.shortLabel })),
    ];
  }, []);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabs.length - 1;
    if (nextIndex === -1) return;
    event.preventDefault();
    setFilter(tabs[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  const visible = useMemo(() => {
    if (filter === 'featured') {
      const preferred = ['ollama', 'obsidian', 'bitwarden', 'notion', 'logseq', 'chatgpt'];
      const picked = preferred
        .map((slug) => DISCOVER_TOOLS.find((t) => t.slug === slug))
        .filter((t): t is (typeof DISCOVER_TOOLS)[number] => Boolean(t));
      if (picked.length >= 6) return picked.slice(0, 6);
      const rest = DISCOVER_TOOLS.filter((t) => !picked.some((p) => p.id === t.id));
      return [...picked, ...rest].slice(0, 6);
    }
    return DISCOVER_TOOLS.filter((t) => t.primaryCategory === filter).slice(0, 6);
  }, [filter]);

  return (
    <section
      id="home-discover"
      aria-labelledby="home-discover-heading"
      className="space-y-6"
    >
      <SectionHeader
        id="home-discover-heading"
        eyebrow="02 / Discover"
        meta={`${DISCOVER_TOOLS.length} profiles`}
        title="Independent software directory"
        description="Real-world tools, open-source utilities, and desktop apps indexed with official links, pricing tiers, and transparent caveats."
        accentClass="text-[#B45309] dark:text-[#F59E0B]"
        actionLabel="Browse full directory"
        actionTo="/discover"
      />

      {/* Minimal Underline Filter Bar */}
      <div
        role="tablist"
        aria-label="Filter Discover directory"
        className="flex items-center gap-5 border-b border-[#141821]/[0.1] dark:border-white/[0.1] overflow-x-auto no-scrollbar"
      >
        {tabs.map((tab, index) => {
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
              className={`relative pb-3 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'text-[#B45309] dark:text-[#F59E0B] font-semibold'
                  : 'text-[#586071] dark:text-[#939CAD] hover:text-[#141821] dark:hover:text-white'
              }`}
            >
              {tab.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#B45309] dark:bg-[#F59E0B]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Hairline Catalog Ledger */}
      <div className="divide-y divide-[#141821]/[0.1] dark:divide-white/[0.1] border-b border-[#141821]/[0.1] dark:border-white/[0.1]">
        {visible.map((tool) => {
          const cat = getDiscoverCategory(tool.primaryCategory);
          return (
            <Link
              key={tool.id}
              to={`/discover/${tool.slug}`}
              className="group py-4 sm:py-5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-baseline hover:bg-[#141821]/[0.02] dark:hover:bg-white/[0.025] -mx-3 px-3 rounded-[8px] transition-colors"
            >
              <div className="md:col-span-5 flex items-baseline gap-3 min-w-0">
                <h3 className="font-display text-[17px] font-bold text-[#141821] dark:text-[#F2F4F7] group-hover:text-[#B45309] dark:group-hover:text-[#F59E0B] transition-colors truncate">
                  {tool.name}
                </h3>
                <span className="text-xs text-[#586071] dark:text-[#8D97A7] truncate shrink-0">
                  {tool.company}
                </span>
              </div>
              <p className="md:col-span-4 text-sm text-[#4C5565] dark:text-[#9AA5B6] line-clamp-1">
                {tool.tagline}
              </p>
              <div className="md:col-span-3 flex items-center md:justify-end gap-3 text-xs font-mono text-[#586071] dark:text-[#8D97A7] tabular-nums">
                <span className="truncate">{cat.shortLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="shrink-0">{PRICING_MODEL_LABELS[tool.pricingModel]}</span>
                <ArrowUpRight
                  className="w-4 h-4 shrink-0 text-[#586071] group-hover:text-[#B45309] dark:group-hover:text-[#F59E0B] transition-colors"
                  aria-hidden="true"
                />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Starter Collections Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
        {DISCOVER_COLLECTIONS.slice(0, 3).map((col) => (
          <Link
            key={col.id}
            to="/discover#discover-collections-heading"
            className="group space-y-1.5 pt-3 border-t border-[#B45309]/30 dark:border-[#F59E0B]/30"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#141821] dark:text-[#F2F4F7] group-hover:text-[#B45309] dark:group-hover:text-[#F59E0B] transition-colors">
                {col.title}
              </h3>
              <ArrowRight className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F59E0B] opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
            </div>
            <p className="text-xs text-[#586071] dark:text-[#939CAD] leading-relaxed line-clamp-2">
              {col.summary}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
