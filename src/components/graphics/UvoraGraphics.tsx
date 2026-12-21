import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { type KeyboardEvent, useRef, useState } from 'react';
import { MOTION_TOKENS } from '../../theme/tokens';

type ArchNodeId = 'input' | 'ram' | 'export' | 'server';

const ARCH_NODE_INFO: Record<
  ArchNodeId,
  { label: string; badge: string; detail: string; toneClass: string }
> = {
  input: {
    label: 'Input File',
    badge: 'Step 01 · Local read',
    detail:
      'Files are read straight from your device disk using standard browser FileReader and ArrayBuffer APIs. No file is ever queued for upload.',
    toneClass: 'text-[#0F766E] dark:text-[#5EEAD4]',
  },
  ram: {
    label: 'UVORA Local RAM',
    badge: 'Step 02 · Isolated tab memory',
    detail:
      'PDF rendering, CSV parsing, ZIP extraction, image conversion, and Web Crypto SHA-256 hashing all execute strictly inside your browser tab.',
    toneClass: 'text-[#0F766E] dark:text-[#5EEAD4]',
  },
  export: {
    label: 'Export',
    badge: 'Step 03 · Direct disk save',
    detail:
      'Processed outputs are packaged locally as Blob URLs and handed straight back to your browser downloads folder. Close the tab and memory clears.',
    toneClass: 'text-[#2563EB] dark:text-[#60A5FA]',
  },
  server: {
    label: 'External Server',
    badge: 'Blocked · 0 bytes sent',
    detail:
      'File Studio tools make zero network POST requests with your document contents. You can verify this in real time inside DevTools → Network.',
    toneClass: 'text-rose-600 dark:text-rose-400',
  },
};

/**
 * Interactive, scroll-drawn architectural SVG schematic illustrating UVORA's zero-upload local RAM model.
 */
export function LocalArchitectureDiagram({ className = '' }: { className?: string }) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [selectedNode, setSelectedNode] = useState<ArchNodeId>('ram');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeInfo = ARCH_NODE_INFO[selectedNode];

  const nodes: Array<{ id: ArchNodeId; label: string }> = [
    { id: 'input', label: 'Input' },
    { id: 'ram', label: 'Local RAM' },
    { id: 'export', label: 'Export' },
    { id: 'server', label: 'External' },
  ];

  const handleStageKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % nodes.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + nodes.length) % nodes.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = nodes.length - 1;
    if (nextIndex === -1) return;
    event.preventDefault();
    setSelectedNode(nodes[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <svg
        role="img"
        aria-labelledby="uvora-arch-title uvora-arch-desc"
        viewBox="0 0 680 230"
        fill="none"
        className="w-full h-auto select-none pointer-events-none"
      >
        <title id="uvora-arch-title">Local-first browser processing architecture</title>
        <desc id="uvora-arch-desc">
          Files travel directly from your device into isolated browser memory and export back to your disk with zero network uploads.
        </desc>

        {/* Outer browser sandbox frame */}
        <motion.rect
          x="18"
          y="18"
          width="474"
          height="194"
          rx="14"
          className="fill-[#F8FAFC] dark:fill-[#0A0F18] stroke-[#0F766E]/35 dark:stroke-[#2DD4BF]/35"
          strokeWidth="1.25"
          strokeDasharray="5 4"
          initial={prefersReducedMotion ? false : { opacity: 0, pathLength: 0.2 }}
          whileInView={{ opacity: 1, pathLength: 1 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.85, ease: MOTION_TOKENS.easeOut }}
        />
        <text
          x="36"
          y="40"
          className="fill-[#0F766E] dark:fill-[#5EEAD4]"
          fontSize="10"
          fontFamily="JetBrains Mono, monospace"
          fontWeight="600"
          letterSpacing="0.08em"
        >
          YOUR DEVICE · BROWSER SANDBOX
        </text>

        {/* Node 1: File on disk */}
        <g>
          <rect
            x="42"
            y="76"
            width="116"
            height="88"
            rx="10"
            className={`transition-colors duration-200 ${
              selectedNode === 'input'
                ? 'fill-[#0F766E]/[0.08] dark:fill-[#2DD4BF]/[0.11] stroke-[#0F766E] dark:stroke-[#2DD4BF]'
                : 'fill-white dark:fill-[#111827] stroke-[#0F172A]/14 dark:stroke-white/14 group-hover:stroke-[#0F766E]/55 dark:group-hover:stroke-[#2DD4BF]/55'
            }`}
            strokeWidth={selectedNode === 'input' ? 1.75 : 1}
          />
          <rect x="84" y="96" width="32" height="38" rx="4" className="stroke-[#0F172A]/70 dark:stroke-white/75" strokeWidth="1.4" />
          <path d="M92 108h16M92 115h16M92 122h10" className="stroke-[#0F766E] dark:stroke-[#5EEAD4]" strokeWidth="1.4" strokeLinecap="round" />
          <text x="100" y="152" textAnchor="middle" className="fill-[#0B1120] dark:fill-[#F1F5F9]" fontSize="11" fontWeight="600">
            Input File
          </text>
        </g>

        {/* Connector 1 -> 2 */}
        <motion.path
          d="M158 120H202"
          className="stroke-[#0F766E]/55 dark:stroke-[#2DD4BF]/55"
          strokeWidth="1.5"
          initial={prefersReducedMotion ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.5, delay: 0.25, ease: MOTION_TOKENS.easeOut }}
        />
        {!prefersReducedMotion && (
          <motion.circle
            r="3.2"
            cy="120"
            className="fill-[#0F766E] dark:fill-[#5EEAD4]"
            initial={{ cx: 160, opacity: 0 }}
            animate={{ cx: 200, opacity: [0, 1, 1, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {/* Node 2: Browser RAM Engine */}
        <g>
          <rect
            x="202"
            y="68"
            width="136"
            height="104"
            rx="12"
            className={`transition-colors duration-200 ${
              selectedNode === 'ram'
                ? 'fill-[#0F766E]/[0.11] dark:fill-[#2DD4BF]/[0.13] stroke-[#0F766E] dark:stroke-[#2DD4BF]'
                : 'fill-[#0F766E]/[0.05] dark:fill-[#2DD4BF]/[0.06] stroke-[#0F766E]/40 dark:stroke-[#2DD4BF]/40 group-hover:stroke-[#0F766E] dark:group-hover:stroke-[#2DD4BF]'
            }`}
            strokeWidth={selectedNode === 'ram' ? 1.85 : 1.25}
          />
          <motion.circle
            cx="270"
            cy="106"
            r="17"
            className="stroke-[#0F766E] dark:stroke-[#5EEAD4]"
            strokeWidth="1.4"
            initial={prefersReducedMotion ? false : { pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.65, delay: 0.3, ease: MOTION_TOKENS.easeOut }}
          />
          <motion.path
            d="M262 106l5 5 11-11"
            className="stroke-[#0F766E] dark:stroke-[#5EEAD4]"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={prefersReducedMotion ? false : { pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.4, delay: 0.55, ease: MOTION_TOKENS.easeOut }}
          />
          <text x="270" y="142" textAnchor="middle" className="fill-[#0B1120] dark:fill-[#F1F5F9]" fontSize="11" fontWeight="700">
            UVORA Local RAM
          </text>
          <text x="270" y="157" textAnchor="middle" className="fill-[#475569] dark:fill-[#94A3B8]" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            PDF · CSV · IMG · ZIP
          </text>
        </g>

        {/* Connector 2 -> 3 */}
        <motion.path
          d="M338 120H372"
          className="stroke-[#0F766E]/55 dark:stroke-[#2DD4BF]/55"
          strokeWidth="1.5"
          initial={prefersReducedMotion ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.5, delay: 0.45, ease: MOTION_TOKENS.easeOut }}
        />
        {!prefersReducedMotion && (
          <motion.circle
            r="3.2"
            cy="120"
            className="fill-[#0F766E] dark:fill-[#5EEAD4]"
            initial={{ cx: 340, opacity: 0 }}
            animate={{ cx: 370, opacity: [0, 1, 1, 0] }}
            transition={{ duration: 1.8, delay: 0.9, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {/* Node 3: Local Download */}
        <g>
          <rect
            x="372"
            y="76"
            width="102"
            height="88"
            rx="10"
            className={`transition-colors duration-200 ${
              selectedNode === 'export'
                ? 'fill-[#2563EB]/[0.08] dark:fill-[#60A5FA]/[0.12] stroke-[#2563EB] dark:stroke-[#60A5FA]'
                : 'fill-white dark:fill-[#111827] stroke-[#0F172A]/14 dark:stroke-white/14 group-hover:stroke-[#2563EB]/55 dark:group-hover:stroke-[#60A5FA]/55'
            }`}
            strokeWidth={selectedNode === 'export' ? 1.75 : 1}
          />
          <path d="M423 98v24m0 0l-7-7m7 7l7-7M408 130h30" className="stroke-[#2563EB] dark:stroke-[#60A5FA]" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <text x="423" y="152" textAnchor="middle" className="fill-[#0B1120] dark:fill-[#F1F5F9]" fontSize="11" fontWeight="600">
            Export
          </text>
        </g>

        {/* Blocked network barrier */}
        <motion.line
          x1="518"
          y1="36"
          x2="518"
          y2="194"
          className="stroke-rose-500/40 dark:stroke-rose-400/40"
          strokeWidth="1.25"
          strokeDasharray="3 4"
          initial={prefersReducedMotion ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.7, delay: 0.4, ease: MOTION_TOKENS.easeOut }}
        />
        <circle cx="518" cy="115" r="11" className="fill-white dark:fill-[#0A0F18] stroke-rose-500/65 dark:stroke-rose-400/65" strokeWidth="1.2" />
        <path d="M513.5 110.5l9 9M522.5 110.5l-9 9" className="stroke-rose-600 dark:stroke-rose-400" strokeWidth="1.5" strokeLinecap="round" />

        {/* External Cloud (unreachable) */}
        <g>
          <rect
            x="544"
            y="76"
            width="116"
            height="88"
            rx="10"
            className={`transition-colors duration-200 ${
              selectedNode === 'server'
                ? 'fill-rose-500/[0.06] dark:fill-rose-400/[0.08] stroke-rose-500/65 dark:stroke-rose-400/65'
                : 'fill-[#0F172A]/[0.02] dark:fill-white/[0.02] stroke-[#0F172A]/10 dark:stroke-white/10 group-hover:stroke-rose-500/40'
            }`}
            strokeWidth={selectedNode === 'server' ? 1.65 : 1}
          />
          <path d="M584 121a9 9 0 010-18 11 11 0 0121-2 7 7 0 012 14h-23z" className="stroke-[#64748B]/70" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <text x="602" y="142" textAnchor="middle" className="fill-[#64748B] dark:fill-[#94A3B8]" fontSize="10.5" fontWeight="600">
            External Server
          </text>
          <text x="602" y="155" textAnchor="middle" className="fill-[#94A3B8] dark:fill-[#64748B]" fontSize="9" fontFamily="JetBrains Mono, monospace">
            0 bytes sent
          </text>
        </g>
      </svg>

      {/* Interactive Stage Selector + Live Detail Caption */}
      <div className="rounded-[12px] surface-inset p-3.5 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar" role="tablist" aria-label="Inspect architecture stage">
            {nodes.map((node, index) => {
              const active = selectedNode === node.id;
              return (
                <button
                  key={node.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setSelectedNode(node.id)}
                  onKeyDown={(event) => handleStageKeyDown(event, index)}
                  className={`relative px-2.5 py-1 rounded-[7px] font-mono text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'text-[#0B1120] dark:text-white'
                      : 'text-[#5B6577] dark:text-[#8E9AAF] hover:text-[#0B1120] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="arch-stage-pill"
                      transition={prefersReducedMotion ? { duration: 0 } : MOTION_TOKENS.springSnappy}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[7px] bg-white dark:bg-[#151D2E] border border-[#0F172A]/10 dark:border-white/12 shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{node.label}</span>
                </button>
              );
            })}
          </div>
          <span className={`text-[11px] font-mono font-medium ${activeInfo.toneClass}`}>
            {activeInfo.badge}
          </span>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={selectedNode}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: MOTION_TOKENS.easeOut }}
            className="text-xs text-[#4B5565] dark:text-[#98A3B5] leading-relaxed"
          >
            {activeInfo.detail}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}

/**
 * Minimal architectural monochrome SVG empty-state illustrations.
 */
export function EmptyIllustration({
  variant = 'search',
  className = 'w-16 h-16',
}: {
  variant?: 'search' | 'files' | 'bookmark' | 'missing';
  className?: string;
}) {
  if (variant === 'files') {
    return (
      <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" className={className}>
        <rect x="14" y="10" width="28" height="38" rx="4" className="stroke-current opacity-30" strokeWidth="1.5" />
        <rect x="22" y="16" width="28" height="38" rx="4" className="fill-white dark:fill-[#0D1119] stroke-current opacity-75" strokeWidth="1.5" />
        <path d="M29 29h14M29 36h10M29 43h12" className="stroke-current opacity-45" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (variant === 'bookmark') {
    return (
      <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" className={className}>
        <rect x="12" y="12" width="40" height="40" rx="10" className="stroke-current opacity-20" strokeWidth="1.5" strokeDasharray="3 3" />
        <path d="M23 19h18v27l-9-6-9 6V19z" className="stroke-current opacity-75" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    );
  }
  if (variant === 'missing') {
    return (
      <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" className={className}>
        <rect x="10" y="12" width="44" height="40" rx="6" className="stroke-current opacity-30" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d="M22 24h20M22 32h12" className="stroke-current opacity-35" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="41" cy="39" r="7" className="fill-white dark:fill-[#0D1119] stroke-current opacity-80" strokeWidth="1.5" />
        <path d="M46 44l4 4" className="stroke-current opacity-80" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" className={className}>
      <circle cx="29" cy="29" r="15" className="stroke-current opacity-65" strokeWidth="1.5" />
      <path d="M40 40l11 11" className="stroke-current opacity-65" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M23 29h12" className="stroke-current opacity-35" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Interactive 4-step studio pipeline bar schematic with spring active rail.
 */
export function StudioPipelineDiagram({ className = '' }: { className?: string }) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeIdx, setActiveIdx] = useState(0);

  const steps = [
    {
      num: '01',
      title: 'Drop or pick',
      note: 'Local file from device',
      detail: 'Drag any PDF, CSV, spreadsheet, image, ZIP, JSON, or XML file directly into the tool from your device — processed locally with zero uploads.',
    },
    {
      num: '02',
      title: 'Inspect',
      note: 'Headers, pages, rows',
      detail: 'Preview rendered PDF pages, sortable data tables, syntax-checked markup, EXIF metadata, or archive trees without installing software.',
    },
    {
      num: '03',
      title: 'Transform',
      note: 'Convert, merge, verify',
      detail: 'Reorder pages, convert image formats, format JSON/XML, compare diffs, or calculate SHA-256 digests instantaneously in tab RAM.',
    },
    {
      num: '04',
      title: 'Export',
      note: 'Direct to disk',
      detail: 'Save the finished output straight back to your device. No watermark, no account wall, and zero lingering server copies.',
    },
  ];

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#0F172A]/[0.08] dark:border-white/[0.08] divide-y lg:divide-y-0 lg:divide-x divide-[#0F172A]/[0.08] dark:divide-white/[0.08]">
        {steps.map((step, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={step.num}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`relative text-left px-4 py-4 flex items-baseline gap-3 cursor-pointer transition-colors ${
                isActive
                  ? 'bg-[#0F766E]/[0.05] dark:bg-[#2DD4BF]/[0.06]'
                  : 'hover:bg-[#0F172A]/[0.02] dark:hover:bg-white/[0.025]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="studio-pipeline-active-bar"
                  transition={prefersReducedMotion ? { duration: 0 } : MOTION_TOKENS.springSnappy}
                  aria-hidden="true"
                  className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#0F766E] dark:bg-[#2DD4BF]"
                />
              )}
              <span className="font-mono text-[11px] font-medium text-[#0F766E] dark:text-[#5EEAD4] tabular-nums">
                {step.num}
              </span>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#0B1120] dark:text-[#F4F6FA]">
                  {step.title}
                </p>
                <p className="text-xs text-[#5B6577] dark:text-[#8E9AAF]">{step.note}</p>
              </div>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={steps[activeIdx].num}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: MOTION_TOKENS.easeOut }}
          className="px-1 text-xs text-[#4B5565] dark:text-[#98A3B5] leading-relaxed"
        >
          <span className="font-mono text-[#0F766E] dark:text-[#5EEAD4] mr-2">
            Step {steps[activeIdx].num}
          </span>
          {steps[activeIdx].detail}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
