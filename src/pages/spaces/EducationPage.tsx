import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Circle,
  PlayCircle,
  RotateCcw,
  Wrench,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { usePageContextualAction } from '../../app/providers/ContextualActionContext';
import { useLibrary } from '../../app/providers/LibraryContext';
import { FlashcardsStudio } from '../../components/education/FlashcardsStudio';
import { SpaceSwitcherStrip } from '../../components/navigation/SpaceSwitcherStrip';
import { Button } from '../../components/ui/Button';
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

const LESSON_PRACTICE_LINKS: Record<string, { label: string; to: string }> = {
  'edu-structured-learning': {
    label: 'Practice with Markdown Previewer',
    to: '/spaces/tools/safe-markdown-previewer',
  },
  'edu-reading-technical-docs': {
    label: 'Practice with JSON Formatter',
    to: '/spaces/tools/structured-data-json-formatter',
  },
  'edu-digital-note-hygiene': {
    label: 'Practice with Text Formatter',
    to: '/spaces/tools/clean-text-case-formatter',
  },
};

export default function EducationPage() {
  const navigate = useNavigate();
  const section = getSectionById('education');
  const visual = SECTION_VISUALS.education;
  const SectionIcon = visual.icon;
  const lessons = useMemo(() => getEntriesBySection('education'), []);

  const {
    completedLessonIds,
    isLessonCompleted,
    toggleLessonCompleted,
    resetLessonProgress,
    isSaved,
    toggleSaved,
  } = useLibrary();

  const [selectedCategory, setSelectedCategory] = useState('All');

  const completedCount = lessons.filter((l) => completedLessonIds.includes(l.id)).length;
  const progressPct = lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;
  const nextIncompleteLesson = lessons.find((l) => !completedLessonIds.includes(l.id)) ?? lessons[0];

  usePageContextualAction(
    nextIncompleteLesson
      ? {
          id: 'edu-resume-next',
          icon: PlayCircle,
          label: `Open next lesson: ${nextIncompleteLesson.title}`,
          onAction: () => navigate(getEntryPath(nextIncompleteLesson)),
          tone: 'accent',
        }
      : null
  );

  const filteredLessons = useMemo(() => {
    if (selectedCategory === 'All') return lessons;
    return lessons.filter((lesson) => lesson.category === selectedCategory);
  }, [lessons, selectedCategory]);

  return (
    <div className="w-full space-y-5">
      <SpaceSwitcherStrip />

      {/* Editorial Learning Studio Header + Progress Tracker */}
      <GlassCard
        material="crystal"
        accentEdge={visual.edge}
        ambientGlow={visual.orbGlow}
        className="rounded-[28px] overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-5 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <span
                    className={`w-11 h-11 rounded-[15px] border flex items-center justify-center shrink-0 ${visual.iconBg}`}
                  >
                    <SectionIcon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      Structured Learning Studio · {lessons.length} hands-on lessons
                    </p>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
                      {section.title}
                    </h1>
                  </div>
                </div>
                <p className="mt-3 text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed">
                  {section.description}
                </p>
              </div>

              {nextIncompleteLesson && (
                <Link
                  to={getEntryPath(nextIncompleteLesson)}
                  className="self-start sm:self-auto min-h-[42px] px-4 rounded-xl uv-accent-bg text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <PlayCircle className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {completedCount === 0
                      ? 'Start Path'
                      : completedCount === lessons.length
                        ? 'Review Lesson 1'
                        : 'Continue Path'}
                  </span>
                </Link>
              )}
            </div>

            {/* Local Progress Meter */}
            <div className="rounded-[18px] surface-subtle p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0A1124] dark:text-white tabular-nums">
                  Local Study Progress: {completedCount} of {lessons.length} completed ({progressPct}%)
                </span>
                {completedCount > 0 && (
                  <Button variant="ghost" size="sm" onClick={resetLessonProgress}>
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </Button>
                )}
              </div>
              <div
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Education lesson completion progress"
                className="h-2 w-full rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Saved strictly in local browser storage on this device.
              </p>
            </div>
          </div>

          <div className="lg:col-span-4 relative min-h-[160px] bg-[#070B16]">
            <SafeImage
              src={STUDIO_MEDIA.learningEditorial}
              alt={STUDIO_MEDIA.learningEditorialAlt}
              fallbackTitle="Education Studio"
              subtleDarkScrim
              containerClassName="absolute inset-0 w-full h-full"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </GlassCard>

      {/* Interactive Active Recall Flashcards Studio */}
      <FlashcardsStudio />

      {/* Topic Filter */}
      <div
        role="tablist"
        aria-label="Filter lessons by topic"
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

      {/* Ordered Learning Path List */}
      {filteredLessons.length === 0 ? (
        <EmptyState
          title="No lessons in this topic"
          description="Select All to view the complete foundational learning path."
          actionLabel="Show All Lessons"
          onAction={() => setSelectedCategory('All')}
        />
      ) : (
        <div className="space-y-3.5">
          {filteredLessons.map((lesson, idx) => {
            const done = isLessonCompleted(lesson.id);
            const saved = isSaved(lesson.id);
            const practice = LESSON_PRACTICE_LINKS[lesson.id];
            return (
              <SurfaceCard key={lesson.id} variant="solid" className="p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        Module 0{idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{lesson.category}</span>
                      {lesson.contentType === 'lesson' && lesson.difficulty && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{lesson.difficulty}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{lesson.readingTime}</span>
                    </div>

                    <Link
                      to={getEntryPath(lesson)}
                      className="mt-1.5 block font-display text-lg sm:text-xl font-bold text-[#0A1124] dark:text-white hover:text-[var(--uvora-accent)] transition-colors"
                    >
                      {lesson.title}
                    </Link>

                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-[66ch]">
                      {lesson.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-label={
                      saved
                        ? `Remove ${lesson.title} from Library`
                        : `Save ${lesson.title} to Library`
                    }
                    aria-pressed={saved}
                    onClick={() => toggleSaved(lesson.id)}
                    className="min-h-[40px] min-w-[40px] rounded-xl surface-subtle flex items-center justify-center text-slate-500 dark:text-slate-300 cursor-pointer shrink-0"
                  >
                    {saved ? (
                      <BookmarkCheck className="w-4 h-4 uv-accent-text" aria-hidden="true" />
                    ) : (
                      <Bookmark className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="rounded-[14px] surface-subtle p-3.5 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    What you will practice
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {lesson.keyPoints.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-mono text-emerald-700 dark:text-emerald-400 shrink-0">
                          0{i + 1}.
                        </span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 border-t border-slate-900/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={done}
                      onClick={() => toggleLessonCompleted(lesson.id)}
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                        done
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25'
                          : 'surface-subtle text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {done ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>Completed</span>
                        </>
                      ) : (
                        <>
                          <Circle className="w-4 h-4" aria-hidden="true" />
                          <span>Mark Completed</span>
                        </>
                      )}
                    </button>

                    {practice && (
                      <Link
                        to={practice.to}
                        className="min-h-[40px] px-3.5 rounded-xl surface-subtle surface-interactive text-xs font-semibold uv-accent-text inline-flex items-center gap-1.5"
                      >
                        <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{practice.label}</span>
                      </Link>
                    )}
                  </div>

                  <Link
                    to={getEntryPath(lesson)}
                    className="min-h-[40px] px-4 rounded-xl uv-accent-bg text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <span>Read Full Lesson</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
