import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  MetaLine,
  RelatedLinksBlock,
  SectionBackLink,
  ShareCopyBar,
  SourceProvenanceList,
} from '../../components/knowledge/KnowledgeShared';
import { ACTIVE_FILE_STUDIO_PRODUCTS } from '../../lib/files/core';
import {
  ACCOUNT_REQUIREMENT_LABELS,
  HOW_TO_GUIDES,
  PRICING_MODEL_LABELS,
  getDiscoverAlternatives,
  getDiscoverCategory,
  getDiscoverToolBySlug,
} from '../../data/knowledge';

const SHORTLIST_STORAGE_KEY = 'uvora_discover_shortlist_v1';

function readShortlist(): string[] {
  try {
    const raw = window.localStorage.getItem(SHORTLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export default function DiscoverToolDetailPage() {
  const { slug = '' } = useParams();
  const tool = getDiscoverToolBySlug(slug);

  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(readShortlist().includes(slug));
  }, [slug]);

  const toggleSave = () => {
    const current = readShortlist();
    const next = current.includes(slug)
      ? current.filter((s) => s !== slug)
      : [...current, slug];
    try {
      window.localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage unavailable
    }
    setSaved(next.includes(slug));
  };

  if (!tool) {
    return (
      <div className="max-w-2xl py-16 space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
          Directory entry not found
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          No product profile exists at this address. Browse the full Discover directory instead.
        </p>
        <SectionBackLink to="/discover" label="Back to Discover directory" />
      </div>
    );
  }

  const category = getDiscoverCategory(tool.primaryCategory);
  const alternatives = getDiscoverAlternatives(tool);
  const relatedGuides = tool.relatedGuideSlugs
    .map((s) => HOW_TO_GUIDES.find((g) => g.slug === s))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));
  const relatedStudioTools = tool.relatedUvoraStudioPaths
    .map((p) => ACTIVE_FILE_STUDIO_PRODUCTS.find((t) => t.routePath === p))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <article className="w-full max-w-6xl space-y-10 pb-14 uv-enter">
      <div className="space-y-5">
        <SectionBackLink to="/discover" label="All Discover tools" />

        <header className="border-t-2 border-[#B45309] dark:border-[#FBBF24] border-b border-b-slate-200 dark:border-b-white/10 pt-5 pb-7 space-y-4">
          <MetaLine
            items={[
              category.label,
              PRICING_MODEL_LABELS[tool.pricingModel],
              `Last verified ${tool.lastVerifiedAt}`,
            ]}
            className="text-[#92400E] dark:text-[#FBBF24]"
          />

          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.025em] text-[#0F141E] dark:text-[#F4F6F9] leading-[1.08]">
                {tool.name}
              </h1>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                By {tool.company}
              </p>
              <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                {tool.tagline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={tool.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-4 rounded-[10px] bg-[#B45309] dark:bg-[#FBBF24] text-white dark:text-[#090B10] text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-92 transition-opacity whitespace-nowrap shrink-0"
              >
                <span>Visit official site</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={toggleSave}
                aria-pressed={saved}
                className={`min-h-[42px] px-4 rounded-[10px] border text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  saved
                    ? 'border-[#B45309] dark:border-[#FBBF24] bg-[#B45309]/10 dark:bg-[#FBBF24]/15 text-[#92400E] dark:text-[#FBBF24]'
                    : 'border-slate-300 dark:border-white/15 bg-white dark:bg-[#11151E] text-slate-800 dark:text-[#F4F6F9] hover:border-[#B45309] dark:hover:border-[#FBBF24]'
                }`}
              >
                {saved ? (
                  <BookmarkCheck className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
                ) : (
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{saved ? 'Shortlisted' : 'Shortlist'}</span>
              </button>
            </div>
          </div>

          <ShareCopyBar
            title={`${tool.name} — UVORA Discover`}
            reportPath={`/discover/${tool.slug}`}
          />
        </header>
      </div>

      {/* Main Content + Structured Facts Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-9">
          <section className="space-y-3 max-w-prose">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              Overview
            </h2>
            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
              {tool.description}
            </p>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            <section className="space-y-2.5">
              <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
                Common Use Cases
              </h2>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                {tool.useCases.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            </section>
            <section className="space-y-2.5">
              <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
                Key Capabilities
              </h2>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                {tool.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </section>
          </div>

          <section className="border-t border-b border-slate-200 dark:border-slate-800 py-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              Limitations & What It Does Not Do
            </h2>
            <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5 max-w-prose">
              {tool.limitations.map((lim) => (
                <li key={lim}>{lim}</li>
              ))}
            </ul>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-prose">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Not designed for:{' '}
              </span>
              {tool.whatItDoesNotDo}
            </p>
          </section>

          <section className="space-y-3 max-w-prose">
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              Privacy & Processing Note
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {tool.processingNote}
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium">
              {tool.pricingUrl && (
                <a
                  href={tool.pricingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#92400E] dark:text-[#FBBF24] hover:underline underline-offset-4 inline-flex items-center gap-1"
                >
                  <span>Official pricing</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
              {tool.privacyUrl && (
                <a
                  href={tool.privacyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#92400E] dark:text-[#FBBF24] hover:underline underline-offset-4 inline-flex items-center gap-1"
                >
                  <span>Privacy policy</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
              {tool.termsUrl && (
                <a
                  href={tool.termsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#92400E] dark:text-[#FBBF24] hover:underline underline-offset-4 inline-flex items-center gap-1"
                >
                  <span>Terms of service</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
              {tool.repoUrl && (
                <a
                  href={tool.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#92400E] dark:text-[#FBBF24] hover:underline underline-offset-4 inline-flex items-center gap-1"
                >
                  <span>Source repository</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </section>

          <section className="space-y-2 max-w-prose">
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              Pricing Model
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {tool.pricingSummary}
            </p>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Pricing info checked {tool.pricingCheckedAt} — verify current tiers directly with the vendor.
            </p>
          </section>

          <SourceProvenanceList sources={tool.sources} />
        </div>

        {/* Structured Fact Sheet Rail */}
        <aside className="lg:col-span-4 space-y-8">
          <section
            aria-label="Product fact sheet"
            className="rounded-[10px] border border-slate-200 dark:border-white/10 border-t-2 border-t-[#B45309] dark:border-t-[#FBBF24] p-5 space-y-4 bg-white dark:bg-[#11151E]"
          >
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400">
              Quick Facts
            </h2>
            <dl className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Pricing</dt>
                <dd className="font-medium text-slate-900 dark:text-white text-right">
                  {PRICING_MODEL_LABELS[tool.pricingModel]}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Account</dt>
                <dd className="font-medium text-slate-900 dark:text-white text-right">
                  {ACCOUNT_REQUIREMENT_LABELS[tool.accountRequired]}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Offline use</dt>
                <dd className="font-medium text-slate-900 dark:text-white capitalize text-right">
                  {tool.offlineSupport}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Learning curve</dt>
                <dd className="font-medium text-slate-900 dark:text-white text-right">
                  {tool.learningCurve}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                <dd className="font-medium text-slate-900 dark:text-white capitalize text-right">
                  {tool.productStatus}
                </dd>
              </div>
              {tool.openSourceLicense && (
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400">Licence</dt>
                  <dd className="font-mono text-xs text-slate-900 dark:text-white text-right">
                    {tool.openSourceLicense}
                  </dd>
                </div>
              )}
              <div className="py-2.5 space-y-1">
                <dt className="text-slate-500 dark:text-slate-400 text-xs">Platforms</dt>
                <dd className="font-medium text-slate-900 dark:text-white text-xs leading-relaxed">
                  {tool.platforms.join(', ')}
                </dd>
              </div>
              <div className="py-2.5 space-y-1">
                <dt className="text-slate-500 dark:text-slate-400 text-xs">Best fit</dt>
                <dd className="text-slate-700 dark:text-slate-300 text-xs leading-relaxed">
                  {tool.bestFit}
                </dd>
              </div>
            </dl>
          </section>

          <RelatedLinksBlock
            heading="Compare Alternatives"
            links={alternatives.map((a) => ({
              title: a.name,
              meta: `${PRICING_MODEL_LABELS[a.pricingModel]} · ${a.company}`,
              to: `/discover/${a.slug}`,
            }))}
          />

          <RelatedLinksBlock
            heading="Related How-To Guides"
            links={relatedGuides.map((g) => ({
              title: g.title,
              meta: `${g.difficulty} · ${g.estimatedMinutes} min`,
              to: `/how-to/${g.slug}`,
            }))}
          />

          <RelatedLinksBlock
            heading="Run Locally in File Studio"
            links={relatedStudioTools.map((t) => ({
              title: t.title,
              meta: 'Browser-local UVORA tool',
              to: t.routePath,
            }))}
          />
        </aside>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 pt-5">
        UVORA lists third-party tools editorially for reference. Spot an outdated link, licence, or pricing detail?{' '}
        <Link
          to={`/contact?from=${encodeURIComponent(`/discover/${tool.slug}`)}`}
          className="underline underline-offset-4 hover:text-slate-900 dark:hover:text-white"
        >
          Send a correction note
        </Link>
        .
      </p>
    </article>
  );
}
