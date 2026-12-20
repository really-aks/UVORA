import { ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { EDITORIAL_MEDIA } from '../../assets/editorial';
import { MetaLine } from '../../components/knowledge/KnowledgeShared';
import { EditorialVisual } from '../../components/ui/EditorialVisual';
import { SpotlightCard } from '../../components/ui/SpotlightCard';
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
    <div className="w-full space-y-8 pb-12">
      {/* Top-Lit Editorial Coral Digital Magazine Masthead */}
      <header className="rounded-[22px] glass-lit uv-specular-top p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="uv-spec-label text-[#C23B2B] dark:text-[#FB8072]">
            UVORA Tech · Curated Editorial Magazine
          </p>
          <Link
            to="/editorial-policy"
            className="text-xs font-semibold text-[#C23B2B] dark:text-[#FB8072] uv-hairline-link shrink-0"
          >
            Editorial standards &amp; corrections
          </Link>
        </div>
        <div className="max-w-3xl space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.03em] text-[#0B1120] dark:text-white leading-[1.06] text-balance">
            Signal over noise in software, standards, and privacy.
          </h1>
          <p className="text-sm sm:text-[15px] text-[#46536B] dark:text-[#94A3B8] leading-relaxed max-w-[62ch]">
            Source-linked briefings separating confirmed facts from open questions. No recycled press releases or simulated live tickers.
          </p>
        </div>
      </header>

      {/* Topic Filter Pill Rail */}
      <nav
        aria-label="Filter Tech topics"
        className="rounded-[16px] glass-frosted p-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
      >
        <button
          type="button"
          onClick={() => setTopic('all')}
          className={`min-h-[36px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-all active:scale-[0.98] ${
            topic === 'all'
              ? 'bg-[#C23B2B] dark:bg-[#FB8072] text-white dark:text-[#05070C] border-[#C23B2B] dark:border-[#FB8072] shadow-sm'
              : 'bg-transparent text-[#334155] dark:text-[#CBD5E1] border-transparent hover:bg-[#0B1120]/[0.05] dark:hover:bg-white/[0.06]'
          }`}
        >
          All briefings ({TECH_ARTICLES.length})
        </button>
        {TECH_TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTopic(t)}
            className={`min-h-[36px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-all active:scale-[0.98] ${
              topic === t
                ? 'bg-[#C23B2B] dark:bg-[#FB8072] text-white dark:text-[#05070C] border-[#C23B2B] dark:border-[#FB8072] shadow-sm'
                : 'bg-transparent text-[#334155] dark:text-[#CBD5E1] border-transparent hover:bg-[#0B1120]/[0.05] dark:hover:bg-white/[0.06]'
            }`}
          >
            {t}
          </button>
        ))}
      </nav>

      {/* Tier 1 Lead Feature + Tier 2 Secondary Stack */}
      {lead && (
        <section
          aria-label="Featured briefings"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
        >
          <SpotlightCard
            spotColor="rgba(251, 128, 114, 0.16)"
            className="lg:col-span-7 p-5 sm:p-6 group"
          >
            <article className="h-full flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <Link
                  to={`/tech/${lead.slug}`}
                  className="block rounded-[14px] overflow-hidden border border-[#0B1120]/10 dark:border-white/10"
                >
                  <EditorialVisual
                    src={EDITORIAL_MEDIA.techMasthead}
                    alt="Optical glass prism refracting warm coral light inside a dark matte observatory"
                    aspectClass="aspect-[16/9]"
                    imgClassName="group-hover:scale-[1.03] transition-transform duration-500"
                    priority
                  />
                </Link>
                <MetaLine
                  items={[lead.topic, lead.articleType, lead.publishedDisplay]}
                  className="text-[#C23B2B] dark:text-[#FB8072]"
                />
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0B1120] dark:text-white leading-[1.12]">
                  <Link
                    to={`/tech/${lead.slug}`}
                    className="hover:text-[#C23B2B] dark:hover:text-[#FB8072] transition-colors"
                  >
                    {lead.headline}
                  </Link>
                </h2>
                <p className="text-sm sm:text-[15px] text-[#46536B] dark:text-[#94A3B8] leading-relaxed max-w-[65ch]">
                  {lead.dek}
                </p>
              </div>
              <div className="pt-3 border-t border-[#0B1120]/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-3 text-xs text-[#525D70] dark:text-[#94A3B8]">
                <span>By {getAuthorById(lead.authorId).name}</span>
                <Link
                  to={`/tech/${lead.slug}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#C23B2B] dark:text-[#FB8072] uv-hairline-link"
                >
                  <span>Read briefing</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          </SpotlightCard>

          <div className="lg:col-span-5 flex flex-col gap-5">
            {secondary.map((art) => (
              <SpotlightCard
                key={art.id}
                spotColor="rgba(251, 128, 114, 0.14)"
                interactive
                className="flex-1 p-5 sm:p-6"
              >
                <article className="h-full flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    <MetaLine
                      items={[art.topic, art.articleType, art.publishedDisplay]}
                      className="text-[#C23B2B] dark:text-[#FB8072]"
                    />
                    <h3 className="font-display text-xl font-bold text-[#0B1120] dark:text-white leading-snug">
                      <Link
                        to={`/tech/${art.slug}`}
                        className="hover:text-[#C23B2B] dark:hover:text-[#FB8072] transition-colors"
                      >
                        {art.headline}
                      </Link>
                    </h3>
                    <p className="text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed line-clamp-3">
                      {art.dek}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[#0B1120]/8 dark:border-white/8 flex items-center justify-between gap-2 text-xs text-[#525D70] dark:text-[#94A3B8]">
                    <span>By {getAuthorById(art.authorId).name}</span>
                    <Link
                      to={`/tech/${art.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#C23B2B] dark:text-[#FB8072] hover:underline underline-offset-4"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </SpotlightCard>
            ))}
          </div>
        </section>
      )}

      {/* Tier 3: Glass Editorial Archive Ledger */}
      <section aria-label="Briefing archive" className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="uv-spec-label text-[#525D70] dark:text-[#94A3B8]">
            {topic === 'all' ? 'More Published Briefings' : topic}
          </h2>
          <span className="font-mono text-xs tabular-nums text-[#525D70] dark:text-[#94A3B8]">
            {rest.length} {rest.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <div className="rounded-[20px] glass-frosted divide-y divide-[#0B1120]/8 dark:divide-white/8 overflow-hidden">
          {rest.map((art) => (
            <article
              key={art.id}
              className="p-5 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-3 items-baseline hover:bg-[#C23B2B]/[0.03] dark:hover:bg-[#FB8072]/[0.035] transition-colors"
            >
              <p className="md:col-span-2 font-mono text-xs tabular-nums text-[#525D70] dark:text-[#94A3B8]">
                {art.publishedDisplay}
              </p>
              <div className="md:col-span-8 space-y-1">
                <MetaLine
                  items={[art.topic, art.articleType]}
                  className="text-[#C23B2B] dark:text-[#FB8072]"
                />
                <h3 className="font-display text-lg font-bold text-[#0B1120] dark:text-white">
                  <Link
                    to={`/tech/${art.slug}`}
                    className="hover:text-[#C23B2B] dark:hover:text-[#FB8072] transition-colors"
                  >
                    {art.headline}
                  </Link>
                </h3>
                <p className="text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed max-w-[65ch]">
                  {art.dek}
                </p>
              </div>
              <div className="md:col-span-2 md:flex md:justify-end">
                <Link
                  to={`/tech/${art.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#C23B2B] dark:text-[#FB8072] uv-hairline-link whitespace-nowrap"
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
