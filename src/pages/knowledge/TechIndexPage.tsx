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
      {/* Editorial Coral Digital Magazine Masthead */}
      <header className="border-b-2 border-[#0F141E] dark:border-[#F4F6F9] pb-6 space-y-3">
        <p className="text-xs font-semibold text-[#C23B2B] dark:text-[#FB8072]">
          UVORA Tech · Curated Editorial Magazine
        </p>
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="max-w-3xl space-y-2">
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#0F141E] dark:text-white leading-[1.04]">
              Signal over noise in software, standards, and privacy.
            </h1>
            <p className="text-sm sm:text-base text-[#394150] dark:text-[#CBD2DE] leading-relaxed max-w-[62ch]">
              Source-linked briefings separating confirmed facts from open questions. No recycled press releases or simulated live tickers.
            </p>
          </div>
          <Link
            to="/editorial-policy"
            className="text-xs font-semibold text-[#C23B2B] dark:text-[#FB8072] uv-hairline-link shrink-0"
          >
            Editorial standards &amp; corrections
          </Link>
        </div>
      </header>

      {/* Topic Filter Rail */}
      <nav
        aria-label="Filter Tech topics"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        <button
          type="button"
          onClick={() => setTopic('all')}
          className={`min-h-[36px] px-3.5 rounded-[8px] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
            topic === 'all'
              ? 'bg-[#C23B2B] dark:bg-[#FB8072] text-white dark:text-[#090B10] border-[#C23B2B] dark:border-[#FB8072]'
              : 'bg-transparent text-[#394150] dark:text-[#CBD2DE] border-[#0F141E]/12 dark:border-[#F4F6F9]/12 hover:border-[#C23B2B]/50 dark:hover:border-[#FB8072]/50'
          }`}
        >
          All briefings ({TECH_ARTICLES.length})
        </button>
        {TECH_TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTopic(t)}
            className={`min-h-[36px] px-3.5 rounded-[8px] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              topic === t
                ? 'bg-[#C23B2B] dark:bg-[#FB8072] text-white dark:text-[#090B10] border-[#C23B2B] dark:border-[#FB8072]'
                : 'bg-transparent text-[#394150] dark:text-[#CBD2DE] border-[#0F141E]/12 dark:border-[#F4F6F9]/12 hover:border-[#C23B2B]/50 dark:hover:border-[#FB8072]/50'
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
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 border-b border-[#0F141E]/12 dark:border-[#F4F6F9]/12 pb-10 items-stretch"
        >
          <article className="lg:col-span-7 group space-y-4">
            <Link
              to={`/tech/${lead.slug}`}
              className="block rounded-[12px] overflow-hidden border border-[#0F141E]/10 dark:border-[#F4F6F9]/10"
            >
              <EditorialVisual
                src={EDITORIAL_MEDIA.techMasthead}
                alt="Optical glass prism refracting warm coral light inside a dark matte observatory"
                aspectClass="aspect-[16/9]"
                imgClassName="group-hover:scale-[1.025]"
                priority
              />
            </Link>
            <MetaLine
              items={[lead.topic, lead.articleType, lead.publishedDisplay]}
              className="text-[#C23B2B] dark:text-[#FB8072]"
            />
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-white leading-[1.1]">
              <Link
                to={`/tech/${lead.slug}`}
                className="hover:text-[#C23B2B] dark:hover:text-[#FB8072] transition-colors"
              >
                {lead.headline}
              </Link>
            </h2>
            <p className="text-base text-[#394150] dark:text-[#CBD2DE] leading-relaxed max-w-[65ch]">
              {lead.dek}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5B6475] dark:text-[#8D97A8]">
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

          <div className="lg:col-span-5 divide-y divide-[#0F141E]/12 dark:divide-[#F4F6F9]/12 border-t lg:border-t-0 lg:border-l border-[#0F141E]/12 dark:border-[#F4F6F9]/12 lg:pl-8 flex flex-col justify-between">
            {secondary.map((art) => (
              <article key={art.id} className="py-6 first:pt-6 lg:first:pt-0 last:pb-0 space-y-2.5 flex-1 flex flex-col justify-center">
                <MetaLine
                  items={[art.topic, art.articleType, art.publishedDisplay]}
                  className="text-[#C23B2B] dark:text-[#FB8072]"
                />
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0F141E] dark:text-white leading-snug">
                  <Link
                    to={`/tech/${art.slug}`}
                    className="hover:text-[#C23B2B] dark:hover:text-[#FB8072] transition-colors"
                  >
                    {art.headline}
                  </Link>
                </h3>
                <p className="text-sm text-[#5B6475] dark:text-[#8D97A8] leading-relaxed line-clamp-3">
                  {art.dek}
                </p>
                <p className="text-xs text-[#5B6475] dark:text-[#8D97A8]">
                  By {getAuthorById(art.authorId).name}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Tier 3: Editorial Ledger Rows */}
      <section aria-label="Briefing archive" className="space-y-4">
        <h2 className="text-xs font-semibold text-[#5B6475] dark:text-[#8D97A8]">
          {topic === 'all' ? 'More Published Briefings' : topic}
        </h2>
        <div className="divide-y divide-[#0F141E]/10 dark:divide-[#F4F6F9]/10 border-t border-b border-[#0F141E]/14 dark:border-[#F4F6F9]/14">
          {rest.map((art) => (
            <article
              key={art.id}
              className="py-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-baseline hover:bg-[#C23B2B]/[0.02] dark:hover:bg-[#FB8072]/[0.025] -mx-2 px-2 transition-colors"
            >
              <p className="md:col-span-2 font-mono text-xs tabular-nums text-[#5B6475] dark:text-[#8D97A8]">
                {art.publishedDisplay}
              </p>
              <div className="md:col-span-8 space-y-1">
                <MetaLine
                  items={[art.topic, art.articleType]}
                  className="text-[#C23B2B] dark:text-[#FB8072]"
                />
                <h3 className="font-display text-lg font-bold text-[#0F141E] dark:text-white">
                  <Link
                    to={`/tech/${art.slug}`}
                    className="hover:text-[#C23B2B] dark:hover:text-[#FB8072] transition-colors"
                  >
                    {art.headline}
                  </Link>
                </h3>
                <p className="text-sm text-[#5B6475] dark:text-[#8D97A8] leading-relaxed max-w-[65ch]">
                  {art.dek}
                </p>
              </div>
              <div className="md:col-span-2 md:flex md:justify-end">
                <Link
                  to={`/tech/${art.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#C23B2B] dark:text-[#FB8072] uv-hairline-link"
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
