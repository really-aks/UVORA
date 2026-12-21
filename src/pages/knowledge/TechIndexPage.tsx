import { ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { EDITORIAL_MEDIA } from '../../assets/editorial';
import { MetaLine } from '../../components/knowledge/KnowledgeShared';
import { EditorialVisual } from '../../components/ui/EditorialVisual';
import { TECH_ARTICLES, TECH_TOPICS, getAuthorById } from '../../data/knowledge';
import type { TechTopic } from '../../types/knowledge';

export default function TechIndexPage() {
  const [topic, setTopic] = useState<'all' | TechTopic>('all');

  const filtered = useMemo(() => {
    const base = [...TECH_ARTICLES].sort((a, b) =>
      b.publishedAt.localeCompare(a.publishedAt)
    );
    return topic === 'all' ? base : base.filter((a) => a.topic === topic);
  }, [topic]);

  const lead = topic === 'all' ? filtered[0] : undefined;
  const secondary = topic === 'all' ? filtered.slice(1, 3) : [];
  const rest = topic === 'all' ? filtered.slice(3) : filtered;

  return (
    <div className="w-full space-y-10 pb-14">
      {/* Double-Rule Broadsheet Masthead */}
      <header className="pt-6 pb-8 border-t-2 border-b border-[#141821]/85 dark:border-white/75 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-[#B91C1C] dark:text-[#F87171]">
            UVORA Tech · Independent briefings
          </span>
          <Link
            to="/editorial-policy"
            className="font-semibold text-[#B91C1C] dark:text-[#F87171] uv-hairline-link shrink-0"
          >
            Editorial standards &amp; corrections
          </Link>
        </div>
        <div className="max-w-3xl space-y-2.5">
          <h1 className="font-serif text-[clamp(2.2rem,4.5vw,3.4rem)] font-medium tracking-[-0.025em] text-[#141821] dark:text-[#F2F4F7] leading-[1.05] text-balance">
            Signal over noise in software, standards, and privacy.
          </h1>
          <p className="text-[15.5px] text-[#4C5565] dark:text-[#9AA5B6] leading-[1.65] max-w-[62ch]">
            Source-linked briefings separating confirmed facts from open questions. No recycled press releases or simulated live tickers.
          </p>
        </div>
      </header>

      {/* Minimal Underline Topic Rail */}
      <nav
        aria-label="Filter Tech topics"
        className="flex items-center gap-5 border-b border-[#141821]/[0.1] dark:border-white/[0.1] overflow-x-auto no-scrollbar"
      >
        {[
          { value: 'all' as const, label: 'All briefings', count: TECH_ARTICLES.length },
          ...TECH_TOPICS.map((t) => ({
            value: t,
            label: t,
            count: TECH_ARTICLES.filter((a) => a.topic === t).length,
          })),
        ].map((opt) => {
          const active = topic === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setTopic(opt.value)}
              aria-pressed={active}
              className={`relative pb-3 inline-flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'text-[#B91C1C] dark:text-[#F87171] font-semibold'
                  : 'text-[#586071] dark:text-[#939CAD] hover:text-[#141821] dark:hover:text-white font-medium'
              }`}
            >
              <span>{opt.label}</span>
              <span className="font-mono text-[10.5px] tabular-nums opacity-70">
                {opt.count}
              </span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#B91C1C] dark:bg-[#F87171]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Asymmetric Magazine Spread */}
      {lead && (
        <section
          aria-label="Featured briefings"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-10 border-b border-[#141821]/[0.12] dark:border-white/[0.12]"
        >
          <article className="lg:col-span-7 space-y-4 group">
            <Link
              to={`/tech/${lead.slug}`}
              className="block rounded-[8px] overflow-hidden border border-[#141821]/10 dark:border-white/10"
            >
              <EditorialVisual
                src={EDITORIAL_MEDIA.techMasthead}
                alt="Editorial optical refraction visual representing technology analysis"
                aspectClass="aspect-[16/10]"
                imgClassName="group-hover:scale-[1.02] transition-transform duration-500"
                priority
              />
            </Link>
            <MetaLine
              items={[lead.topic, lead.articleType, lead.publishedDisplay]}
              className="text-[#B91C1C] dark:text-[#F87171]"
            />
            <h2 className="font-serif text-2xl sm:text-[2.1rem] font-medium tracking-[-0.02em] text-[#141821] dark:text-[#F2F4F7] leading-[1.12]">
              <Link
                to={`/tech/${lead.slug}`}
                className="hover:text-[#B91C1C] dark:hover:text-[#F87171] transition-colors"
              >
                {lead.headline}
              </Link>
            </h2>
            <p className="text-[15px] text-[#4C5565] dark:text-[#9AA5B6] leading-relaxed max-w-[65ch]">
              {lead.dek}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-[#586071] dark:text-[#8D97A7]">
              <span>By {getAuthorById(lead.authorId).name}</span>
              <Link
                to={`/tech/${lead.slug}`}
                className="inline-flex items-center gap-1.5 font-semibold text-[#B91C1C] dark:text-[#F87171] uv-hairline-link"
              >
                <span>Read briefing</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </article>

          <div className="lg:col-span-5 lg:pl-8 lg:border-l lg:border-[#141821]/[0.12] dark:lg:border-white/[0.12] divide-y divide-[#141821]/[0.1] dark:divide-white/[0.1]">
            {secondary.map((art) => (
              <article key={art.id} className="py-6 first:pt-0 last:pb-0 space-y-2.5">
                <MetaLine
                  items={[art.topic, art.articleType, art.publishedDisplay]}
                  className="text-[#B91C1C] dark:text-[#F87171]"
                />
                <h3 className="font-serif text-2xl font-medium text-[#141821] dark:text-[#F2F4F7] leading-snug">
                  <Link
                    to={`/tech/${art.slug}`}
                    className="hover:text-[#B91C1C] dark:hover:text-[#F87171] transition-colors"
                  >
                    {art.headline}
                  </Link>
                </h3>
                <p className="text-sm text-[#4C5565] dark:text-[#9AA5B6] leading-relaxed">
                  {art.dek}
                </p>
                <div className="pt-1 flex items-center justify-between gap-2 text-xs text-[#586071] dark:text-[#8D97A7]">
                  <span>By {getAuthorById(art.authorId).name}</span>
                  <Link
                    to={`/tech/${art.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] dark:text-[#F87171] hover:underline underline-offset-4"
                  >
                    <span>Open</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Chronological Archive Ledger */}
      <section aria-label="Briefing archive" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-[#141821] dark:text-[#F2F4F7]">
            {topic === 'all' ? 'Published archive' : topic}
          </h2>
          <span className="font-mono text-xs tabular-nums text-[#586071] dark:text-[#8D97A7]">
            {rest.length} {rest.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <div className="divide-y divide-[#141821]/[0.1] dark:divide-white/[0.1] border-t border-b border-[#141821]/[0.1] dark:border-white/[0.1]">
          {rest.map((art) => (
            <article
              key={art.id}
              className="py-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-baseline hover:bg-[#141821]/[0.02] dark:hover:bg-white/[0.02] -mx-3 px-3 rounded-[8px] transition-colors"
            >
              <p className="md:col-span-2 font-mono text-xs tabular-nums text-[#586071] dark:text-[#8D97A7]">
                {art.publishedDisplay}
              </p>
              <div className="md:col-span-8 space-y-1">
                <MetaLine
                  items={[art.topic, art.articleType]}
                  className="text-[#B91C1C] dark:text-[#F87171]"
                />
                <h3 className="font-serif text-xl font-medium text-[#141821] dark:text-[#F2F4F7]">
                  <Link
                    to={`/tech/${art.slug}`}
                    className="hover:text-[#B91C1C] dark:hover:text-[#F87171] transition-colors"
                  >
                    {art.headline}
                  </Link>
                </h3>
                <p className="text-sm text-[#4C5565] dark:text-[#9AA5B6] leading-relaxed max-w-[65ch]">
                  {art.dek}
                </p>
              </div>
              <div className="md:col-span-2 md:flex md:justify-end">
                <Link
                  to={`/tech/${art.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171] uv-hairline-link whitespace-nowrap"
                >
                  <span>Open</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
