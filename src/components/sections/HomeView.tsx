import { type FormEvent, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  FolderOpen,
  GraduationCap,
  Newspaper,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { MetaLine } from '../knowledge/KnowledgeShared';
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
  const featuredGuides = HOW_TO_GUIDES.slice(0, 3);
  const featuredTech = TECH_ARTICLES.slice(0, 3);
  const featuredExplainers = EXPLAINER_ARTICLES.slice(0, 3);

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <div className="w-full space-y-16 pb-10">
      {/* 1. Editorial Gateway Hero — Aurora Blue / Cyan */}
      <section aria-labelledby="home-hero-title" className="pt-4 sm:pt-8 space-y-7">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700 dark:text-cyan-300">
            UVORA V1 · File Studio &amp; Knowledge Ecosystem
          </p>
          <h1
            id="home-hero-title"
            className="font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-bold tracking-tight text-slate-950 dark:text-white leading-[1.06]"
          >
            Practical tools and clear knowledge, in one calm place.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            Work directly on private files inside your browser with File &amp; Document Studio — then explore verified digital products, original How-To tutorials, source-grounded Tech briefings, and evergreen Explainers.
          </p>
        </div>

        {/* Unified Search */}
        <form
          onSubmit={handleSearchSubmit}
          className="max-w-2xl"
          role="search"
          aria-label="Search all UVORA tools and knowledge"
        >
          <label htmlFor="home-unified-search" className="sr-only">
            Search tools, Discover products, How-To guides, Tech briefings, and Explainers
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="home-unified-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search PDFs, CSV, passkeys, Ollama, guides, or explainers…"
                className="w-full min-h-[50px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-11 pr-4 text-sm sm:text-base text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-cyan-400"
              />
            </div>
            <button
              type="submit"
              className="aurora-cta min-h-[50px] px-6 rounded-xl text-sm font-semibold text-white cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              Search
            </button>
          </div>
        </form>

        {/* Quick ecosystem entry strip */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm font-medium pt-1">
          <Link
            to="/files"
            className="inline-flex items-center gap-1.5 text-blue-700 dark:text-cyan-300 hover:underline underline-offset-4"
          >
            <FolderOpen className="w-4 h-4" aria-hidden="true" />
            <span>Open File Studio</span>
          </Link>
          <Link
            to="/discover"
            className="inline-flex items-center gap-1.5 text-teal-700 dark:text-teal-300 hover:underline underline-offset-4"
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>Discover ({DISCOVER_TOOLS.length})</span>
          </Link>
          <Link
            to="/how-to"
            className="inline-flex items-center gap-1.5 text-amber-800 dark:text-amber-300 hover:underline underline-offset-4"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>How-To ({HOW_TO_GUIDES.length})</span>
          </Link>
          <Link
            to="/tech"
            className="inline-flex items-center gap-1.5 text-indigo-700 dark:text-violet-300 hover:underline underline-offset-4"
          >
            <Newspaper className="w-4 h-4" aria-hidden="true" />
            <span>Tech ({TECH_ARTICLES.length})</span>
          </Link>
          <Link
            to="/explainers"
            className="inline-flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300 hover:underline underline-offset-4"
          >
            <GraduationCap className="w-4 h-4" aria-hidden="true" />
            <span>Explainers ({EXPLAINER_ARTICLES.length})</span>
          </Link>
        </div>
      </section>

      {/* 2. File & Document Studio — Focal Active Workspace */}
      <section aria-labelledby="home-studio-heading" className="space-y-5 border-t border-slate-200 dark:border-slate-800 pt-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-blue-700 dark:text-cyan-300">
              Active Studio · Browser-Local
            </p>
            <h2
              id="home-studio-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white"
            >
              File &amp; Document Studio
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {ACTIVE_FILE_STUDIO_PRODUCTS.length} working utilities across {FILE_STUDIO_CATEGORIES.length} categories — your files never leave your device.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold shrink-0">
            <Link to="/files" className="text-blue-700 dark:text-cyan-300 hover:underline underline-offset-4 inline-flex items-center gap-1">
              <span>Launch studio</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <Link to="/files/tools" className="text-slate-600 dark:text-slate-300 hover:underline underline-offset-4">
              All tools
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {featuredStudioTools.map((tool) => (
            <Link
              key={tool.id}
              to={tool.routePath}
              className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-5 flex flex-col justify-between gap-3 hover:border-blue-600/50 dark:hover:border-cyan-400/50 transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-slate-950 dark:text-white group-hover:text-blue-700 dark:group-hover:text-cyan-300">
                    {tool.title}
                  </h3>
                  <ArrowRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-blue-700 dark:group-hover:text-cyan-300" aria-hidden="true" />
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                  {tool.summary}
                </p>
              </div>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {tool.inputFormatsLabel}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Discover Directory Preview — Teal / Emerald */}
      <section aria-labelledby="home-discover-heading" className="space-y-5 border-t border-slate-200 dark:border-slate-800 pt-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-teal-700 dark:text-teal-300">
              Product Directory · Verified Official Links
            </p>
            <h2
              id="home-discover-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white"
            >
              Discover Trusted Digital Tools
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {DISCOVER_TOOLS.length} indexed products across {DISCOVER_CATEGORIES.length} categories with honest limitations and zero fake ratings.
            </p>
          </div>
          <Link
            to="/discover"
            className="text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline underline-offset-4 inline-flex items-center gap-1 shrink-0"
          >
            <span>Browse directory</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5 border-t border-slate-200 dark:border-slate-800 pt-5">
          {featuredDiscover.map((tool) => {
            const cat = getDiscoverCategory(tool.primaryCategory);
            return (
              <Link
                key={tool.id}
                to={`/discover/${tool.slug}`}
                className="group space-y-1.5"
              >
                <MetaLine items={[cat.shortLabel, PRICING_MODEL_LABELS[tool.pricingModel]]} />
                <h3 className="font-display text-base font-bold text-slate-950 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-300">
                  {tool.name}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                  {tool.tagline}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Editorial Trio: How-To (Amber), Tech (Indigo), Explainers (Forest) */}
      <section aria-label="Knowledge library highlights" className="grid grid-cols-1 lg:grid-cols-3 gap-10 border-t border-slate-200 dark:border-slate-800 pt-10">
        {/* How-To */}
        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              How-To Guides
            </h2>
            <Link to="/how-to" className="text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline underline-offset-4">
              View all →
            </Link>
          </div>
          <ul className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
            {featuredGuides.map((g) => (
              <li key={g.id} className="py-3.5 space-y-1">
                <MetaLine
                  items={[g.difficulty, `${g.estimatedMinutes} min`]}
                  className="text-amber-800 dark:text-amber-300"
                />
                <Link
                  to={`/how-to/${g.slug}`}
                  className="block text-sm font-semibold text-slate-950 dark:text-white hover:text-amber-800 dark:hover:text-amber-300 leading-snug"
                >
                  {g.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Tech */}
        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              UVORA Tech
            </h2>
            <Link to="/tech" className="text-xs font-semibold text-indigo-700 dark:text-violet-300 hover:underline underline-offset-4">
              View all →
            </Link>
          </div>
          <ul className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
            {featuredTech.map((art) => (
              <li key={art.id} className="py-3.5 space-y-1">
                <MetaLine
                  items={[art.articleType, art.publishedDisplay]}
                  className="text-indigo-700 dark:text-violet-300"
                />
                <Link
                  to={`/tech/${art.slug}`}
                  className="block text-sm font-semibold text-slate-950 dark:text-white hover:text-indigo-700 dark:hover:text-violet-300 leading-snug"
                >
                  {art.headline}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Explainers */}
        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              Explainers
            </h2>
            <Link to="/explainers" className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:underline underline-offset-4">
              View all →
            </Link>
          </div>
          <ul className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
            {featuredExplainers.map((exp) => (
              <li key={exp.id} className="py-3.5 space-y-1">
                <MetaLine
                  items={[`${exp.readingMinutes} min read`, exp.topic]}
                  className="text-emerald-800 dark:text-emerald-300"
                />
                <Link
                  to={`/explainers/${exp.slug}`}
                  className="block text-sm font-semibold text-slate-950 dark:text-white hover:text-emerald-800 dark:hover:text-emerald-300 leading-snug"
                >
                  {exp.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 5. Honest Privacy & Editorial Standards Strip */}
      <section
        aria-label="Privacy and editorial transparency"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/60 p-6 flex flex-col md:flex-row md:items-center gap-5"
      >
        <ShieldCheck className="w-7 h-7 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
        <div className="space-y-1 flex-1 min-w-0">
          <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
            Browser-local files. Transparent editorial standards.
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            Every active File Studio tool runs directly inside your browser memory with zero remote uploads, no account required, and zero tracking scripts. Every Discover profile, guide, and Tech briefing links directly to primary sources.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold shrink-0">
          <Link to="/privacy" className="text-slate-900 dark:text-white hover:underline underline-offset-4">
            Privacy Policy
          </Link>
          <Link to="/editorial-policy" className="text-slate-900 dark:text-white hover:underline underline-offset-4">
            Editorial Policy
          </Link>
          <Link to="/about" className="text-slate-900 dark:text-white hover:underline underline-offset-4">
            About UVORA
          </Link>
        </div>
      </section>
    </div>
  );
}
