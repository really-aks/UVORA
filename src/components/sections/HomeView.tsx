import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Compass,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Fingerprint,
  Image as ImageIcon,
  Search,
  ShieldCheck,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { EDITORIAL_MEDIA } from '../../assets/editorial';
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
import { MetaLine } from '../knowledge/KnowledgeShared';
import { EditorialVisual } from '../ui/EditorialVisual';
import { SpotlightCard } from '../ui/SpotlightCard';

interface QuickJumpCard {
  id: string;
  label: string;
  shortLabel: string;
  format: string;
  summary: string;
  to: string;
  accent: string;
  icon: typeof FileText;
}

const QUICK_JUMP_STRIP: QuickJumpCard[] = [
  {
    id: 'pdf-viewer',
    label: 'PDF Viewer & Reader',
    shortLabel: 'PDF Viewer',
    format: 'PDF · Local RAM',
    summary: 'Inspect pages, search text, zoom crisply, and verify document metadata offline.',
    to: '/spaces/tools/pdf-viewer',
    accent: 'text-[#0F766E] dark:text-[#5EEAD4]',
    icon: FileText,
  },
  {
    id: 'csv-studio',
    label: 'CSV & TSV Studio',
    shortLabel: 'CSV Studio',
    format: 'CSV · TSV · JSON',
    summary: 'Sort columns, filter rows, edit cells safely, and export clean tabular data.',
    to: '/spaces/tools/csv-tsv-viewer',
    accent: 'text-[#2563EB] dark:text-[#60A5FA]',
    icon: FileSpreadsheet,
  },
  {
    id: 'image-converter',
    label: 'Image Converter',
    shortLabel: 'Images',
    format: 'PNG · JPEG · WebP',
    summary: 'Resize, compress, and convert batches directly on-device with zero uploads.',
    to: '/spaces/tools/image-converter',
    accent: 'text-[#6D28D9] dark:text-[#C4B5FD]',
    icon: ImageIcon,
  },
  {
    id: 'hash-inspector',
    label: 'SHA-256 Inspector',
    shortLabel: 'Hash Check',
    format: 'SHA-256 · HEX',
    summary: 'Verify file signatures, MIME headers, and cryptographic checksums instantly.',
    to: '/spaces/tools/file-inspector-hash',
    accent: 'text-[#0E7490] dark:text-[#67E8F9]',
    icon: Fingerprint,
  },
  {
    id: 'discover',
    label: 'Discover Directory',
    shortLabel: 'Discover',
    format: '30 Verified Apps',
    summary: 'Browse real-world software with transparent pricing and direct official links.',
    to: '/discover',
    accent: 'text-[#B45309] dark:text-[#FBBF24]',
    icon: Compass,
  },
];

function getToolIcon(routePath: string) {
  if (routePath.includes('csv')) return FileSpreadsheet;
  if (routePath.includes('zip')) return Archive;
  if (routePath.includes('hash') || routePath.includes('inspector')) return Fingerprint;
  if (routePath.includes('image')) return ImageIcon;
  if (routePath.includes('text') || routePath.includes('markdown')) return FileCode2;
  if (routePath.includes('pdf')) return FileText;
  return Wrench;
}

export function HomeView() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeQuickId, setActiveQuickId] = useState<string>(QUICK_JUMP_STRIP[0].id);

  // Curated File Studio bento showcase: 1 hero flagship + 6 grid tools
  const flagshipTool = useMemo(
    () =>
      ACTIVE_FILE_STUDIO_PRODUCTS.find((t) => t.routePath.includes('pdf-viewer')) ??
      ACTIVE_FILE_STUDIO_PRODUCTS[0],
    []
  );

  const bentoTools = useMemo(() => {
    const preferredOrder = [
      'csv-tsv-viewer',
      'zip-archive-studio',
      'file-inspector-hash',
      'image-converter',
      'plain-text-editor',
      'pdf-organizer',
    ];
    const selected = preferredOrder
      .map((slug) => ACTIVE_FILE_STUDIO_PRODUCTS.find((t) => t.routePath.includes(slug)))
      .filter((t): t is (typeof ACTIVE_FILE_STUDIO_PRODUCTS)[number] => Boolean(t));
    if (selected.length >= 6) return selected.slice(0, 6);
    const extras = ACTIVE_FILE_STUDIO_PRODUCTS.filter(
      (t) => t.id !== flagshipTool.id && !selected.some((s) => s.id === t.id)
    );
    return [...selected, ...extras].slice(0, 6);
  }, [flagshipTool]);

  // Curated Discover preview preferring iconic entries if present
  const featuredDiscover = useMemo(() => {
    const preferredSlugs = ['chatgpt', 'ollama', 'obsidian', 'notion', 'logseq', 'bitwarden'];
    const picked = preferredSlugs
      .map((slug) => DISCOVER_TOOLS.find((t) => t.slug === slug))
      .filter((t): t is (typeof DISCOVER_TOOLS)[number] => Boolean(t));
    if (picked.length >= 6) return picked.slice(0, 6);
    const extras = DISCOVER_TOOLS.filter((t) => !picked.some((p) => p.id === t.id));
    return [...picked, ...extras].slice(0, 6);
  }, []);

  const featuredGuides = HOW_TO_GUIDES.slice(0, 4);
  const leadTech = TECH_ARTICLES[0];
  const secondaryTech = TECH_ARTICLES.slice(1, 3);
  const featuredExplainers = EXPLAINER_ARTICLES.slice(0, 3);

  const specMetrics = [
    {
      value: String(ACTIVE_FILE_STUDIO_PRODUCTS.length).padStart(2, '0'),
      label: 'File Studio Tools',
      sub: `${FILE_STUDIO_CATEGORIES.length} active categories`,
      to: '/files',
      accent: 'text-[#0F766E] dark:text-[#5EEAD4]',
    },
    {
      value: String(DISCOVER_TOOLS.length).padStart(2, '0'),
      label: 'Verified Products',
      sub: 'Official outbound links',
      to: '/discover',
      accent: 'text-[#B45309] dark:text-[#FBBF24]',
    },
    {
      value: String(HOW_TO_GUIDES.length).padStart(2, '0'),
      label: 'Practical Guides',
      sub: 'Step-by-step walkthroughs',
      to: '/how-to',
      accent: 'text-[#15803D] dark:text-[#4ADE80]',
    },
    {
      value: String(TECH_ARTICLES.length).padStart(2, '0'),
      label: 'Tech Briefings',
      sub: 'Primary sources cited',
      to: '/tech',
      accent: 'text-[#C23B2B] dark:text-[#FB8072]',
    },
    {
      value: String(EXPLAINER_ARTICLES.length).padStart(2, '0'),
      label: 'Research Explainers',
      sub: 'Evergreen monographs',
      to: '/explainers',
      accent: 'text-[#3730A3] dark:text-[#A5B4FC]',
    },
  ];

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <div className="w-full space-y-20 sm:space-y-24 lg:space-y-28 pb-6">
      {/* =====================================================================
          HERO: Editorial Command Center + Expanding Strip + Spec-Sheet Split
          ===================================================================== */}
      <section aria-labelledby="home-hero-title" className="space-y-10 lg:space-y-12 pt-2 lg:pt-6">
        {/* Centered Editorial Opening */}
        <div className="max-w-4xl mx-auto text-center space-y-6 uv-enter">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-frosted border border-[#0B1120]/10 dark:border-white/12">
            <span className="uv-spec-label text-[#0F766E] dark:text-[#5EEAD4]">
              V1.0 · Browser-local processing
            </span>
          </div>

          <h1
            id="home-hero-title"
            className="font-display text-[clamp(2.3rem,5.2vw,4.35rem)] font-bold tracking-[-0.035em] text-[#0B1120] dark:text-[#F6F8FC] leading-[1.03] text-balance"
          >
            Fluid tools and{' '}
            <span className="aurora-text">independent knowledge</span>, under one roof.
          </h1>

          <p className="text-base sm:text-lg text-[#46536B] dark:text-[#94A3B8] leading-[1.6] max-w-[60ch] mx-auto">
            Process everyday files privately inside your browser memory, or explore a verified directory, practical How-To guides, Tech briefings, and evergreen Explainers.
          </p>

          {/* Centerpiece Glowing Command Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label="Search all UVORA tools and knowledge"
            className="max-w-2xl mx-auto pt-2"
          >
            <label htmlFor="home-unified-search" className="sr-only">
              Search tools, Discover products, How-To guides, Tech briefings, and Explainers
            </label>
            <div className="flex flex-col sm:flex-row items-stretch gap-2 p-1.5 rounded-[20px] sm:rounded-full glass-lit uv-command-ring">
              <div className="relative flex-1 min-w-0 flex items-center">
                <Search
                  className="w-4 h-4 ml-4 text-[#525D70] dark:text-[#94A3B8] shrink-0 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="home-unified-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search PDFs, CSV, passkeys, guides, or tools…"
                  className="w-full min-h-[46px] rounded-full bg-transparent pl-3 pr-3 text-sm sm:text-[15px] text-[#0B1120] dark:text-white placeholder:text-[#525D70] dark:placeholder:text-[#64748B] focus:outline-none"
                />
                <kbd
                  aria-hidden="true"
                  className="hidden sm:inline-flex items-center mr-2 uv-kbd shrink-0"
                >
                  ⌘K
                </kbd>
              </div>
              <button
                type="submit"
                className="min-h-[46px] px-7 rounded-full aurora-cta text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--uvora-accent-ring)]"
              >
                Search
              </button>
            </div>
          </form>
        </div>

        {/* Interactive Expanding Quick-Jump Visual Strip */}
        <div
          aria-label="Quick jump to popular tools"
          className="uv-enter-delay-1 flex flex-col lg:flex-row items-stretch gap-2.5 lg:h-[132px]"
        >
          {QUICK_JUMP_STRIP.map((card) => {
            const Icon = card.icon;
            const isExpanded = activeQuickId === card.id;
            return (
              <div
                key={card.id}
                onMouseEnter={() => setActiveQuickId(card.id)}
                onFocus={() => setActiveQuickId(card.id)}
                className={`group relative rounded-[18px] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden ${
                  isExpanded
                    ? 'lg:flex-[2.4] glass-lit uv-specular-top border-[#0B1120]/14 dark:border-white/16'
                    : 'lg:flex-1 glass-frosted hover:border-[#0B1120]/16 dark:hover:border-white/18'
                }`}
              >
                <Link
                  to={card.to}
                  className="h-full w-full p-4 flex flex-col justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--uvora-accent-ring)] rounded-[18px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-[10px] bg-white/55 dark:bg-white/[0.06] border border-[#0B1120]/8 dark:border-white/10 ${card.accent} shrink-0`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <ArrowUpRight
                      className={`w-4 h-4 transition-all shrink-0 ${
                        isExpanded
                          ? `${card.accent} opacity-100 translate-x-0 translate-y-0`
                          : 'text-[#64748B] opacity-40 group-hover:opacity-90'
                      }`}
                      aria-hidden="true"
                    />
                  </div>

                  <div className="space-y-0.5 min-w-0">
                    <p className="font-display text-sm sm:text-[15px] font-bold text-[#0B1120] dark:text-[#F6F8FC] truncate">
                      {isExpanded ? card.label : card.shortLabel}
                    </p>
                    {isExpanded ? (
                      <p className="text-xs text-[#46536B] dark:text-[#94A3B8] line-clamp-2 leading-snug">
                        {card.summary}
                      </p>
                    ) : (
                      <p className="font-mono text-[10px] tracking-[0.06em] uppercase text-[#525D70] dark:text-[#64748B] truncate">
                        {card.format}
                      </p>
                    )}
                  </div>
                </Link>
              </div>
            );
          })}
        </div>

        {/* Architectural Spec-Sheet Split Showcase */}
        <SpotlightCard
          lit
          className="uv-enter-delay-2 p-2 sm:p-2.5"
          spotColor="rgba(96, 165, 250, 0.14)"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
            {/* Left: Framed Atmospheric Architectural Visual */}
            <div className="lg:col-span-5 relative rounded-[16px] overflow-hidden min-h-[220px] lg:min-h-[270px]">
              <EditorialVisual
                src={EDITORIAL_MEDIA.heroArchitecture}
                alt="Minimalist architectural pavilion with dark basalt, brushed aluminum, and fluted glass catching subtle aurora light"
                aspectClass="h-full w-full min-h-[220px] lg:min-h-[270px]"
                priority
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070C]/88 via-[#05070C]/28 to-transparent"
              />
              <div className="absolute inset-x-4 bottom-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div className="space-y-1">
                  <p className="uv-spec-label text-white/75">Local RAM Execution</p>
                  <p className="font-display text-lg font-bold text-white leading-tight">
                    0 bytes uploaded.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/90 bg-white/10 backdrop-blur-md border border-white/18 px-3 py-1 rounded-full self-start sm:self-auto whitespace-nowrap">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#5EEAD4]" aria-hidden="true" />
                  Privacy-first studio
                </span>
              </div>
            </div>

            {/* Right: Stark Precision-Engineered Spec-Sheet Metric Grid */}
            <div className="lg:col-span-7 rounded-[16px] uv-arch-grid bg-white/40 dark:bg-[#080C15]/70 border border-[#0B1120]/8 dark:border-white/8 overflow-hidden flex flex-col justify-between">
              <div className="px-5 py-3.5 border-b border-[#0B1120]/8 dark:border-white/8 flex items-center justify-between gap-2">
                <span className="uv-spec-label text-[#525D70] dark:text-[#94A3B8]">
                  Platform Index · Real Verified Inventory
                </span>
                <span className="uv-spec-label text-[#0F766E] dark:text-[#5EEAD4]">
                  Client-Side
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 flex-1 divide-y sm:divide-y-0 sm:divide-x divide-[#0B1120]/8 dark:divide-white/8">
                {specMetrics.map((metric, i) => (
                  <Link
                    key={metric.label}
                    to={metric.to}
                    className={`group p-4 sm:p-5 flex flex-col justify-between gap-4 hover:bg-white/50 dark:hover:bg-white/[0.04] transition-colors ${
                      i === 4 ? 'col-span-2 sm:col-span-1' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`font-display text-3xl sm:text-4xl font-bold tabular-nums tracking-[-0.03em] ${metric.accent}`}>
                        {metric.value}
                      </span>
                      <ArrowUpRight
                        className="w-4 h-4 text-[#64748B] opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs sm:text-[13px] font-semibold text-[#0B1120] dark:text-[#F6F8FC] leading-snug">
                        {metric.label}
                      </p>
                      <p className="text-[11px] text-[#525D70] dark:text-[#64748B] leading-snug">
                        {metric.sub}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </SpotlightCard>
      </section>

      {/* =====================================================================
          SECTION 01: File & Document Studio — Flagship Hero + Bento Grid
          ===================================================================== */}
      <section aria-labelledby="home-studio-heading" className="space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <p className="uv-spec-label text-[#0F766E] dark:text-[#5EEAD4]">
              01. Active Studio · Browser-local
            </p>
            <h2
              id="home-studio-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0B1120] dark:text-white leading-[1.08] text-balance"
            >
              File &amp; Document Studio
            </h2>
            <p className="text-sm sm:text-[15px] text-[#46536B] dark:text-[#94A3B8] leading-relaxed">
              {ACTIVE_FILE_STUDIO_PRODUCTS.length} verified utilities across {FILE_STUDIO_CATEGORIES.length} categories for PDFs, spreadsheets, documents, images, archives, and structured text.
            </p>
          </div>

          {/* Dual-action Segmented Pill CTA */}
          <div className="inline-flex items-center p-1 rounded-full glass-frosted self-start lg:self-auto shrink-0">
            <Link
              to="/files"
              className="min-h-[40px] px-5 rounded-full aurora-cta text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>Launch Studio</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/files/tools"
              className="min-h-[40px] px-4 rounded-full text-sm font-medium text-[#2E3748] dark:text-[#CBD5E1] hover:text-[#0B1120] dark:hover:text-white inline-flex items-center whitespace-nowrap shrink-0 transition-colors"
            >
              Browse all {ACTIVE_FILE_STUDIO_PRODUCTS.length}
            </Link>
          </div>
        </div>

        {/* Curated Bento Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Flagship Top-Lit Hero Tool Card */}
          <SpotlightCard
            lit
            interactive
            spotColor="rgba(45, 212, 191, 0.16)"
            className="lg:col-span-5 flex flex-col"
          >
            <Link
              to={flagshipTool.routePath}
              className="group h-full flex flex-col justify-between p-5 sm:p-6 gap-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--uvora-accent-ring)] rounded-[22px]"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="uv-spec-label text-[#0F766E] dark:text-[#5EEAD4]">
                    Flagship utility
                  </span>
                  <ArrowUpRight
                    className="w-5 h-5 text-[#64748B] group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                    aria-hidden="true"
                  />
                </div>

                <div className="rounded-[14px] overflow-hidden border border-[#0B1120]/10 dark:border-white/10">
                  <EditorialVisual
                    src={EDITORIAL_MEDIA.studioWorkspace}
                    alt="Minimalist archival paper, anodized ruler, and optical glass lens arranged over dark slate"
                    aspectClass="aspect-[16/10]"
                    imgClassName="group-hover:scale-[1.03]"
                  />
                </div>

                <div className="space-y-2">
                  <h3 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#0B1120] dark:text-white group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] transition-colors">
                    {flagshipTool.title}
                  </h3>
                  <p className="text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed">
                    {flagshipTool.summary}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#0B1120]/8 dark:border-white/8 flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] text-[#525D70] dark:text-[#94A3B8] truncate">
                  {flagshipTool.inputFormatsLabel}
                </span>
                <span className="text-xs font-semibold text-[#0F766E] dark:text-[#5EEAD4] whitespace-nowrap shrink-0 inline-flex items-center gap-1">
                  Open tool
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          </SpotlightCard>

          {/* 2-col (mobile) / 3-col (desktop) Bento Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {bentoTools.map((tool) => {
              const Icon = getToolIcon(tool.routePath);
              return (
                <SpotlightCard
                  key={tool.id}
                  lit={false}
                  interactive
                  spotColor="rgba(96, 165, 250, 0.14)"
                  className="rounded-[20px]"
                >
                  <Link
                    to={tool.routePath}
                    className="group h-full p-5 flex flex-col justify-between gap-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--uvora-accent-ring)] rounded-[20px]"
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-9 h-9 rounded-[11px] bg-white/60 dark:bg-white/[0.06] border border-[#0B1120]/8 dark:border-white/10 inline-flex items-center justify-center text-[#0F766E] dark:text-[#5EEAD4] shrink-0">
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <ArrowUpRight
                          className="w-4 h-4 text-[#64748B] opacity-50 group-hover:opacity-100 group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                          aria-hidden="true"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="font-display text-base font-bold text-[#0B1120] dark:text-white leading-snug group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] transition-colors">
                          {tool.shortTitle}
                        </h3>
                        <p className="text-xs text-[#46536B] dark:text-[#94A3B8] leading-relaxed line-clamp-2">
                          {tool.summary}
                        </p>
                      </div>
                    </div>

                    <p className="font-mono text-[10px] tracking-[0.04em] text-[#525D70] dark:text-[#64748B] pt-3 border-t border-[#0B1120]/6 dark:border-white/6 truncate">
                      {tool.inputFormatsLabel}
                    </p>
                  </Link>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 02: Independent Directory — Discover Trusted Software
          ===================================================================== */}
      <section aria-labelledby="home-discover-heading" className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-2.5">
            <p className="uv-spec-label text-[#B45309] dark:text-[#FBBF24]">
              02. Independent Directory · Official links only
            </p>
            <h2
              id="home-discover-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0B1120] dark:text-white leading-[1.08]"
            >
              Discover Trusted Software
            </h2>
            <p className="text-sm sm:text-[15px] text-[#46536B] dark:text-[#94A3B8] leading-relaxed max-w-[60ch]">
              {DISCOVER_TOOLS.length} real tools indexed across {DISCOVER_CATEGORIES.length} categories · Zero fake ratings · Transparent pricing and honest limitations.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="group rounded-[18px] overflow-hidden border border-[#0B1120]/10 dark:border-white/10">
              <EditorialVisual
                src={EDITORIAL_MEDIA.discoverEditorial}
                alt="Precision brushed steel, matte ceramic, and smoked glass modular blocks on limestone with warm amber light"
                aspectClass="aspect-[21/9]"
                imgClassName="group-hover:scale-[1.025]"
              />
            </div>
          </div>
        </div>

        {/* Curated Software Preview Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {featuredDiscover.map((tool) => {
            const cat = getDiscoverCategory(tool.primaryCategory);
            return (
              <SpotlightCard
                key={tool.id}
                lit={false}
                interactive
                spotColor="rgba(251, 191, 36, 0.12)"
                className="rounded-[20px]"
              >
                <Link
                  to={`/discover/${tool.slug}`}
                  className="group h-full p-5 flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--uvora-accent-ring)] rounded-[20px]"
                >
                  <div className="space-y-2">
                    <MetaLine
                      items={[cat.shortLabel, PRICING_MODEL_LABELS[tool.pricingModel]]}
                      className="text-[#B45309] dark:text-[#FBBF24]"
                    />
                    <div className="space-y-1">
                      <h3 className="font-display text-lg font-bold text-[#0B1120] dark:text-white group-hover:text-[#B45309] dark:group-hover:text-[#FBBF24] transition-colors">
                        {tool.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed line-clamp-2">
                        {tool.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#0B1120]/6 dark:border-white/6 flex items-center justify-between gap-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#525D70] dark:text-[#94A3B8] truncate">
                      {tool.offlineSupport === 'yes' ? (
                        <>
                          <WifiOff className="w-3.5 h-3.5 shrink-0 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
                          <span>Offline capable</span>
                        </>
                      ) : (
                        <span>{tool.company}</span>
                      )}
                    </span>
                    <span className="font-semibold text-[#B45309] dark:text-[#FBBF24] inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                      Profile
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </SpotlightCard>
            );
          })}
        </div>

        <Link
          to="/discover"
          className="w-full min-h-[50px] px-6 rounded-[16px] glass-frosted glass-interactive flex items-center justify-between text-sm font-semibold text-[#0B1120] dark:text-white hover:text-[#B45309] dark:hover:text-[#FBBF24] transition-colors"
        >
          <span>Explore all {DISCOVER_TOOLS.length} directory entries</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </Link>
      </section>

      {/* =====================================================================
          SECTIONS 03 & 04: Knowledge Hub — Magazine & Research Layout
          ===================================================================== */}
      <section aria-labelledby="home-knowledge-heading" className="space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Numbered Editorial How-To Rows */}
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-end justify-between gap-3">
              <div className="space-y-1.5">
                <p className="uv-spec-label text-[#15803D] dark:text-[#4ADE80]">
                  03. Practical Tutorials
                </p>
                <h2
                  id="home-knowledge-heading"
                  className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0B1120] dark:text-white"
                >
                  How-To Guides
                </h2>
              </div>
              <Link
                to="/how-to"
                className="text-xs font-semibold text-[#15803D] dark:text-[#4ADE80] uv-hairline-link shrink-0"
              >
                All {HOW_TO_GUIDES.length} guides
              </Link>
            </div>

            <div className="rounded-[20px] glass-frosted overflow-hidden divide-y divide-[#0B1120]/8 dark:divide-white/8">
              {featuredGuides.map((g, i) => (
                <Link
                  key={g.id}
                  to={`/how-to/${g.slug}`}
                  className="group p-4 sm:p-5 flex items-center gap-4 hover:bg-white/40 dark:hover:bg-white/[0.03] transition-colors"
                >
                  <span className="font-mono text-xs tabular-nums text-[#64748B] dark:text-[#64748B] shrink-0">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <MetaLine
                      items={[g.difficulty, `${g.estimatedMinutes} min`]}
                      className="text-[#15803D] dark:text-[#4ADE80]"
                    />
                    <h3 className="font-display text-base font-bold text-[#0B1120] dark:text-white group-hover:text-[#15803D] dark:group-hover:text-[#4ADE80] transition-colors leading-snug">
                      {g.title}
                    </h3>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 shrink-0 text-[#64748B] group-hover:text-[#15803D] dark:group-hover:text-[#4ADE80] group-hover:translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </div>

          {/* 2-Column Tech Briefings & Explainers Magazine Grid */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-end justify-between gap-3">
              <div className="space-y-1.5">
                <p className="uv-spec-label text-[#C23B2B] dark:text-[#FB8072]">
                  04. Editorial &amp; Research · Sources Cited
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0B1120] dark:text-white">
                  Tech &amp; Explainers
                </h2>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold shrink-0">
                <Link to="/tech" className="text-[#C23B2B] dark:text-[#FB8072] uv-hairline-link">
                  Tech
                </Link>
                <Link to="/explainers" className="text-[#3730A3] dark:text-[#A5B4FC] uv-hairline-link">
                  Explainers
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
              {/* Lead Tech Briefing Card */}
              {leadTech && (
                <SpotlightCard
                  lit
                  interactive
                  spotColor="rgba(251, 128, 114, 0.14)"
                  className="rounded-[20px] flex flex-col"
                >
                  <Link
                    to={`/tech/${leadTech.slug}`}
                    className="group h-full p-4 flex flex-col justify-between gap-4 rounded-[20px]"
                  >
                    <div className="space-y-3.5">
                      <div className="rounded-[12px] overflow-hidden border border-[#0B1120]/10 dark:border-white/10">
                        <EditorialVisual
                          src={EDITORIAL_MEDIA.techMasthead}
                          alt="Optical glass prism refracting warm coral light inside a matte titanium observatory frame"
                          aspectClass="aspect-[16/10]"
                          imgClassName="group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <MetaLine
                          items={[leadTech.topic, leadTech.publishedDisplay]}
                          className="text-[#C23B2B] dark:text-[#FB8072]"
                        />
                        <h3 className="font-display text-lg font-bold text-[#0B1120] dark:text-white group-hover:text-[#C23B2B] dark:group-hover:text-[#FB8072] transition-colors leading-snug">
                          {leadTech.headline}
                        </h3>
                        <p className="text-xs text-[#46536B] dark:text-[#94A3B8] line-clamp-2 leading-relaxed">
                          {leadTech.dek}
                        </p>
                      </div>
                    </div>
                    <p className="font-mono text-[10px] tracking-[0.06em] uppercase text-[#525D70] dark:text-[#64748B] pt-2 border-t border-[#0B1120]/6 dark:border-white/6">
                      {leadTech.primarySources.length} primary sources cited
                    </p>
                  </Link>
                </SpotlightCard>
              )}

              {/* Explainers & Secondary Research Card */}
              <SpotlightCard
                lit
                interactive
                spotColor="rgba(165, 180, 252, 0.14)"
                className="rounded-[20px] flex flex-col"
              >
                <div className="h-full p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-3.5">
                    <div className="rounded-[12px] overflow-hidden border border-[#0B1120]/10 dark:border-white/10">
                      <EditorialVisual
                        src={EDITORIAL_MEDIA.explainersMonograph}
                        alt="Layered translucent vellum sheets suspended over dark slate stone in soft gallery lighting"
                        aspectClass="aspect-[16/10]"
                      />
                    </div>
                    <ul className="divide-y divide-[#0B1120]/8 dark:divide-white/8">
                      {featuredExplainers.slice(0, 2).map((exp) => (
                        <li key={exp.id} className="py-2.5 first:pt-0 last:pb-0">
                          <Link
                            to={`/explainers/${exp.slug}`}
                            className="group block space-y-0.5"
                          >
                            <MetaLine
                              items={[exp.topic, `${exp.readingMinutes} min`]}
                              className="text-[#3730A3] dark:text-[#A5B4FC]"
                            />
                            <span className="font-display text-sm font-bold text-[#0B1120] dark:text-white group-hover:text-[#3730A3] dark:group-hover:text-[#A5B4FC] transition-colors leading-snug block">
                              {exp.title}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {secondaryTech[0] && (
                    <Link
                      to={`/tech/${secondaryTech[0].slug}`}
                      className="pt-2.5 border-t border-[#0B1120]/6 dark:border-white/6 flex items-center justify-between gap-2 text-xs font-semibold text-[#3730A3] dark:text-[#A5B4FC] hover:underline underline-offset-4"
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{secondaryTech[0].headline}</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </SpotlightCard>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          PRIVACY & EDITORIAL STANDARDS CALLOUT
          ===================================================================== */}
      <SpotlightCard
        lit
        spotColor="rgba(45, 212, 191, 0.14)"
        className="p-6 sm:p-8"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <span className="w-11 h-11 rounded-[14px] bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12 border border-[#0F766E]/20 dark:border-[#2DD4BF]/25 inline-flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-5 h-5 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#0B1120] dark:text-white">
                Local-first tools. Source-linked journalism.
              </h2>
              <p className="text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed">
                Every File Studio operation executes inside your browser memory with zero remote uploads or tracking scripts. Every Discover entry, How-To guide, and Tech briefing cites official documentation.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-sm font-semibold shrink-0">
            <Link to="/privacy" className="text-[#0B1120] dark:text-white uv-hairline-link">
              Privacy Policy
            </Link>
            <Link to="/editorial-policy" className="text-[#0B1120] dark:text-white uv-hairline-link">
              Editorial Policy
            </Link>
            <Link to="/about" className="text-[#0B1120] dark:text-white uv-hairline-link">
              About
            </Link>
          </div>
        </div>
      </SpotlightCard>
    </div>
  );
}
