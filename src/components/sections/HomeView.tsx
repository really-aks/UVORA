import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Fingerprint,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Newspaper,
  Search,
  ShieldCheck,
  Upload,
  WifiOff,
  Wrench,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { type DragEvent, type FormEvent, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { EDITORIAL_MEDIA } from '../../assets/editorial';
import {
  DISCOVER_CATEGORIES,
  DISCOVER_COLLECTIONS,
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
import { matchStudioToolsForFile } from '../../lib/files/routeMatcher';
import { MOTION_TOKENS } from '../../theme/tokens';
import { LocalArchitectureDiagram, StudioPipelineDiagram } from '../graphics/UvoraGraphics';
import {
  AnimatedStatNumber,
  type HomeChapter,
  HomeChapterRail,
  HomeScrollProgressLine,
  InteractiveSpotlightSurface,
  ParallaxMediaFrame,
  RevealBlock,
  ScrollDepthStage,
  ScrollProgressSpine,
} from '../home/HomeMotionPrimitives';
import { MetaLine } from '../knowledge/KnowledgeShared';
import { EditorialVisual } from '../ui/EditorialVisual';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import { SectionHeader } from '../ui/SectionHeader';

type StudioFilter = 'featured' | 'docs' | 'data' | 'media';

const HOME_CHAPTERS: HomeChapter[] = [
  { id: 'home-hero', label: 'Intro', num: '00' },
  { id: 'home-studio', label: 'File Studio', num: '01' },
  { id: 'home-arch', label: 'Privacy', num: '02' },
  { id: 'home-discover', label: 'Discover', num: '03' },
  { id: 'home-howto', label: 'How-To', num: '04' },
  { id: 'home-tech', label: 'Tech', num: '05' },
  { id: 'home-explainers', label: 'Explainers', num: '06' },
];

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

function getStudioToolGroup(routePath: string): StudioFilter {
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

export function HomeView() {
  const navigate = useNavigate();
  const prefersReducedMotion = Boolean(useReducedMotion());

  // Hero state
  const [searchQuery, setSearchQuery] = useState('');
  const [activePillarMood, setActivePillarMood] = useState<string>('default');
  const [dragActive, setDragActive] = useState(false);
  const [droppedMatch, setDroppedMatch] = useState<{
    fileName: string;
    matches: ReturnType<typeof matchStudioToolsForFile>;
  } | null>(null);

  // Interactive section filters
  const [studioFilter, setStudioFilter] = useState<StudioFilter>('featured');
  const [discoverFilter, setDiscoverFilter] = useState<string>('featured');
  const [expandedExplainerId, setExpandedExplainerId] = useState<string | null>(null);

  // Continuous scroll-linked hero transforms
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const smoothHeroProgress = useSpring(heroProgress, {
    stiffness: 200,
    damping: 34,
    mass: 0.35,
  });
  const heroTextY = useTransform(smoothHeroProgress, [0, 1], [0, -34]);
  const heroTextOpacity = useTransform(smoothHeroProgress, [0, 0.9], [1, 0.4]);
  const heroCardY = useTransform(smoothHeroProgress, [0, 1], [0, 26]);
  const heroCardScale = useTransform(smoothHeroProgress, [0, 1], [1, 0.962]);

  // Scroll spine ref for How-To timeline
  const howToListRef = useRef<HTMLDivElement>(null);

  const isMac =
    typeof navigator !== 'undefined' &&
    /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
  const shortcutLabel = isMac ? '⌘K' : 'Ctrl K';


  // Curated File Studio bento showcase using exact verified routePaths
  const flagshipTool = useMemo(
    () =>
      ACTIVE_FILE_STUDIO_PRODUCTS.find((t) => t.routePath === '/spaces/tools/pdf-viewer') ??
      ACTIVE_FILE_STUDIO_PRODUCTS[0],
    []
  );

  const visibleStudioTools = useMemo(() => {
    if (studioFilter === 'featured') {
      const preferredRoutes = [
        '/spaces/tools/csv-tsv-viewer',
        '/spaces/tools/zip-archive-studio',
        '/spaces/tools/file-inspector-hash',
        '/spaces/tools/image-converter',
        '/spaces/tools/text-viewer',
        '/spaces/tools/json-formatter',
      ];
      const selected = preferredRoutes
        .map((path) => ACTIVE_FILE_STUDIO_PRODUCTS.find((t) => t.routePath === path))
        .filter((t): t is (typeof ACTIVE_FILE_STUDIO_PRODUCTS)[number] => Boolean(t));
      if (selected.length >= 6) return selected.slice(0, 6);
      const extras = ACTIVE_FILE_STUDIO_PRODUCTS.filter(
        (t) => t.id !== flagshipTool.id && !selected.some((s) => s.id === t.id)
      );
      return [...selected, ...extras].slice(0, 6);
    }
    return ACTIVE_FILE_STUDIO_PRODUCTS.filter(
      (t) => t.id !== flagshipTool.id && getStudioToolGroup(t.routePath) === studioFilter
    ).slice(0, 6);
  }, [flagshipTool, studioFilter]);

  const discoverTabs = useMemo(() => {
    const presentIds = new Set(DISCOVER_TOOLS.map((t) => t.primaryCategory));
    const cats = DISCOVER_CATEGORIES.filter((c) => presentIds.has(c.id)).slice(0, 4);
    return [{ id: 'featured', label: 'Featured' }, ...cats.map((c) => ({ id: c.id, label: c.shortLabel }))];
  }, []);

  const visibleDiscover = useMemo(() => {
    if (discoverFilter === 'featured') {
      const preferredSlugs = ['chatgpt', 'ollama', 'obsidian', 'notion', 'logseq', 'bitwarden'];
      const picked = preferredSlugs
        .map((slug) => DISCOVER_TOOLS.find((t) => t.slug === slug))
        .filter((t): t is (typeof DISCOVER_TOOLS)[number] => Boolean(t));
      if (picked.length >= 6) return picked.slice(0, 6);
      const extras = DISCOVER_TOOLS.filter((t) => !picked.some((p) => p.id === t.id));
      return [...picked, ...extras].slice(0, 6);
    }
    return DISCOVER_TOOLS.filter((t) => t.primaryCategory === discoverFilter).slice(0, 6);
  }, [discoverFilter]);

  const leadGuide = HOW_TO_GUIDES[0];
  const listGuides = HOW_TO_GUIDES.slice(1, 5);
  const leadTech = TECH_ARTICLES[0];
  const stackedTech = TECH_ARTICLES.slice(1, 5);
  const monographExplainers = EXPLAINER_ARTICLES;

  const specMetrics = [
    {
      value: ACTIVE_FILE_STUDIO_PRODUCTS.length,
      label: 'Local Tools',
      sub: `${FILE_STUDIO_CATEGORIES.length} studio categories`,
      to: '/files',
    },
    {
      value: DISCOVER_TOOLS.length,
      label: 'Verified Apps',
      sub: 'Official links only',
      to: '/discover',
    },
    {
      value: HOW_TO_GUIDES.length,
      label: 'How-To Guides',
      sub: 'Step-by-step manuals',
      to: '/how-to',
    },
    {
      value: TECH_ARTICLES.length,
      label: 'Tech Briefings',
      sub: 'Primary sources cited',
      to: '/tech',
    },
    {
      value: EXPLAINER_ARTICLES.length,
      label: 'Explainers',
      sub: 'Evergreen monographs',
      to: '/explainers',
    },
    {
      value: 0,
      label: 'Server Uploads',
      sub: 'Browser RAM execution',
      to: '/privacy',
    },
  ];

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  const handleDragOver = (event: DragEvent) => {
    event.preventDefault();
    if (!dragActive) setDragActive(true);
  };

  const handleDragLeave = (event: DragEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
      setDragActive(false);
    }
  };

  const handleDrop = (event: DragEvent) => {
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

  return (
    <div className="w-full space-y-20 sm:space-y-24 lg:space-y-28 pb-8">
      {/* Global Homepage Scroll Hairline & Wide-Desktop Chapter Rail */}
      <HomeScrollProgressLine />
      <HomeChapterRail chapters={HOME_CHAPTERS} />

      {/* =====================================================================
          HERO: Original Living UVORA Multi-Pillar Stage
          ===================================================================== */}
      {(() => {
        const PILLAR_MOODS: Record<string, { primary: string; secondary: string }> = {
          default: {
            primary: 'rgba(109, 40, 217, 0.24)',
            secondary: 'rgba(14, 165, 233, 0.20)',
          },
          studio: {
            primary: 'rgba(15, 118, 110, 0.28)',
            secondary: 'rgba(45, 212, 191, 0.20)',
          },
          discover: {
            primary: 'rgba(217, 119, 6, 0.26)',
            secondary: 'rgba(251, 191, 36, 0.16)',
          },
          howto: {
            primary: 'rgba(21, 128, 61, 0.26)',
            secondary: 'rgba(74, 222, 128, 0.18)',
          },
          tech: {
            primary: 'rgba(225, 29, 72, 0.24)',
            secondary: 'rgba(251, 113, 133, 0.18)',
          },
          explainers: {
            primary: 'rgba(67, 56, 202, 0.28)',
            secondary: 'rgba(129, 140, 248, 0.20)',
          },
        };
        const mood = PILLAR_MOODS[activePillarMood] ?? PILLAR_MOODS.default;

        const ecosystemPillars = [
          {
            id: 'studio',
            label: 'File Studio',
            meta: `${ACTIVE_FILE_STUDIO_PRODUCTS.length} local tools`,
            desc: 'PDFs, tables, images, archives & diffs',
            to: '/files',
            icon: FolderOpen,
            accentText: 'text-[#0F766E] dark:text-[#5EEAD4]',
            accentHover: 'hover:border-[#0F766E]/45 dark:hover:border-[#2DD4BF]/45',
            spotlight: 'rgba(15, 118, 110, 0.14)',
          },
          {
            id: 'discover',
            label: 'Discover',
            meta: `${DISCOVER_TOOLS.length} verified apps`,
            desc: 'Curated software with official links',
            to: '/discover',
            icon: Compass,
            accentText: 'text-[#B45309] dark:text-[#FBBF24]',
            accentHover: 'hover:border-[#B45309]/45 dark:hover:border-[#FBBF24]/45',
            spotlight: 'rgba(217, 119, 6, 0.14)',
          },
          {
            id: 'howto',
            label: 'How-To',
            meta: `${HOW_TO_GUIDES.length} guides`,
            desc: 'Direct answers & step-by-step manuals',
            to: '/how-to',
            icon: BookOpen,
            accentText: 'text-[#15803D] dark:text-[#4ADE80]',
            accentHover: 'hover:border-[#15803D]/45 dark:hover:border-[#4ADE80]/45',
            spotlight: 'rgba(21, 128, 61, 0.14)',
          },
          {
            id: 'tech',
            label: 'UVORA Tech',
            meta: `${TECH_ARTICLES.length} briefings`,
            desc: 'Sourced analysis without hype',
            to: '/tech',
            icon: Newspaper,
            accentText: 'text-[#C23B2B] dark:text-[#FB8072]',
            accentHover: 'hover:border-[#C23B2B]/45 dark:hover:border-[#FB8072]/45',
            spotlight: 'rgba(225, 29, 72, 0.13)',
          },
          {
            id: 'explainers',
            label: 'Explainers',
            meta: `${EXPLAINER_ARTICLES.length} monographs`,
            desc: 'Calm essays & linked glossaries',
            to: '/explainers',
            icon: Layers,
            accentText: 'text-[#4338CA] dark:text-[#A5B4FC]',
            accentHover: 'hover:border-[#4338CA]/45 dark:hover:border-[#A5B4FC]/45',
            spotlight: 'rgba(67, 56, 202, 0.14)',
          },
        ];

        const quickLinks = [
          { label: 'PDF Viewer', to: '/spaces/tools/pdf-viewer' },
          { label: 'Obsidian', to: '/discover/obsidian' },
          { label: 'CSV / TSV Viewer', to: '/spaces/tools/csv-tsv-viewer' },
          { label: 'Bitwarden', to: '/discover/bitwarden' },
          { label: 'Image Converter', to: '/spaces/tools/image-converter' },
          { label: 'Ollama', to: '/discover/ollama' },
          { label: 'ZIP Archive Studio', to: '/spaces/tools/zip-archive-studio' },
          { label: 'How-To Library', to: '/how-to' },
          { label: 'JSON Formatter', to: '/spaces/tools/json-formatter' },
          { label: 'UVORA Tech', to: '/tech' },
          { label: 'File Inspector & Hash', to: '/spaces/tools/file-inspector-hash' },
          { label: 'Saved Library', to: '/library' },
        ];

        return (
          <section
            ref={heroRef}
            id="home-hero"
            aria-labelledby="home-hero-title"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className="relative -mt-2 pt-6 sm:pt-10 lg:pt-14 pb-2 space-y-10 sm:space-y-12"
          >
            {/* Living mood-reactive aurora lights behind hero (GPU transform only) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 -top-16 h-[560px] overflow-hidden -z-0 [mask-image:linear-gradient(to_bottom,black_62%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,black_62%,transparent_100%)]"
            >
              <motion.div
                animate={
                  prefersReducedMotion
                    ? { backgroundColor: mood.primary }
                    : {
                        backgroundColor: mood.primary,
                        x: [-24, 30, -18, -24],
                        y: [-10, 18, -6, -10],
                        scale: [1, 1.09, 0.97, 1],
                      }
                }
                transition={{
                  backgroundColor: { duration: 0.55, ease: MOTION_TOKENS.easeOut },
                  x: { duration: 18, repeat: Infinity, ease: 'easeInOut' },
                  y: { duration: 14, repeat: Infinity, ease: 'easeInOut' },
                  scale: { duration: 16, repeat: Infinity, ease: 'easeInOut' },
                }}
                className="absolute top-6 left-[12%] sm:left-[18%] w-[360px] sm:w-[520px] h-[300px] sm:h-[360px] rounded-full blur-[90px] sm:blur-[110px]"
              />
              <motion.div
                animate={
                  prefersReducedMotion
                    ? { backgroundColor: mood.secondary }
                    : {
                        backgroundColor: mood.secondary,
                        x: [22, -32, 16, 22],
                        y: [16, -18, 12, 16],
                        scale: [1.04, 0.94, 1.06, 1.04],
                      }
                }
                transition={{
                  backgroundColor: { duration: 0.55, ease: MOTION_TOKENS.easeOut },
                  x: { duration: 20, repeat: Infinity, ease: 'easeInOut' },
                  y: { duration: 15, repeat: Infinity, ease: 'easeInOut' },
                  scale: { duration: 17, repeat: Infinity, ease: 'easeInOut' },
                }}
                className="absolute top-20 right-[8%] sm:right-[14%] w-[340px] sm:w-[490px] h-[280px] sm:h-[340px] rounded-full blur-[90px] sm:blur-[110px]"
              />
            </div>

            {/* Centered Original UVORA Masthead */}
            <motion.div
              style={prefersReducedMotion ? undefined : { y: heroTextY, opacity: heroTextOpacity }}
              className="relative z-10 max-w-4xl mx-auto text-center space-y-5 sm:space-y-6 uv-enter will-change-transform"
            >
              <p className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.12em] text-[#5B6577] dark:text-[#94A3B8]">
                Independent digital platform · Built to expand
              </p>

              <h1
                id="home-hero-title"
                className="font-display text-[clamp(2.7rem,6.4vw,5.1rem)] font-bold tracking-[-0.04em] leading-[1.01] text-[#0B1120] dark:text-white text-balance"
              >
                <span className="block">One place.</span>
                <span className="block mt-1 font-serif italic font-medium tracking-[-0.025em] bg-gradient-to-r from-[#5B21B6] via-[#0F766E] to-[#2563EB] dark:from-[#C4B5FD] dark:via-[#5EEAD4] dark:to-[#93C5FD] bg-clip-text text-transparent">
                  Endless possibilities.
                </span>
              </h1>

              <p className="mx-auto text-sm sm:text-lg text-[#4B5565] dark:text-[#A3AEBF] leading-[1.6] max-w-[54ch]">
                UVORA brings together browser utilities, curated software discovery, practical guides, sourced tech briefings, and deep explainers—with room built for every new space ahead.
              </p>

              {/* Heart-of-Hero Universal Command Search */}
              <form
                onSubmit={handleSearchSubmit}
                role="search"
                aria-label="Search everything in UVORA"
                className="max-w-xl mx-auto pt-1"
              >
                <label htmlFor="home-unified-search" className="sr-only">
                  Search tools, Discover products, How-To guides, Tech briefings, and Explainers
                </label>
                <div className="flex items-center gap-2 p-1.5 rounded-[14px] surface-flat uv-command-ring shadow-[0_18px_46px_-22px_rgba(79,70,229,0.28)] dark:shadow-[0_22px_54px_-22px_rgba(0,0,0,0.68)]">
                  <Search
                    className="w-4 h-4 ml-3 text-[#6D28D9] dark:text-[#A78BFA] shrink-0 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="home-unified-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tools, apps, guides, briefings, or ideas…"
                    className="w-full min-h-[42px] bg-transparent text-sm text-[#0B1120] dark:text-white placeholder:text-[#64748B] focus:outline-none"
                  />
                  <kbd aria-hidden="true" className="hidden sm:inline-flex items-center uv-kbd shrink-0">
                    {shortcutLabel}
                  </kbd>
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 rounded-[10px] bg-[#0B1120] dark:bg-white text-white dark:text-[#06080D] text-xs font-semibold whitespace-nowrap shrink-0 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--uvora-accent-ring)]"
                  >
                    Search
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <Link
                  to="/discover"
                  className="group min-h-[44px] px-5 rounded-[10px] bg-[#5B21B6] hover:bg-[#4C1D95] dark:bg-[#A78BFA] dark:hover:bg-[#C4B5FD] text-white dark:text-[#1E1038] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shadow-[0_12px_30px_-10px_rgba(91,33,182,0.5)]"
                >
                  <span>Explore UVORA</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/files"
                  className="min-h-[44px] px-5 rounded-[10px] surface-flat text-[#0B1120] dark:text-[#F4F6FA] hover:border-[#0F766E]/45 dark:hover:border-[#2DD4BF]/45 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <FolderOpen className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
                  <span>Open File Studio</span>
                </Link>
              </div>
            </motion.div>

            {/* Interactive 5-Pillar Ecosystem Deck (hover shifts the living aurora above) */}
            <motion.div
              style={prefersReducedMotion ? undefined : { y: heroCardY, scale: heroCardScale }}
              onMouseLeave={() => setActivePillarMood('default')}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setActivePillarMood('default');
                }
              }}
              className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-3.5 will-change-transform"
            >
              {ecosystemPillars.map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <motion.div
                    key={pillar.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.45,
                      delay: 0.08 + idx * 0.055,
                      ease: MOTION_TOKENS.easeOut,
                    }}
                    whileHover={prefersReducedMotion ? undefined : { y: -4 }}
                    onMouseEnter={() => setActivePillarMood(pillar.id)}
                    onFocus={() => setActivePillarMood(pillar.id)}
                    className="h-full"
                  >
                    <InteractiveSpotlightSurface
                      accentRgba={pillar.spotlight}
                      className={`group h-full surface-flat rounded-[16px] transition-colors ${pillar.accentHover}`}
                    >
                      <Link
                        to={pillar.to}
                        className="h-full p-4 sm:p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`w-9 h-9 rounded-[10px] surface-inset inline-flex items-center justify-center ${pillar.accentText}`}>
                              <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                            </span>
                            <ArrowUpRight
                              className={`w-4 h-4 text-[#64748B] opacity-45 group-hover:opacity-100 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all ${pillar.accentText}`}
                              aria-hidden="true"
                            />
                          </div>
                          <div className="space-y-1">
                            <h2 className="font-display text-[15px] font-bold text-[#0B1120] dark:text-white leading-tight">
                              {pillar.label}
                            </h2>
                            <p className="text-xs text-[#5B6577] dark:text-[#8E9AAF] leading-relaxed">
                              {pillar.desc}
                            </p>
                          </div>
                        </div>
                        <p className={`font-mono text-[10.5px] font-medium ${pillar.accentText} tabular-nums pt-2.5 border-t uv-hairline`}>
                          {pillar.meta}
                        </p>
                      </Link>
                    </InteractiveSpotlightSurface>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* Live Horizontal Quick-Access Marquee (pauses smoothly on hover or focus) */}
            <div className="uv-marquee-shell relative z-10 overflow-hidden border-y uv-hairline py-3">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-12 z-10 bg-gradient-to-r from-[var(--uvora-canvas)] to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-12 z-10 bg-gradient-to-l from-[var(--uvora-canvas)] to-transparent"
              />
              <div className="uv-marquee-track">
                {quickLinks.map((item) => (
                  <Link
                    key={`a-${item.label}`}
                    to={item.to}
                    className="inline-flex items-center gap-6 pr-6 text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0B1120] dark:hover:text-white transition-colors"
                  >
                    <span>{item.label}</span>
                    <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">·</span>
                  </Link>
                ))}
                {!prefersReducedMotion &&
                  quickLinks.map((item) => (
                    <Link
                      key={`b-${item.label}`}
                      to={item.to}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="inline-flex items-center gap-6 pr-6 text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0B1120] dark:hover:text-white transition-colors"
                    >
                      <span>{item.label}</span>
                      <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">·</span>
                    </Link>
                  ))}
              </div>
            </div>

            {/* Subtle File Drop Router Overlay (appears ONLY if user drags a file over the hero) */}
            <AnimatePresence>
              {(dragActive || droppedMatch) && (
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="fixed inset-0 z-50 p-6 flex items-center justify-center bg-black/45 backdrop-blur-md"
                >
                  <div className="w-full max-w-lg rounded-[20px] surface-flat p-6 space-y-4">
                    {dragActive ? (
                      <div className="flex flex-col items-center justify-center text-center gap-2 py-10 border border-dashed border-[#0F766E]/55 dark:border-[#2DD4BF]/55 rounded-[14px]">
                        <Upload className="w-7 h-7 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
                        <p className="font-display text-base font-bold text-[#0B1120] dark:text-white">
                          Release to open in File Studio
                        </p>
                        <p className="text-xs text-[#4B5565] dark:text-[#98A3B5]">
                          Processed locally in your browser — nothing is uploaded.
                        </p>
                      </div>
                    ) : droppedMatch ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-mono text-[#0F766E] dark:text-[#5EEAD4] truncate">
                            Matched for: {droppedMatch.fileName}
                          </p>
                          <button
                            type="button"
                            onClick={() => setDroppedMatch(null)}
                            className="text-xs font-medium text-[#5B6577] hover:text-[#0B1120] dark:hover:text-white cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </div>
                        <div className="divide-y divide-[#0F172A]/[0.08] dark:divide-white/[0.08] border border-[#0F172A]/[0.08] dark:border-white/[0.08] rounded-[12px] overflow-hidden">
                          {droppedMatch.matches.map((tool) => (
                            <Link
                              key={tool.id}
                              to={tool.routePath}
                              className="px-4 py-3 flex items-center justify-between gap-3 bg-white dark:bg-[#0B0F17] hover:bg-[#F8FAFC] dark:hover:bg-[#111723] transition-colors"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#0B1120] dark:text-white truncate">
                                  {tool.title}
                                </p>
                                <p className="text-[11px] font-mono text-[#5B6577] dark:text-[#8E9AAF] truncate">
                                  {tool.inputFormatsLabel}
                                </p>
                              </div>
                              <ArrowRight className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4] shrink-0" aria-hidden="true" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        );
      })()}

      {/* =====================================================================
          PLATFORM SPEC STRIP — Ruled Horizontal Verified Inventory Counter
          ===================================================================== */}
      <RevealBlock>
        <section aria-label="Platform verified inventory">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-y uv-hairline divide-y sm:divide-y-0 sm:divide-x divide-[#0F172A]/[0.08] dark:divide-white/[0.08]">
            {specMetrics.map((metric) => (
              <Link
                key={metric.label}
                to={metric.to}
                className="group px-4 py-5 flex flex-col justify-between gap-2 hover:bg-white dark:hover:bg-[#0D1119] transition-colors"
              >
                <AnimatedStatNumber
                  value={metric.value}
                  className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#0B1120] dark:text-[#F4F6FA] group-hover:text-[#6D28D9] dark:group-hover:text-[#C4B5FD] transition-colors"
                />
                <div>
                  <p className="text-xs font-semibold text-[#0B1120] dark:text-[#F4F6FA]">
                    {metric.label}
                  </p>
                  <p className="text-[11px] text-[#5B6577] dark:text-[#8E9AAF]">{metric.sub}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </RevealBlock>

      {/* =====================================================================
          01 · FILE STUDIO SHOWCASE — Interactive Filter + Parallax Bento
          ===================================================================== */}
      <section id="home-studio" aria-labelledby="home-studio-heading" className="space-y-8">
        <RevealBlock>
          <SectionHeader
            id="home-studio-heading"
            eyebrow="01 · Active Studio"
            title="File & Document Studio"
            description={`${ACTIVE_FILE_STUDIO_PRODUCTS.length} verified utilities across ${FILE_STUDIO_CATEGORIES.length} categories for PDFs, spreadsheets, documents, images, archives, and structured text.`}
            actionLabel={`Browse all ${ACTIVE_FILE_STUDIO_PRODUCTS.length} tools`}
            actionTo="/files/tools"
            accentClass="text-[#0F766E] dark:text-[#5EEAD4]"
          />
        </RevealBlock>

        {/* Interactive Studio Group Switcher */}
        <RevealBlock delay={0.05}>
          <div className="flex items-center gap-1 p-1 rounded-[12px] surface-inset w-fit overflow-x-auto no-scrollbar max-w-full" role="tablist" aria-label="Filter featured studio tools">
            {(
              [
                { id: 'featured', label: 'Featured' },
                { id: 'docs', label: 'PDF & Docs' },
                { id: 'data', label: 'Data & Code' },
                { id: 'media', label: 'Media & Archive' },
              ] as const
            ).map((tab) => {
              const active = studioFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStudioFilter(tab.id)}
                  className={`relative px-3.5 py-1.5 rounded-[9px] text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'text-[#0B1120] dark:text-white'
                      : 'text-[#5B6577] dark:text-[#8E9AAF] hover:text-[#0B1120] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="home-studio-filter-pill"
                      transition={prefersReducedMotion ? { duration: 0 } : MOTION_TOKENS.springSnappy}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[9px] bg-white dark:bg-[#141B29] border border-[#0F172A]/10 dark:border-white/12 shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </RevealBlock>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Lead Visual Card with Scroll Parallax */}
          <RevealBlock className="lg:col-span-5 flex">
            <InteractiveSpotlightSurface
              accentRgba="rgba(15, 118, 110, 0.11)"
              className="group w-full surface-flat uv-specular-top rounded-[16px] hover:border-[#0F766E]/40 dark:hover:border-[#2DD4BF]/35 transition-colors"
            >
              <Link to={flagshipTool.routePath} className="h-full p-5 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="uv-spec-label text-[#0F766E] dark:text-[#5EEAD4]">
                      Flagship tool
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#5B6577] group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                  </div>

                  <ParallaxMediaFrame className="rounded-[12px] border border-[#0F172A]/[0.08] dark:border-white/[0.08]" shiftPercent={5}>
                    <EditorialVisual
                      src={EDITORIAL_MEDIA.studioWorkspace}
                      alt="Minimalist archival paper, anodized ruler, and optical lens over dark slate"
                      aspectClass="aspect-[16/10]"
                    />
                  </ParallaxMediaFrame>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#0B1120] dark:text-[#F4F6FA] group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] transition-colors">
                      {flagshipTool.title}
                    </h3>
                    <p className="text-sm text-[#4B5565] dark:text-[#98A3B5] leading-relaxed">
                      {flagshipTool.summary}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t uv-hairline flex items-center justify-between gap-3 text-xs">
                  <span className="font-mono text-[#5B6577] dark:text-[#8E9AAF] truncate">
                    {flagshipTool.inputFormatsLabel}
                  </span>
                  <span className="font-semibold text-[#0F766E] dark:text-[#5EEAD4] inline-flex items-center gap-1 whitespace-nowrap">
                    Launch
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </InteractiveSpotlightSurface>
          </RevealBlock>

          {/* 6 Interactive Spotlight Utility Cards */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={studioFilter}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: MOTION_TOKENS.easeOut }}
                className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 h-full"
              >
                {visibleStudioTools.map((tool) => {
                  const Icon = getToolIcon(tool.routePath);
                  return (
                    <InteractiveSpotlightSurface
                      key={tool.id}
                      accentRgba="rgba(15, 118, 110, 0.10)"
                      className="group surface-flat rounded-[16px] hover:border-[#0F766E]/40 dark:hover:border-[#2DD4BF]/35 transition-colors"
                    >
                      <Link
                        to={tool.routePath}
                        className="h-full p-5 flex flex-col justify-between gap-5"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="w-8 h-8 rounded-[9px] surface-inset inline-flex items-center justify-center text-[#0F766E] dark:text-[#5EEAD4]">
                              <Icon className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <ArrowUpRight className="w-4 h-4 text-[#64748B] opacity-40 group-hover:opacity-100 group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                          </div>
                          <div className="space-y-1">
                            <h3 className="font-display text-[15px] font-bold text-[#0B1120] dark:text-[#F4F6FA] group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] transition-colors">
                              {tool.shortTitle}
                            </h3>
                            <p className="text-xs text-[#4B5565] dark:text-[#98A3B5] leading-relaxed line-clamp-2">
                              {tool.summary}
                            </p>
                          </div>
                        </div>
                        <p className="font-mono text-[10px] tracking-[0.04em] text-[#5B6577] dark:text-[#8E9AAF] pt-3 border-t uv-hairline truncate">
                          {tool.inputFormatsLabel}
                        </p>
                      </Link>
                    </InteractiveSpotlightSurface>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <RevealBlock delay={0.08}>
          <StudioPipelineDiagram />
        </RevealBlock>
      </section>

      {/* =====================================================================
          02 · LOCAL-FIRST ARCHITECTURE — Scroll-Depth Stage + Interactive SVG
          ===================================================================== */}
      <ScrollDepthStage>
        <section
          id="home-arch"
          aria-labelledby="home-arch-heading"
          className="surface-flat rounded-[20px] p-6 sm:p-8 lg:p-10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="uv-spec-label text-[#0F766E] dark:text-[#5EEAD4]">
                02 · Local-first architecture
              </p>
              <h2
                id="home-arch-heading"
                className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0B1120] dark:text-[#F4F6FA] leading-[1.12]"
              >
                Your files never touch a server.
              </h2>
              <p className="text-sm text-[#4B5565] dark:text-[#98A3B5] leading-relaxed">
                Click any stage in the diagram to inspect how every parser, PDF converter, spreadsheet view, and SHA-256 checksum executes strictly inside your browser tab.
              </p>
              <ul className="space-y-2 pt-1 text-xs sm:text-sm text-[#222C3F] dark:text-[#D5DCEB]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4] shrink-0" aria-hidden="true" />
                  <span>No accounts, no queues, no file-size paywalls</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4] shrink-0" aria-hidden="true" />
                  <span>Works offline after first load when installed as a PWA</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4] shrink-0" aria-hidden="true" />
                  <span>Verify zero uploads directly in your browser DevTools</span>
                </li>
              </ul>
              <div className="pt-2">
                <Link
                  to="/privacy"
                  className="text-xs font-semibold text-[#0F766E] dark:text-[#5EEAD4] uv-hairline-link inline-flex items-center gap-1"
                >
                  <span>Read the Privacy Policy</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <LocalArchitectureDiagram />
            </div>
          </div>
        </section>
      </ScrollDepthStage>

      {/* =====================================================================
          03 · DISCOVER DIRECTORY — Filterable Ledger Table + Parallax Banner
          ===================================================================== */}
      <section id="home-discover" aria-labelledby="home-discover-heading" className="space-y-8">
        <RevealBlock>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-5">
              <SectionHeader
                id="home-discover-heading"
                eyebrow="03 · Independent Directory"
                title="Discover Trusted Software"
                description={`${DISCOVER_TOOLS.length} verified products across ${DISCOVER_CATEGORIES.length} categories with transparent pricing, offline status, and direct official links.`}
                accentClass="text-[#B45309] dark:text-[#FBBF24]"
              />
              <div
                className="flex items-center gap-1 p-1 rounded-[12px] surface-inset w-fit overflow-x-auto no-scrollbar max-w-full"
                role="tablist"
                aria-label="Filter Discover directory rows"
              >
                {discoverTabs.map((tab) => {
                  const active = discoverFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDiscoverFilter(tab.id)}
                      className={`relative px-3.5 py-1.5 rounded-[9px] text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'text-[#0B1120] dark:text-white'
                          : 'text-[#5B6577] dark:text-[#8E9AAF] hover:text-[#0B1120] dark:hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="home-discover-filter-pill"
                          transition={prefersReducedMotion ? { duration: 0 } : MOTION_TOKENS.springSnappy}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-[9px] bg-white dark:bg-[#141B29] border border-[#0F172A]/10 dark:border-white/12 shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <ParallaxMediaFrame
              className="lg:col-span-5 rounded-[14px] border border-[#0F172A]/[0.08] dark:border-white/[0.08]"
              shiftPercent={6}
            >
              <EditorialVisual
                src={EDITORIAL_MEDIA.discoverEditorial}
                alt="Brushed steel, matte ceramic, and smoked glass modular blocks in warm amber light"
                aspectClass="aspect-[21/9]"
              />
            </ParallaxMediaFrame>
          </div>
        </RevealBlock>

        {/* Hairline Ledger Table */}
        <RevealBlock delay={0.06}>
          <div className="surface-flat rounded-[16px] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b uv-hairline bg-[#F8FAFC] dark:bg-[#0A0E16] font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#5B6577] dark:text-[#8E9AAF]">
                    <th className="py-3 px-5 font-medium">Product</th>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium">Pricing</th>
                    <th className="py-3 px-4 font-medium">Offline</th>
                    <th className="py-3 px-5 text-right font-medium">Entry</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F172A]/[0.07] dark:divide-white/[0.07]">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {visibleDiscover.map((tool) => {
                      const cat = getDiscoverCategory(tool.primaryCategory);
                      return (
                        <motion.tr
                          layout
                          key={`${discoverFilter}-${tool.id}`}
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                          transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: MOTION_TOKENS.easeOut }}
                          className="group hover:bg-[#F8FAFC] dark:hover:bg-[#111723] transition-colors"
                        >
                          <td className="py-3.5 px-5">
                            <Link
                              to={`/discover/${tool.slug}`}
                              className="block space-y-0.5 focus-visible:outline-none focus-visible:underline"
                            >
                              <p className="font-display text-[15px] font-bold text-[#0B1120] dark:text-[#F4F6FA] group-hover:text-[#B45309] dark:group-hover:text-[#FBBF24] transition-colors">
                                {tool.name}
                              </p>
                              <p className="text-xs text-[#5B6577] dark:text-[#8E9AAF] line-clamp-1 max-w-md">
                                {tool.tagline}
                              </p>
                            </Link>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-medium text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap">
                            {cat.shortLabel}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-[#5B6577] dark:text-[#8E9AAF] whitespace-nowrap">
                            {PRICING_MODEL_LABELS[tool.pricingModel]}
                          </td>
                          <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                            {tool.offlineSupport === 'yes' ? (
                              <span className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#5EEAD4] font-medium">
                                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                                Yes
                              </span>
                            ) : (
                              <span className="text-[#5B6577] dark:text-[#8E9AAF]">Online</span>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <Link
                              to={`/discover/${tool.slug}`}
                              className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] inline-flex items-center gap-1 hover:underline underline-offset-4"
                            >
                              Profile
                              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                            </Link>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
            <div className="px-5 py-3.5 border-t uv-hairline bg-[#F8FAFC] dark:bg-[#0A0E16] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3 text-[#5B6577] dark:text-[#8E9AAF]">
                <span className="font-mono uppercase tracking-[0.06em] text-[10px]">Collections:</span>
                {DISCOVER_COLLECTIONS.slice(0, 3).map((col) => (
                  <Link
                    key={col.id}
                    to="/discover#discover-collections-heading"
                    className="font-medium text-[#334155] dark:text-[#CBD5E1] hover:text-[#B45309] dark:hover:text-[#FBBF24] transition-colors"
                  >
                    {col.title}
                  </Link>
                ))}
              </div>
              <Link
                to="/discover"
                className="font-semibold text-[#0B1120] dark:text-white inline-flex items-center gap-1 hover:text-[#B45309] dark:hover:text-[#FBBF24]"
              >
                <span>All {DISCOVER_TOOLS.length} entries</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* =====================================================================
          04 · HOW-TO SPREAD — Featured Manual + Scroll-Linked Timeline Spine
          ===================================================================== */}
      <section id="home-howto" aria-labelledby="home-howto-heading" className="space-y-8">
        <RevealBlock>
          <SectionHeader
            id="home-howto-heading"
            eyebrow="04 · Practical Manuals"
            title="How-To Guides"
            description="Direct answers and verified step-by-step walkthroughs for everyday privacy, security, and file tasks."
            actionLabel={`All ${HOW_TO_GUIDES.length} guides`}
            actionTo="/how-to"
            accentClass="text-[#15803D] dark:text-[#4ADE80]"
          />
        </RevealBlock>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {leadGuide && (
            <RevealBlock className="lg:col-span-5 flex">
              <InteractiveSpotlightSurface
                accentRgba="rgba(21, 128, 61, 0.10)"
                className="group w-full surface-flat rounded-[16px] hover:border-[#15803D]/40 dark:hover:border-[#4ADE80]/35 transition-colors"
              >
                <Link
                  to={`/how-to/${leadGuide.slug}`}
                  className="h-full p-6 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <MetaLine
                      items={['Featured guide', leadGuide.difficulty, `${leadGuide.estimatedMinutes} min`]}
                      className="text-[#15803D] dark:text-[#4ADE80]"
                    />
                    <h3 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-[-0.025em] text-[#0B1120] dark:text-[#F4F6FA] leading-[1.15] group-hover:text-[#15803D] dark:group-hover:text-[#4ADE80] transition-colors">
                      {leadGuide.title}
                    </h3>
                    <p className="text-sm text-[#4B5565] dark:text-[#98A3B5] leading-relaxed">
                      {leadGuide.shortAnswer}
                    </p>
                  </div>
                  <div className="pt-4 border-t uv-hairline flex items-center justify-between text-xs font-semibold text-[#15803D] dark:text-[#4ADE80]">
                    <span>{leadGuide.steps.length} numbered steps</span>
                    <span className="inline-flex items-center gap-1">
                      Read guide
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </InteractiveSpotlightSurface>
            </RevealBlock>
          )}

          <div
            ref={howToListRef}
            className="lg:col-span-7 relative sm:pl-6 divide-y divide-[#0F172A]/[0.08] dark:divide-white/[0.08] border-y uv-hairline"
          >
            <ScrollProgressSpine containerRef={howToListRef} />
            {listGuides.map((g, idx) => (
              <RevealBlock key={g.id} delay={idx * 0.05} yOffset={14}>
                <Link
                  to={`/how-to/${g.slug}`}
                  className="group py-4 sm:py-5 px-2 flex items-start gap-4 hover:bg-white/70 dark:hover:bg-[#0D1119]/70 transition-colors"
                >
                  <span className="font-mono text-xs tabular-nums text-[#5B6577] dark:text-[#8E9AAF] pt-0.5 shrink-0">
                    {String(idx + 2).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <MetaLine
                      items={[g.difficulty, `${g.estimatedMinutes} min`]}
                      className="text-[#15803D] dark:text-[#4ADE80]"
                    />
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#0B1120] dark:text-[#F4F6FA] group-hover:text-[#15803D] dark:group-hover:text-[#4ADE80] transition-colors leading-snug">
                      {g.title}
                    </h3>
                    <p className="text-xs text-[#4B5565] dark:text-[#98A3B5] line-clamp-1">
                      {g.shortAnswer}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 shrink-0 mt-1 text-[#64748B] group-hover:text-[#15803D] dark:group-hover:text-[#4ADE80] group-hover:translate-x-0.5 transition-all" aria-hidden="true" />
                </Link>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          05 · UVORA TECH FRONT PAGE — Parallax Magazine Lead + Briefings Stack
          ===================================================================== */}
      <section id="home-tech" aria-labelledby="home-tech-heading" className="space-y-8">
        <RevealBlock>
          <SectionHeader
            id="home-tech-heading"
            eyebrow="05 · UVORA Tech"
            title="Briefings & Signals"
            description="Sourced technology briefings separating what happened, what is confirmed, and what remains open."
            actionLabel={`All ${TECH_ARTICLES.length} briefings`}
            actionTo="/tech"
            accentClass="text-[#C23B2B] dark:text-[#FB8072]"
          />
        </RevealBlock>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {leadTech && (
            <RevealBlock className="lg:col-span-7 flex">
              <InteractiveSpotlightSurface
                accentRgba="rgba(194, 59, 43, 0.09)"
                className="group w-full surface-flat rounded-[16px] hover:border-[#C23B2B]/40 dark:hover:border-[#FB8072]/35 transition-colors"
              >
                <Link to={`/tech/${leadTech.slug}`} className="h-full flex flex-col">
                  <ParallaxMediaFrame shiftPercent={6}>
                    <EditorialVisual
                      src={EDITORIAL_MEDIA.techMasthead}
                      alt="Optical prism refracting warm coral light inside a matte titanium frame"
                      aspectClass="aspect-[16/9]"
                    />
                  </ParallaxMediaFrame>
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <MetaLine
                        items={[leadTech.topic, leadTech.publishedDisplay, `${leadTech.primarySources.length} sources`]}
                        className="text-[#C23B2B] dark:text-[#FB8072]"
                      />
                      <h3 className="font-serif text-2xl sm:text-[2rem] font-medium tracking-[-0.02em] leading-[1.15] text-[#0B1120] dark:text-[#F4F6FA] group-hover:text-[#C23B2B] dark:group-hover:text-[#FB8072] transition-colors">
                        {leadTech.headline}
                      </h3>
                      <p className="text-sm text-[#4B5565] dark:text-[#98A3B5] leading-relaxed line-clamp-3">
                        {leadTech.dek}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#C23B2B] dark:text-[#FB8072] inline-flex items-center gap-1 pt-2 border-t uv-hairline">
                      Read briefing
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </InteractiveSpotlightSurface>
            </RevealBlock>
          )}

          <RevealBlock delay={0.08} className="lg:col-span-5 flex">
            <div className="w-full surface-flat rounded-[16px] divide-y divide-[#0F172A]/[0.08] dark:divide-white/[0.08] flex flex-col overflow-hidden">
              {stackedTech.map((item) => (
                <Link
                  key={item.id}
                  to={`/tech/${item.slug}`}
                  className="group p-5 flex-1 flex flex-col justify-between gap-2 hover:bg-[#F8FAFC] dark:hover:bg-[#111723] transition-colors"
                >
                  <MetaLine
                    items={[item.topic, item.publishedDisplay]}
                    className="text-[#C23B2B] dark:text-[#FB8072]"
                  />
                  <h3 className="font-serif text-lg font-medium leading-snug text-[#0B1120] dark:text-[#F4F6FA] group-hover:text-[#C23B2B] dark:group-hover:text-[#FB8072] transition-colors">
                    {item.headline}
                  </h3>
                  <p className="font-mono text-[10.5px] text-[#5B6577] dark:text-[#8E9AAF]">
                    {item.primarySources.length} primary sources
                  </p>
                </Link>
              ))}
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* =====================================================================
          06 · EXPLAINERS MONOGRAPH SHELF — Expandable Preview Reading List
          ===================================================================== */}
      <section id="home-explainers" aria-labelledby="home-explainers-heading" className="space-y-8">
        <RevealBlock>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8">
              <SectionHeader
                id="home-explainers-heading"
                eyebrow="06 · Evergreen Research"
                title="Explainers & Monographs"
                description="Calm, structured essays with inline definitions, comparison tables, and transparent methodology notes."
                actionLabel="Open Explainers"
                actionTo="/explainers"
                accentClass="text-[#3730A3] dark:text-[#A5B4FC]"
              />
            </div>
            <ParallaxMediaFrame
              className="lg:col-span-4 rounded-[14px] border border-[#0F172A]/[0.08] dark:border-white/[0.08]"
              shiftPercent={6}
            >
              <EditorialVisual
                src={EDITORIAL_MEDIA.explainersMonograph}
                alt="Layered translucent vellum sheets suspended over dark slate in gallery light"
                aspectClass="aspect-[21/9]"
              />
            </ParallaxMediaFrame>
          </div>
        </RevealBlock>

        <div className="divide-y divide-[#0F172A]/[0.08] dark:divide-white/[0.08] border-y uv-hairline">
          {monographExplainers.map((exp, idx) => {
            const isExpanded = expandedExplainerId === exp.id;
            return (
              <div key={exp.id} className="transition-colors hover:bg-white/60 dark:hover:bg-[#0D1119]/60">
                <div className="py-4 sm:py-5 px-2 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline">
                  <span className="md:col-span-1 font-mono text-xs tabular-nums text-[#3730A3] dark:text-[#A5B4FC]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <Link
                    to={`/explainers/${exp.slug}`}
                    className="md:col-span-6 font-serif text-lg sm:text-xl font-medium text-[#0B1120] dark:text-[#F4F6FA] hover:text-[#3730A3] dark:hover:text-[#A5B4FC] transition-colors leading-snug"
                  >
                    {exp.title}
                  </Link>
                  <p className="md:col-span-3 text-xs font-mono text-[#5B6577] dark:text-[#8E9AAF]">
                    {exp.topic} · {exp.readingMinutes} min read
                  </p>
                  <div className="md:col-span-2 flex items-center md:justify-end gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setExpandedExplainerId(isExpanded ? null : exp.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 font-medium text-[#5B6577] dark:text-[#8E9AAF] hover:text-[#0B1120] dark:hover:text-white cursor-pointer transition-colors"
                    >
                      <span>{isExpanded ? 'Hide' : 'Preview'}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <Link
                      to={`/explainers/${exp.slug}`}
                      className="font-semibold text-[#3730A3] dark:text-[#A5B4FC] inline-flex items-center gap-1 hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      <span>{exp.glossary.length} terms</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: MOTION_TOKENS.easeOut }}
                      className="overflow-hidden"
                    >
                      <div className="px-2 md:pl-[calc(8.333%+1.5rem)] pb-5 space-y-3">
                        <p className="text-sm text-[#4B5565] dark:text-[#98A3B5] leading-relaxed max-w-[68ch]">
                          {exp.abstract}
                        </p>
                        {exp.keyTakeaways.length > 0 && (
                          <ul className="space-y-1.5 text-xs text-[#222C3F] dark:text-[#D5DCEB]">
                            {exp.keyTakeaways.slice(0, 2).map((point) => (
                              <li key={point} className="flex items-start gap-2">
                                <span aria-hidden="true" className="text-[#3730A3] dark:text-[#A5B4FC] mt-0.5">
                                  ·
                                </span>
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          CLOSING ACTION BAND — Calm Architectural Call to Action + PWA Install
          ===================================================================== */}
      <RevealBlock>
        <section aria-label="Start using UVORA" className="surface-flat rounded-[20px] p-6 sm:p-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <span className="w-11 h-11 rounded-[12px] surface-inset inline-flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-5 h-5 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
              </span>
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0B1120] dark:text-[#F4F6FA]">
                  Private tools. Cited publishing.
                </h2>
                <p className="text-sm text-[#4B5565] dark:text-[#98A3B5] leading-relaxed">
                  Install UVORA for instant offline access to every browser-local utility, or start working right now without creating an account.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/files"
                className="group min-h-[42px] px-5 rounded-[10px] bg-[#0F766E] hover:bg-[#0D655E] dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] text-white dark:text-[#042F2E] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>Open File Studio</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <Link
                to="/files/tools"
                className="min-h-[42px] px-4 rounded-[10px] border border-[#0F172A]/12 dark:border-white/14 text-sm font-semibold text-[#0B1120] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-[#141A26] inline-flex items-center transition-colors whitespace-nowrap"
              >
                All {ACTIVE_FILE_STUDIO_PRODUCTS.length} tools
              </Link>
              <PWAInstallButton />
            </div>
          </div>
        </section>
      </RevealBlock>
    </div>
  );
}
