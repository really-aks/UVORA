import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Circle,
  PlayCircle,
  RotateCcw,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { usePageContextualAction } from '../../app/providers/ContextualActionContext';
import { useLibrary } from '../../app/providers/LibraryContext';
import { SpaceSwitcherStrip } from '../../components/navigation/SpaceSwitcherStrip';
import { Button } from '../../components/ui/Button';
import { GlassCard } from '../../components/ui/GlassCard';
import { EmptyState } from '../../components/ui/StateDisplay';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { SECTION_VISUALS } from '../../components/ui/UvoraBrand';
import { getEntriesBySection, getEntryPath, getSectionById } from '../../data/platformData';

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

      {/* Space Header + Local Learning Progress */}
      <GlassCard
        material="crystal"
        accentEdge={visual.edge}
        ambientGlow={visual.orbGlow}
        className="rounded-[28px] p-5 sm:p-7 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <div className="flex items-center gap-3">
              <span className={`w-11 h-11 rounded-[15px] border flex items-center justify-center shrink-0 ${visual.iconBg}`}>
                <SectionIcon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Structured Learning · {lessons.length} core lessons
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
              className="self-start sm:self-auto min-h-[44px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <PlayCircle className="w-4 h-4" aria-hidden="true" />
              <span>{completedCount === 0 ? 'Start Learning' : completedCount === lessons.length ? 'Review First Lesson' : 'Resume Next Lesson'}</span>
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
                <span>Reset Progress</span>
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
            Progress is saved locally in your browser and does not sync across devices.
          </p>
        </div>
      </GlassCard>

      {/* Topic Filter */}
      <div role="tablist" aria-label="Filter lessons by topic" className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {section.categories.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={selectedCategory === cat}
            onClick={() => setSelectedCategory(cat)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#2563EB] text-white'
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
        <div className="space-y-3">
          {filteredLessons.map((lesson, idx) => {
            const done = isLessonCompleted(lesson.id);
            const saved = isSaved(lesson.id);
            return (
              <SurfaceCard key={lesson.id} variant="solid" className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        Lesson 0{idx + 1}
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
                      className="mt-1.5 block font-display text-lg font-bold text-[#0A1124] dark:text-white hover:text-[#2563EB] dark:hover:text-cyan-300 transition-colors"
                    >
                      {lesson.title}
                    </Link>

                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-[66ch]">
                      {lesson.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-label={saved ? `Remove ${lesson.title} from Library` : `Save ${lesson.title} to Library`}
                    aria-pressed={saved}
                    onClick={() => toggleSaved(lesson.id)}
                    className="min-h-[40px] min-w-[40px] rounded-xl surface-subtle flex items-center justify-center text-slate-500 dark:text-slate-300 cursor-pointer shrink-0"
                  >
                    {saved ? (
                      <BookmarkCheck className="w-4 h-4 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
                    ) : (
                      <Bookmark className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Learning Objectives Preview */}
                <div className="rounded-[14px] surface-subtle p-3.5 space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Key takeaways in this lesson
                  </p>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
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

                <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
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
                        <span>Mark as completed</span>
                      </>
                    )}
                  </button>

                  <Link
                    to={getEntryPath(lesson)}
                    className="min-h-[40px] px-4 rounded-xl surface-subtle surface-interactive text-xs font-semibold text-[#0A1124] dark:text-white inline-flex items-center gap-1.5"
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
