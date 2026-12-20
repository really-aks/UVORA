import { CheckCircle2, Circle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  MetaLine,
  ReadingProgressBar,
  RelatedLinksBlock,
  SectionBackLink,
  ShareCopyBar,
  SourceProvenanceList,
} from '../../components/knowledge/KnowledgeShared';
import { SaveReadingButton } from '../../components/knowledge/SaveReadingButton';
import {
  EXPLAINER_ARTICLES,
  HOW_TO_GUIDES,
  getAuthorById,
  getDiscoverToolBySlug,
  getHowToGuideBySlug,
} from '../../data/knowledge';

const PROGRESS_STORAGE_KEY = 'uvora_howto_progress_v1';

type ProgressMap = Record<string, string[]>;

function readProgress(): ProgressMap {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ProgressMap) : {};
  } catch {
    return {};
  }
}

export default function HowToDetailPage() {
  const { slug = '' } = useParams();
  const guide = getHowToGuideBySlug(slug);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);

  useEffect(() => {
    const map = readProgress();
    setCompletedSteps(Array.isArray(map[slug]) ? map[slug] : []);
  }, [slug]);

  const toggleStep = (stepId: string) => {
    setCompletedSteps((prev) => {
      const next = prev.includes(stepId)
        ? prev.filter((id) => id !== stepId)
        : [...prev, stepId];
      try {
        const all = readProgress();
        all[slug] = next;
        window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(all));
      } catch {
        // Storage unavailable
      }
      return next;
    });
  };

  if (!guide) {
    return (
      <div className="max-w-2xl py-16 space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
          Tutorial not found
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          We couldn’t find a How-To guide at this URL.
        </p>
        <SectionBackLink to="/how-to" label="Back to How-To Library" />
      </div>
    );
  }

  const author = getAuthorById(guide.authorId);
  const reviewer = getAuthorById(guide.reviewerId);
  const relatedGuides = guide.relatedGuideSlugs
    .map((s) => HOW_TO_GUIDES.find((g) => g.slug === s))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));
  const relatedExplainers = guide.relatedExplainerSlugs
    .map((s) => EXPLAINER_ARTICLES.find((e) => e.slug === s))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));
  const relatedTools = guide.relatedDiscoverSlugs
    .map((s) => getDiscoverToolBySlug(s))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const pct =
    guide.steps.length > 0
      ? Math.round((completedSteps.length / guide.steps.length) * 100)
      : 0;

  return (
    <article className="w-full max-w-6xl pb-14 space-y-10 uv-enter">
      <ReadingProgressBar barClassName="bg-[#15803D] dark:bg-[#4ADE80]" />

      <div className="space-y-5">
        <SectionBackLink to="/how-to" label="All How-To guides" />

        <header className="rounded-[18px] surface-flat p-5 sm:p-8 space-y-5">
          <MetaLine
            items={[
              guide.cluster,
              guide.difficulty,
              `${guide.estimatedMinutes} min`,
              `Reviewed ${guide.reviewedAt}`,
            ]}
            className="text-[#15803D] dark:text-[#4ADE80]"
          />

          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.03em] text-[#0B1120] dark:text-white leading-[1.06] max-w-3xl">
            {guide.title}
          </h1>

          {/* Direct answer first */}
          <div className="rounded-[16px] border border-[#15803D]/25 dark:border-[#4ADE80]/25 bg-[#15803D]/[0.05] dark:bg-[#4ADE80]/[0.06] p-5 max-w-prose space-y-1.5">
            <p className="uv-spec-label text-[#166534] dark:text-[#4ADE80]">
              Short answer
            </p>
            <p className="text-sm sm:text-base text-[#0B1120] dark:text-[#F1F5F9] leading-relaxed">
              {guide.shortAnswer}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
            <p className="text-xs text-[#525D70] dark:text-[#94A3B8]">
              Written by {author.name} · Reviewed by {reviewer.name}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <SaveReadingButton kind="how-to" slug={guide.slug} />
              <ShareCopyBar
                title={guide.title}
                showPrint
                reportPath={`/how-to/${guide.slug}`}
              />
            </div>
          </div>
        </header>
      </div>

      {/* Asymmetric Tutorial Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-10 max-w-prose">
          {/* Prerequisites & Privacy */}
          <section className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
              <div className="space-y-1.5">
                <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 dark:text-slate-400">
                  Prerequisites
                </h2>
                <ul className="list-disc pl-5 space-y-1 text-slate-700 dark:text-slate-300">
                  {guide.prerequisites.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 dark:text-slate-400">
                  What you need
                </h2>
                <ul className="list-disc pl-5 space-y-1 text-slate-700 dark:text-slate-300">
                  {guide.requiredTools.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Privacy & cost:{' '}
              </span>
              {guide.costAndPrivacyNote}
            </p>
          </section>

          {/* Interactive Step-by-Step Checklist */}
          <section id="steps" className="space-y-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                Step-by-step instructions
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {completedSteps.length}/{guide.steps.length} done ({pct}%)
              </span>
            </div>

            <ol className="space-y-4">
              {guide.steps.map((step, index) => {
                const done = completedSteps.includes(step.id);
                return (
                  <li
                    key={step.id}
                    id={step.id}
                    className={`rounded-[18px] p-5 transition-all ${
                      done
                        ? 'border border-[#15803D]/35 dark:border-[#4ADE80]/35 bg-[#15803D]/[0.06] dark:bg-[#4ADE80]/[0.06]'
                        : 'surface-flat'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <button
                        type="button"
                        onClick={() => toggleStep(step.id)}
                        aria-pressed={done}
                        aria-label={
                          done
                            ? `Mark step ${index + 1} as incomplete`
                            : `Mark step ${index + 1} as complete`
                        }
                        className="mt-0.5 shrink-0 text-[#15803D] dark:text-[#4ADE80] cursor-pointer print:hidden"
                      >
                        {done ? (
                          <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-400" aria-hidden="true" />
                        )}
                      </button>
                      <div className="space-y-2 min-w-0 flex-1">
                        <p className="text-[11px] font-mono tabular-nums uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                          Step {index + 1}
                        </p>
                        <h3
                          className={`font-display text-lg font-bold leading-snug ${
                            done
                              ? 'text-slate-500 dark:text-slate-400 line-through'
                              : 'text-[#0F141E] dark:text-[#F4F6F9]'
                          }`}
                        >
                          {step.title}
                        </h3>
                        <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                          {step.instruction}
                        </p>
                        {step.tip && (
                          <p className="text-xs text-[#166534] dark:text-[#4ADE80] pt-1">
                            Tip: {step.tip}
                          </p>
                        )}
                        {step.expectedOutcome && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Expected result: {step.expectedOutcome}
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Expected Result */}
          <section className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-6">
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              Expected Result
            </h2>
            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
              {guide.expectedResult}
            </p>
          </section>

          {/* Common Mistakes & Warnings */}
          <section className="space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              Common Mistakes to Avoid
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
              {guide.commonMistakes.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            {guide.warnings && guide.warnings.length > 0 && (
              <div className="rounded-xl border border-rose-300 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/25 p-4 text-sm text-rose-900 dark:text-rose-200 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider">Important note</p>
                {guide.warnings.map((w) => (
                  <p key={w}>{w}</p>
                ))}
              </div>
            )}
          </section>

          {/* Expandable Troubleshooting */}
          {guide.troubleshooting.length > 0 && (
            <section id="troubleshooting" className="space-y-3">
              <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                Troubleshooting
              </h2>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
                {guide.troubleshooting.map((item) => (
                  <details key={item.issue} className="group py-3">
                    <summary className="cursor-pointer font-medium text-sm text-slate-950 dark:text-white list-none flex items-center justify-between gap-2">
                      <span>{item.issue}</span>
                      <span className="text-xs text-slate-500 group-open:hidden">Show</span>
                      <span className="text-xs text-slate-500 hidden group-open:inline">Hide</span>
                    </summary>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.solution}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* Alternative Methods */}
          {guide.alternativeMethods.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                Alternative Approaches
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {guide.alternativeMethods.map((alt) => (
                  <li key={alt}>{alt}</li>
                ))}
              </ul>
            </section>
          )}

          <SourceProvenanceList sources={guide.sources} />
        </div>

        {/* Sticky Sidebar Rail */}
        <aside className="lg:col-span-4 space-y-8 lg:sticky lg:top-20 lg:self-start print:hidden">
          <nav aria-label="Guide contents" className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 dark:text-slate-400">
              In this guide
            </h2>
            <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              {guide.steps.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="hover:text-[#166534] dark:hover:text-[#4ADE80] hover:underline underline-offset-4">
                    {i + 1}. {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <RelatedLinksBlock
            heading="Open in UVORA File Studio"
            links={guide.relatedUvoraTools.map((t) => ({
              title: t.label,
              meta: t.note,
              to: t.to,
            }))}
          />

          <RelatedLinksBlock
            heading="Related Discover Tools"
            links={relatedTools.map((t) => ({
              title: t.name,
              meta: t.company,
              to: `/discover/${t.slug}`,
            }))}
          />

          <RelatedLinksBlock
            heading="Background Explainers"
            links={relatedExplainers.map((e) => ({
              title: e.title,
              meta: `${e.readingMinutes} min read`,
              to: `/explainers/${e.slug}`,
            }))}
          />

          <RelatedLinksBlock
            heading="More How-To Guides"
            links={relatedGuides.map((g) => ({
              title: g.title,
              meta: `${g.difficulty} · ${g.estimatedMinutes} min`,
              to: `/how-to/${g.slug}`,
            }))}
          />

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Step checkmarks are saved locally in this browser only.{' '}
            <Link to="/privacy" className="underline underline-offset-4">
              Privacy details
            </Link>
            .
          </p>
        </aside>
      </div>
    </article>
  );
}
