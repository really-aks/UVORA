import {
  ArrowRight,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useLibrary } from '../../app/providers/LibraryContext';
import { SpaceSwitcherStrip } from '../../components/navigation/SpaceSwitcherStrip';
import { GlassCard } from '../../components/ui/GlassCard';
import { SafeImage } from '../../components/ui/SafeImage';
import { EmptyState } from '../../components/ui/StateDisplay';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { SECTION_VISUALS } from '../../components/ui/UvoraBrand';
import {
  STUDIO_MEDIA,
  getEntriesBySection,
  getEntryPath,
  getSectionById,
} from '../../data/platformData';

const PUBLIC_TECH_GLOSSARY = [
  {
    term: 'Browser-Local Memory (Blob & ArrayBuffer)',
    definition:
      'Modern web browsers can read, parse, and transform documents, spreadsheets, PDFs, and images inside private client RAM without ever transmitting file bytes to a remote server.',
  },
  {
    term: 'OpenXML Office Archives (DOCX / XLSX / PPTX)',
    definition:
      'Standard Microsoft Office files are compressed ZIP containers holding structured XML files for document paragraphs, worksheet cells, and slide text.',
  },
  {
    term: 'RFC 8259 Strict JSON',
    definition:
      'The formal JavaScript Object Notation specification requiring double-quoted keys, no trailing commas, and no comments so structured payloads interchange reliably across systems.',
  },
  {
    term: 'WCAG 2.1 Relative Luminance Contrast',
    definition:
      'An international accessibility formula comparing foreground text and background luminance: at least 4.5:1 for normal body copy (AA) and 7:1 for enhanced readability (AAA).',
  },
  {
    term: 'Web Crypto API (SubtleCrypto)',
    definition:
      'Hardware-backed browser cryptography built into standard web engines for generating RFC 4122 UUIDs and SHA-256/SHA-512 integrity digests without third-party servers.',
  },
];

export default function TechnologyPage() {
  const section = getSectionById('technology');
  const visual = SECTION_VISUALS.technology;
  const SectionIcon = visual.icon;
  const articles = useMemo(() => getEntriesBySection('technology'), []);
  const { isSaved, toggleSaved } = useLibrary();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [openGlossaryTerm, setOpenGlossaryTerm] = useState<string | null>(
    PUBLIC_TECH_GLOSSARY[0].term
  );

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return articles;
    return articles.filter((a) => a.category === selectedCategory);
  }, [articles, selectedCategory]);

  return (
    <div className="w-full space-y-5">
      <SpaceSwitcherStrip />

      {/* Editorial Technology Header */}
      <GlassCard
        material="crystal"
        accentEdge={visual.edge}
        ambientGlow={visual.orbGlow}
        className="rounded-[28px] overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-5 sm:p-7 flex flex-col justify-center">
            <div className="flex items-center gap-3">
              <span
                className={`w-11 h-11 rounded-[15px] border flex items-center justify-center shrink-0 ${visual.iconBg}`}
              >
                <SectionIcon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Technology Explainers · {articles.length} public briefings
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
                  {section.title}
                </h1>
              </div>
            </div>
            <p className="mt-3 text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed max-w-2xl">
              {section.description}
            </p>
          </div>
          <div className="lg:col-span-4 relative min-h-[150px] bg-[#070B16]">
            <SafeImage
              src={STUDIO_MEDIA.techSystems}
              alt={STUDIO_MEDIA.techSystemsAlt}
              fallbackTitle="Technology Systems"
              subtleDarkScrim
              containerClassName="absolute inset-0 w-full h-full"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </GlassCard>

      {/* Topic Filter */}
      <div
        role="tablist"
        aria-label="Filter technology topics"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
      >
        {section.categories.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={selectedCategory === cat}
            onClick={() => setSelectedCategory(cat)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === cat
                ? 'uv-accent-bg'
                : 'surface-subtle text-slate-700 dark:text-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Main Split: Explainers + Public Technology Glossary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-4">
          {filtered.length === 0 ? (
            <EmptyState
              title="No explainers in this category"
              description="Switch back to All to read every technology explainer."
              actionLabel="Show All"
              onAction={() => setSelectedCategory('All')}
            />
          ) : (
            filtered.map((article) => {
              const saved = isSaved(article.id);
              return (
                <SurfaceCard
                  key={article.id}
                  variant="solid"
                  accentEdge={visual.edge}
                  className="p-5 sm:p-6 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-semibold ${visual.accentText}`}>
                        {article.category}
                      </span>
                      {article.contentType === 'tech-article' && article.difficulty && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{article.difficulty}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{article.readingTime}</span>
                    </div>
                    <button
                      type="button"
                      aria-label={
                        saved
                          ? `Remove ${article.title} from Library`
                          : `Save ${article.title} to Library`
                      }
                      aria-pressed={saved}
                      onClick={() => toggleSaved(article.id)}
                      className="min-h-[38px] min-w-[38px] -mt-1 -mr-1 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/8 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                    >
                      {saved ? (
                        <BookmarkCheck className="w-4 h-4 uv-accent-text" aria-hidden="true" />
                      ) : (
                        <Bookmark className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <Link
                    to={getEntryPath(article)}
                    className="block font-display text-lg sm:text-xl font-bold text-[#0A1124] dark:text-white hover:text-[var(--uvora-accent)] transition-colors"
                  >
                    {article.title}
                  </Link>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {article.summary}
                  </p>

                  <div className="pt-3 border-t border-slate-900/8 dark:border-white/10 flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                      {article.tags.map((t) => `#${t}`).join('  ')}
                    </span>
                    <Link
                      to={getEntryPath(article)}
                      className="text-xs font-semibold uv-accent-text inline-flex items-center gap-1 hover:underline shrink-0"
                    >
                      <span>Read Explainer</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </SurfaceCard>
              );
            })
          )}
        </div>

        {/* Public Concept Glossary Rail */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20">
          <SurfaceCard variant="solid" className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 uv-accent-text" aria-hidden="true" />
              <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
                Web &amp; File Formats Glossary
              </h2>
            </div>
            <div className="divide-y divide-slate-900/8 dark:divide-white/8">
              {PUBLIC_TECH_GLOSSARY.map((item) => {
                const isOpen = openGlossaryTerm === item.term;
                return (
                  <div key={item.term} className="py-2.5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenGlossaryTerm(isOpen ? null : item.term)}
                      className="w-full min-h-[36px] flex items-center justify-between gap-2 text-left text-xs font-semibold text-[#0A1124] dark:text-white cursor-pointer"
                    >
                      <span>{item.term}</span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.definition}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </SurfaceCard>
        </aside>
      </div>
    </div>
  );
}
