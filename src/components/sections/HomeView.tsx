import { type FormEvent, useState } from 'react';
import { ArrowRight, ArrowUpRight, Search, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { EDITORIAL_MEDIA } from '../../assets/editorial';
import { MetaLine } from '../knowledge/KnowledgeShared';
import { EditorialVisual } from '../ui/EditorialVisual';
import {
  DISCOVER_CATEGORIES,
  DISCOVER_TOOLS,
  EXPLAINER_ARTICLES,
  HOW_TO_GUIDES,
  PRICING_MODEL_LABELS,
  TECH_ARTICLES,
  getDiscoverCategory,
} from '../../data/knowledge';
import {
  ACTIVE_FILE_STUDIO_PRODUCTS,
  FILE_STUDIO_CATEGORIES,
} from '../../lib/files/core';

export function HomeView() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const featuredStudioTools = ACTIVE_FILE_STUDIO_PRODUCTS.filter((t) => t.featured).slice(0, 6);
  const featuredDiscover = DISCOVER_TOOLS.slice(0, 6);
  const featuredGuides = HOW_TO_GUIDES.slice(0, 4);
  const leadTech = TECH_ARTICLES[0];
  const secondaryTech = TECH_ARTICLES.slice(1, 3);
  const featuredExplainers = EXPLAINER_ARTICLES.slice(0, 3);

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <div className="w-full space-y-20 lg:space-y-24 pb-8">
      {/* 1. Split Architectural Hero — Electric Violet Brand Identity */}
      <section aria-labelledby="home-hero-title" className="space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left: Flagship headline + Universal Search */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-8 py-1">
            <div className="space-y-5 uv-enter">
              <h1
                id="home-hero-title"
                className="font-display text-[clamp(2.35rem,4.4vw,3.9rem)] font-bold tracking-[-0.03em] text-[#0F141E] dark:text-[#F4F6F9] leading-[1.04] text-balance"
              >
                Fluid tools and independent knowledge, under one roof.
              </h1>
              <p className="text-base sm:text-lg text-[#394150] dark:text-[#CBD2DE] leading-[1.6] max-w-[56ch]">
                Process private files directly in your browser with File &amp; Document Studio — or explore verified software listings, original How-To guides, source-linked Tech briefings, and evergreen Explainers.
              </p>
            </div>

            <div className="space-y-5 uv-enter-delay-1">
              <form
                onSubmit={handleSearchSubmit}
                role="search"
                aria-label="Search all UVORA tools and knowledge"
                className="max-w-xl"
              >
                <label htmlFor="home-unified-search" className="sr-only">
                  Search tools, Discover products, How-To guides, Tech briefings, and Explainers
                </label>
                <div className="flex flex-col sm:flex-row items-stretch gap-2 p-1.5 rounded-[18px] sm:rounded-full glass-crystal">
                  <div className="relative flex-1 min-w-0">
                    <Search
                      className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525D70] dark:text-[#93A0B8] pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="home-unified-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search PDFs, CSV, passkeys, guides, or tools…"
                      className="w-full min-h-[44px] rounded-full bg-transparent pl-10 pr-4 text-sm sm:text-[15px] text-[#0F141E] dark:text-white placeholder:text-[#525D70] dark:placeholder:text-[#93A0B8] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/50 dark:focus:ring-[#A78BFA]/50 transition-shadow"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] px-6 rounded-full aurora-cta text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] dark:focus-visible:ring-[#A78BFA]"
                  >
                    Search
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#5B6475] dark:text-[#8D97A8]">
                <span>Quick jumps:</span>
                <Link
                  to="/spaces/tools/pdf-viewer"
                  className="text-[#0F141E] dark:text-[#F4F6F9] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors uv-hairline-link"
                >
                  PDF Viewer
                </Link>
                <Link
                  to="/spaces/tools/csv-tsv-viewer"
                  className="text-[#0F141E] dark:text-[#F4F6F9] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors uv-hairline-link"
                >
                  CSV Studio
                </Link>
                <Link
                  to="/spaces/tools/image-converter"
                  className="text-[#0F141E] dark:text-[#F4F6F9] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors uv-hairline-link"
                >
                  Image Converter
                </Link>
                <Link
                  to="/discover"
                  className="text-[#0F141E] dark:text-[#F4F6F9] hover:text-[#B45309] dark:hover:text-[#FBBF24] transition-colors uv-hairline-link"
                >
                  Discover Directory
                </Link>
              </div>
            </div>
          </div>

          {/* Right: Liquid Glass Framed Focal Visual */}
          <div className="lg:col-span-5 uv-enter-delay-2">
            <div className="group h-full p-1.5 rounded-[24px] glass-crystal overflow-hidden">
              <div className="h-full rounded-[19px] overflow-hidden">
                <EditorialVisual
                  src={EDITORIAL_MEDIA.heroArchitecture}
                  alt="Minimalist architectural pavilion with dark basalt, brushed aluminum, and fluted glass catching subtle electric violet light"
                  aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[340px]"
                  imgClassName="group-hover:scale-[1.03]"
                  priority
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2. Section Index Strip — Liquid Glass Dock Rail */}
        <div
          aria-label="Explore UVORA sections"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 rounded-[20px] glass-frosted overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-[#0F141E]/8 dark:divide-white/10"
        >
          <Link
            to="/files"
            className="group py-4 sm:px-4 first:pl-0 flex flex-col gap-1 transition-colors hover:bg-[#0F141E]/[0.02] dark:hover:bg-white/[0.02]"
          >
            <span className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
              {ACTIVE_FILE_STUDIO_PRODUCTS.length} tools
            </span>
            <span className="font-display text-base font-bold text-[#0F141E] dark:text-white inline-flex items-center justify-between gap-2">
              <span>File Studio</span>
              <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/discover"
            className="group py-4 pl-4 sm:px-4 flex flex-col gap-1 transition-colors hover:bg-[#0F141E]/[0.02] dark:hover:bg-white/[0.02]"
          >
            <span className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] tabular-nums">
              {DISCOVER_TOOLS.length} products
            </span>
            <span className="font-display text-base font-bold text-[#0F141E] dark:text-white inline-flex items-center justify-between gap-2">
              <span>Discover</span>
              <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/how-to"
            className="group py-4 sm:px-4 flex flex-col gap-1 transition-colors hover:bg-[#0F141E]/[0.02] dark:hover:bg-white/[0.02]"
          >
            <span className="text-xs font-semibold text-[#15803D] dark:text-[#4ADE80] tabular-nums">
              {HOW_TO_GUIDES.length} guides
            </span>
            <span className="font-display text-base font-bold text-[#0F141E] dark:text-white inline-flex items-center justify-between gap-2">
              <span>How-To</span>
              <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-[#15803D] dark:text-[#4ADE80]" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/tech"
            className="group py-4 pl-4 sm:px-4 flex flex-col gap-1 transition-colors hover:bg-[#0F141E]/[0.02] dark:hover:bg-white/[0.02]"
          >
            <span className="text-xs font-semibold text-[#C23B2B] dark:text-[#FB8072] tabular-nums">
              {TECH_ARTICLES.length} briefings
            </span>
            <span className="font-display text-base font-bold text-[#0F141E] dark:text-white inline-flex items-center justify-between gap-2">
              <span>Tech</span>
              <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-[#C23B2B] dark:text-[#FB8072]" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/explainers"
            className="col-span-2 sm:col-span-1 group py-4 sm:px-4 last:pr-0 flex flex-col gap-1 transition-colors hover:bg-[#0F141E]/[0.02] dark:hover:bg-white/[0.02]"
          >
            <span className="text-xs font-semibold text-[#3730A3] dark:text-[#A5B4FC] tabular-nums">
              {EXPLAINER_ARTICLES.length} essays
            </span>
            <span className="font-display text-base font-bold text-[#0F141E] dark:text-white inline-flex items-center justify-between gap-2">
              <span>Explainers</span>
              <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-[#3730A3] dark:text-[#A5B4FC]" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </section>

      {/* 3. File & Document Studio — Technical Teal Asymmetric Split */}
      <section aria-labelledby="home-studio-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
              01. Active Studio · Browser-local
            </p>
            <h2
              id="home-studio-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-white leading-[1.08] text-balance"
            >
              File &amp; Document Studio
            </h2>
            <p className="text-sm sm:text-[15px] text-[#394150] dark:text-[#CBD2DE] leading-relaxed">
              {ACTIVE_FILE_STUDIO_PRODUCTS.length} verified utilities across {FILE_STUDIO_CATEGORIES.length} categories for PDFs, spreadsheets, documents, images, ZIP archives, and structured text. Every byte stays in your browser memory.
            </p>
          </div>

          <div className="group rounded-[12px] overflow-hidden border border-[#0F141E]/10 dark:border-[#F4F6F9]/10">
            <EditorialVisual
              src={EDITORIAL_MEDIA.studioWorkspace}
              alt="Overhead minimalist composition of archival cotton paper, anodized aluminum ruler, and optical glass lens on dark slate"
              aspectClass="aspect-[16/10]"
              imgClassName="group-hover:scale-[1.025]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Link
              to="/files"
              className="min-h-[42px] px-5 rounded-[10px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] text-white dark:text-[#090B10] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <span>Launch Studio</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/files/tools"
              className="text-sm font-medium text-[#394150] dark:text-[#CBD2DE] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors uv-hairline-link"
            >
              Browse all {ACTIVE_FILE_STUDIO_PRODUCTS.length} tools
            </Link>
          </div>
        </div>

        {/* Structured horizontal ledger of featured tools */}
        <div className="lg:col-span-7 border-t border-[#0F141E]/14 dark:border-[#F4F6F9]/14 divide-y divide-[#0F141E]/10 dark:divide-[#F4F6F9]/10">
          {featuredStudioTools.map((tool, index) => (
            <Link
              key={tool.id}
              to={tool.routePath}
              className="group py-5 flex items-start justify-between gap-4 hover:bg-[#0F766E]/[0.03] dark:hover:bg-[#2DD4BF]/[0.04] -mx-3 px-3 rounded-[8px] transition-colors"
            >
              <div className="flex items-baseline gap-4 min-w-0">
                <span className="font-mono text-xs tabular-nums text-[#5B6475] dark:text-[#8D97A8] shrink-0">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 space-y-1">
                  <h3 className="font-display text-lg font-bold text-[#0F141E] dark:text-white group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-sm text-[#5B6475] dark:text-[#8D97A8] leading-relaxed line-clamp-2 max-w-[54ch]">
                    {tool.summary}
                  </p>
                  <p className="font-mono text-[11px] text-[#5B6475] dark:text-[#8D97A8] pt-0.5">
                    {tool.inputFormatsLabel}
                  </p>
                </div>
              </div>
              <ArrowUpRight
                className="w-4 h-4 shrink-0 mt-1.5 text-[#5B6475] dark:text-[#8D97A8] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Discover Directory — Warm Amber Inverted Split */}
      <section aria-labelledby="home-discover-heading" className="pt-14 border-t border-[#0F141E]/10 dark:border-[#F4F6F9]/10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-7 order-2 lg:order-1 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
              02. Independent Directory · Official links only
            </p>
            <h2
              id="home-discover-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-white leading-[1.08]"
            >
              Discover Trusted Software
            </h2>
            <p className="text-sm sm:text-[15px] text-[#394150] dark:text-[#CBD2DE] leading-relaxed max-w-[58ch]">
              {DISCOVER_TOOLS.length} real tools indexed across {DISCOVER_CATEGORIES.length} categories with pricing transparency, offline capability notes, and honest limitations — zero fake ratings.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 divide-y divide-[#0F141E]/10 dark:divide-[#F4F6F9]/10 border-t border-[#0F141E]/12 dark:border-[#F4F6F9]/12">
            {featuredDiscover.map((tool) => {
              const cat = getDiscoverCategory(tool.primaryCategory);
              return (
                <Link
                  key={tool.id}
                  to={`/discover/${tool.slug}`}
                  className="group py-4 flex flex-col gap-1 border-b border-[#0F141E]/10 dark:border-[#F4F6F9]/10 sm:border-b-0 hover:bg-[#B45309]/[0.03] dark:hover:bg-[#FBBF24]/[0.03] -mx-2 px-2 transition-colors"
                >
                  <MetaLine items={[cat.shortLabel, PRICING_MODEL_LABELS[tool.pricingModel]]} />
                  <span className="font-display text-base font-bold text-[#0F141E] dark:text-white group-hover:text-[#B45309] dark:group-hover:text-[#FBBF24] transition-colors inline-flex items-center justify-between gap-2">
                    <span>{tool.name}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
                  </span>
                  <span className="text-xs text-[#5B6475] dark:text-[#8D97A8] line-clamp-1">
                    {tool.tagline}
                  </span>
                </Link>
              );
            })}
          </div>

          <div>
            <Link
              to="/discover"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#B45309] dark:text-[#FBBF24] uv-hairline-link"
            >
              <span>Explore all {DISCOVER_TOOLS.length} directory entries</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 order-1 lg:order-2">
          <div className="group rounded-[12px] overflow-hidden border border-[#0F141E]/10 dark:border-[#F4F6F9]/10">
            <EditorialVisual
              src={EDITORIAL_MEDIA.discoverEditorial}
              alt="Precision brushed steel, matte ceramic, and smoked glass modular blocks on limestone with warm amber edge light"
              aspectClass="aspect-[4/3]"
              imgClassName="group-hover:scale-[1.025]"
            />
          </div>
        </div>
      </section>

      {/* 5. UVORA Tech — Coral Digital Magazine Broadsheet Band */}
      {leadTech && (
        <section
          aria-labelledby="home-tech-heading"
          className="pt-14 border-t border-[#0F141E]/10 dark:border-[#F4F6F9]/10 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#C23B2B] dark:text-[#FB8072]">
                03. Editorial Magazine · Primary sources cited
              </p>
              <h2
                id="home-tech-heading"
                className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-white leading-[1.08]"
              >
                UVORA Tech
              </h2>
            </div>
            <Link
              to="/tech"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C23B2B] dark:text-[#FB8072] uv-hairline-link shrink-0"
            >
              <span>All briefings</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <article className="lg:col-span-7 group flex flex-col gap-4">
              <Link
                to={`/tech/${leadTech.slug}`}
                className="block rounded-[12px] overflow-hidden border border-[#0F141E]/10 dark:border-[#F4F6F9]/10"
              >
                <EditorialVisual
                  src={EDITORIAL_MEDIA.techMasthead}
                  alt="Optical glass prism refracting warm coral light inside a matte titanium observatory frame"
                  aspectClass="aspect-[16/9]"
                  imgClassName="group-hover:scale-[1.025]"
                />
              </Link>
              <div className="space-y-2">
                <MetaLine
                  items={[leadTech.topic, leadTech.articleType, leadTech.publishedDisplay]}
                  className="text-[#C23B2B] dark:text-[#FB8072]"
                />
                <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0F141E] dark:text-white leading-tight">
                  <Link
                    to={`/tech/${leadTech.slug}`}
                    className="hover:text-[#C23B2B] dark:hover:text-[#FB8072] transition-colors"
                  >
                    {leadTech.headline}
                  </Link>
                </h3>
                <p className="text-sm sm:text-[15px] text-[#394150] dark:text-[#CBD2DE] leading-relaxed max-w-[62ch]">
                  {leadTech.dek}
                </p>
              </div>
            </article>

            <div className="lg:col-span-5 flex flex-col justify-between divide-y divide-[#0F141E]/12 dark:divide-[#F4F6F9]/12 border-t lg:border-t-0 lg:border-l border-[#0F141E]/12 dark:border-[#F4F6F9]/12 lg:pl-8">
              {secondaryTech.map((art) => (
                <article key={art.id} className="py-6 first:pt-6 lg:first:pt-0 last:pb-0 space-y-2.5 flex-1 flex flex-col justify-center">
                  <MetaLine
                    items={[art.topic, art.articleType, art.publishedDisplay]}
                    className="text-[#C23B2B] dark:text-[#FB8072]"
                  />
                  <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.015em] text-[#0F141E] dark:text-white leading-snug">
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
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. How-To (Green) & Explainers (Indigo) — Asymmetric Publication Pairing */}
      <section
        aria-label="How-To Guides and Explainers"
        className="pt-14 border-t border-[#0F141E]/10 dark:border-[#F4F6F9]/10 grid grid-cols-1 lg:grid-cols-12 gap-12"
      >
        {/* How-To Reading Shelf */}
        <div className="lg:col-span-6 space-y-5">
          <div className="flex items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#15803D] dark:text-[#4ADE80]">
                04. Practical Tutorials
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0F141E] dark:text-white">
                How-To Guides
              </h2>
            </div>
            <Link
              to="/how-to"
              className="text-xs font-semibold text-[#15803D] dark:text-[#4ADE80] uv-hairline-link shrink-0"
            >
              View all {HOW_TO_GUIDES.length}
            </Link>
          </div>

          <ul className="divide-y divide-[#0F141E]/10 dark:divide-[#F4F6F9]/10 border-t border-b border-[#0F141E]/12 dark:border-[#F4F6F9]/12">
            {featuredGuides.map((g, i) => (
              <li key={g.id}>
                <Link
                  to={`/how-to/${g.slug}`}
                  className="group py-4 flex items-baseline gap-4 hover:bg-[#15803D]/[0.03] dark:hover:bg-[#4ADE80]/[0.03] -mx-2 px-2 transition-colors"
                >
                  <span className="font-mono text-xs tabular-nums text-[#5B6475] dark:text-[#8D97A8] shrink-0">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <MetaLine
                      items={[g.difficulty, `${g.estimatedMinutes} min`]}
                      className="text-[#15803D] dark:text-[#4ADE80]"
                    />
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#0F141E] dark:text-white group-hover:text-[#15803D] dark:group-hover:text-[#4ADE80] transition-colors leading-snug">
                      {g.title}
                    </h3>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Explainers & Research Shelf */}
        <div className="lg:col-span-6 space-y-5">
          <div className="flex items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#3730A3] dark:text-[#A5B4FC]">
                05. Reference Monographs
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0F141E] dark:text-white">
                Explainers &amp; Research
              </h2>
            </div>
            <Link
              to="/explainers"
              className="text-xs font-semibold text-[#3730A3] dark:text-[#A5B4FC] uv-hairline-link shrink-0"
            >
              View all {EXPLAINER_ARTICLES.length}
            </Link>
          </div>

          <div className="group rounded-[12px] overflow-hidden border border-[#0F141E]/10 dark:border-[#F4F6F9]/10">
            <EditorialVisual
              src={EDITORIAL_MEDIA.explainersMonograph}
              alt="Layered translucent vellum sheets suspended over dark green-slate stone in soft gallery lighting"
              aspectClass="aspect-[21/9]"
              imgClassName="group-hover:scale-[1.025]"
            />
          </div>

          <ul className="divide-y divide-[#0F141E]/10 dark:divide-[#F4F6F9]/10 border-t border-b border-[#0F141E]/12 dark:border-[#F4F6F9]/12">
            {featuredExplainers.map((exp) => (
              <li key={exp.id}>
                <Link
                  to={`/explainers/${exp.slug}`}
                  className="group py-3.5 flex items-start justify-between gap-3 hover:bg-[#3730A3]/[0.03] dark:hover:bg-[#A5B4FC]/[0.04] -mx-2 px-2 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <MetaLine
                      items={[exp.topic, `${exp.readingMinutes} min read`]}
                      className="text-[#3730A3] dark:text-[#A5B4FC]"
                    />
                    <h3 className="font-display text-base font-bold text-[#0F141E] dark:text-white group-hover:text-[#3730A3] dark:group-hover:text-[#A5B4FC] transition-colors leading-snug">
                      {exp.title}
                    </h3>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 shrink-0 mt-1 text-[#5B6475] dark:text-[#8D97A8] group-hover:text-[#3730A3] dark:group-hover:text-[#A5B4FC] transition-colors"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 7. Quiet Architectural Principles Band */}
      <section
        aria-label="Privacy and editorial standards"
        className="rounded-[14px] border border-[#0F141E]/12 dark:border-[#F4F6F9]/12 bg-white dark:bg-[#11151D] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div className="flex items-start gap-4 max-w-2xl">
          <ShieldCheck
            className="w-6 h-6 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-white">
              Local-first tools. Source-linked journalism.
            </h2>
            <p className="text-sm text-[#394150] dark:text-[#CBD2DE] leading-relaxed">
              Every File Studio operation runs inside your browser memory with zero remote uploads or tracking scripts. Every Discover entry, How-To guide, and Tech briefing cites official primary documentation.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-sm font-medium shrink-0">
          <Link
            to="/privacy"
            className="text-[#0F141E] dark:text-white uv-hairline-link"
          >
            Privacy Policy
          </Link>
          <Link
            to="/editorial-policy"
            className="text-[#0F141E] dark:text-white uv-hairline-link"
          >
            Editorial Policy
          </Link>
          <Link
            to="/about"
            className="text-[#0F141E] dark:text-white uv-hairline-link"
          >
            About
          </Link>
        </div>
      </section>
    </div>
  );
}
