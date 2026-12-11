import { ArrowRight, Info, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { SECTION_VISUALS, UvoraEmblem } from '../components/ui/UvoraBrand';
import { PLATFORM_SECTIONS, getEntriesBySection, getSpacePath } from '../data/platformData';

export default function AboutPage() {
  return (
    <div className="w-full max-w-3xl space-y-6">
      {/* Header */}
      <SurfaceCard variant="solid" className="p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <UvoraEmblem size={40} />
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2563EB] dark:text-cyan-300">
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
              <span>About</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
              UVORA
            </h1>
          </div>
        </div>

        <p className="mt-4 text-base font-medium text-[#0A1124] dark:text-white">
          One place. Endless possibilities.
        </p>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          UVORA (pronounced <em>Yoo-VOR-ah</em>) is a unified, calm web workspace bringing together interactive client-side tools, structured learning guides, technology references, cross-domain pathways, clear answers, and reusable resource templates under one consistent architecture.
        </p>
      </SurfaceCard>

      {/* Design Principles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <SurfaceCard variant="solid" className="p-5 space-y-2">
          <Layers className="w-5 h-5 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
          <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
            Structured Clarity
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Five predictable primary destinations and six domain-focused Spaces keep tools, guides, and references easy to find without feed noise.
          </p>
        </SurfaceCard>

        <SurfaceCard variant="solid" className="p-5 space-y-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
          <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
            Local-First Privacy
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Tools execute locally in your browser and personal Library data remains in local device storage with zero account lock-in or third-party tracking.
          </p>
        </SurfaceCard>

        <SurfaceCard variant="solid" className="p-5 space-y-2">
          <Sparkles className="w-5 h-5 text-violet-600 dark:text-violet-300" aria-hidden="true" />
          <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
            Adaptive Craft
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Liquid Glass chrome is reserved for navigation and overlays, keeping reading surfaces legible and customizable across light, dark, and high-contrast modes.
          </p>
        </SurfaceCard>
      </div>

      {/* Six Spaces Overview */}
      <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#0A1124] dark:text-white">
          The Six UVORA Spaces
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PLATFORM_SECTIONS.map((space) => {
            const visual = SECTION_VISUALS[space.id];
            const Icon = visual.icon;
            const count = getEntriesBySection(space.id).length;
            return (
              <Link
                key={space.id}
                to={getSpacePath(space.id)}
                className="p-3.5 rounded-xl surface-subtle hover:border-[#3B82F6]/40 transition-colors flex items-start gap-3 group"
              >
                <span className={`mt-0.5 ${visual.accentText}`}>
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#0A1124] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300">
                      {space.title}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {count}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {space.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-900/8 dark:border-white/8 flex flex-wrap gap-4 text-xs font-semibold">
          <Link
            to="/spaces/explore/six-pillars-of-uvora-explained"
            className="inline-flex items-center gap-1 text-[#2563EB] dark:text-cyan-300 hover:underline"
          >
            <span>Read Platform Map</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <Link
            to="/legal/privacy"
            className="text-slate-600 dark:text-slate-300 hover:underline"
          >
            Privacy Overview
          </Link>
          <Link
            to="/legal/terms"
            className="text-slate-600 dark:text-slate-300 hover:underline"
          >
            Terms of Use
          </Link>
        </div>
      </SurfaceCard>
    </div>
  );
}
