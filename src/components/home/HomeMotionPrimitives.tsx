import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { MOTION_TOKENS } from '../../theme/tokens';

export interface HomeChapter {
  id: string;
  label: string;
  num: string;
}

/**
 * Razor-thin scroll progress hairline anchored directly below the sticky top header.
 * Pure transform (scaleX) for 60fps compositor performance.
 */
export function HomeScrollProgressLine() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReducedMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX: smoothProgress }}
      className="fixed left-0 right-0 top-[52px] lg:top-[60px] z-40 h-[2px] origin-left bg-gradient-to-r from-[#0F766E] via-[#6D28D9] to-[#2563EB] dark:from-[#2DD4BF] dark:via-[#A78BFA] dark:to-[#60A5FA] pointer-events-none"
    />
  );
}

/**
 * Scroll-synced chapter navigation rail for wide desktop viewports (>= 1460px)
 * so it sits exclusively in the outer margin and never overlaps content.
 */
export function HomeChapterRail({ chapters }: { chapters: HomeChapter[] }) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeId, setActiveId] = useState<string>(chapters[0]?.id ?? '');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 260);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const elements = chapters
      .map((c) => document.getElementById(c.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const intersecting = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (intersecting[0]?.target.id) {
          setActiveId(intersecting[0].target.id);
        }
      },
      {
        rootMargin: '-28% 0px -52% 0px',
        threshold: [0, 0.25, 0.6],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [chapters]);

  const scrollToChapter = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <motion.nav
      aria-label="Homepage chapters"
      initial={false}
      animate={{
        opacity: visible ? 1 : 0,
        x: visible ? 0 : 12,
      }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: MOTION_TOKENS.easeOut }}
      className={`hidden min-[1460px]:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col gap-1 py-2 px-1.5 rounded-[14px] surface-flat ${
        visible ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {chapters.map((chapter) => {
        const isActive = activeId === chapter.id;
        return (
          <button
            key={chapter.id}
            type="button"
            onClick={() => scrollToChapter(chapter.id)}
            aria-label={`Jump to ${chapter.label}`}
            aria-current={isActive ? 'location' : undefined}
            className={`group relative px-2 py-1.5 rounded-[8px] flex items-center justify-end gap-2 text-[11px] font-mono transition-colors cursor-pointer whitespace-nowrap ${
              isActive
                ? 'text-[#0B1120] dark:text-white'
                : 'text-[#64748B] dark:text-[#7D8AA0] hover:text-[#0B1120] dark:hover:text-white'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="home-chapter-rail-indicator"
                transition={
                  prefersReducedMotion ? { duration: 0 } : MOTION_TOKENS.springSnappy
                }
                aria-hidden="true"
                className="absolute inset-0 rounded-[8px] bg-[#0F172A]/[0.06] dark:bg-white/[0.08]"
              />
            )}
            <span className="relative z-10 text-[10px] tabular-nums opacity-70">
              {chapter.num}
            </span>
            <span className="relative z-10 font-sans text-[11px] font-medium max-w-0 overflow-hidden opacity-0 group-hover:max-w-[90px] group-hover:opacity-100 transition-[max-width,opacity] duration-200">
              {chapter.label}
            </span>
            <span
              aria-hidden="true"
              className={`relative z-10 w-[3px] h-3 rounded-full transition-colors ${
                isActive
                  ? 'bg-[#0F766E] dark:bg-[#2DD4BF]'
                  : 'bg-[#0F172A]/15 dark:bg-white/15 group-hover:bg-[#0F172A]/40 dark:group-hover:bg-white/40'
              }`}
            />
          </button>
        );
      })}
    </motion.nav>
  );
}

/**
 * Restrained scroll-triggered reveal wrapper. Uses once: true so content
 * never flashes or disappears when scrolling back up.
 */
export function RevealBlock({
  children,
  className = '',
  delay = 0,
  yOffset = 22,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.56,
        delay,
        ease: MOTION_TOKENS.easeOut,
      }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Continuous scroll-driven depth stage for major focal sections (e.g., architecture panel).
 * Animates only scale and translateY on the GPU compositor.
 */
export function ScrollDepthStage({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 32,
    mass: 0.4,
  });
  const scale = useTransform(smooth, [0, 0.32, 0.75, 1], [0.965, 1, 1, 0.985]);
  const y = useTransform(smooth, [0, 0.35, 1], [26, 0, -16]);

  return (
    <motion.div
      ref={ref}
      className={className}
      style={prefersReducedMotion ? undefined : { scale, y }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Continuous scroll-linked vertical parallax window for editorial photography.
 * Image shifts subtly opposite to scroll while clipped cleanly inside its frame.
 */
export function ParallaxMediaFrame({
  children,
  className = '',
  shiftPercent = 6,
}: {
  children: ReactNode;
  className?: string;
  shiftPercent?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [`-${shiftPercent}%`, `${shiftPercent}%`]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.14, 1.09, 1.14]);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.div
        style={prefersReducedMotion ? undefined : { y, scale }}
        className="w-full h-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Counts an integer metric up smoothly once when scrolled into view.
 */
export function AnimatedStatNumber({
  value,
  className = '',
}: {
  value: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [display, setDisplay] = useState(prefersReducedMotion || value === 0 ? value : 0);

  useEffect(() => {
    if (prefersReducedMotion || value === 0) {
      setDisplay(value);
      return;
    }
    if (!inView) return;
    const controls = animate(0, value, {
      duration: 0.85,
      ease: MOTION_TOKENS.easeOut,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, value, prefersReducedMotion]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {display}
    </span>
  );
}

/**
 * Interactive pointer-tracked spotlight surface using CSS custom properties
 * (zero React re-renders during mouse movement).
 */
export function InteractiveSpotlightSurface({
  children,
  className = '',
  accentRgba = 'rgba(15, 118, 110, 0.10)',
}: {
  children: ReactNode;
  className?: string;
  accentRgba?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !ref.current || e.pointerType !== 'mouse') return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    ref.current.style.setProperty('--mx', `${x}px`);
    ref.current.style.setProperty('--my', `${y}px`);
    ref.current.style.setProperty('--mo', '1');
  };

  const handlePointerLeave = () => {
    if (!ref.current) return;
    ref.current.style.setProperty('--mo', '0');
  };

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: 'var(--mo, 0)',
          background: `radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), ${accentRgba}, transparent 72%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/**
 * Scroll-linked vertical spine that fills smoothly as the reader scrolls down a list.
 */
export function ScrollProgressSpine({
  containerRef,
  colorClass = 'bg-[#15803D] dark:bg-[#4ADE80]',
}: {
  containerRef: React.RefObject<HTMLElement | null>;
  colorClass?: string;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 72%', 'end 45%'],
  });
  const scaleY = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
  });

  return (
    <div
      aria-hidden="true"
      className="hidden sm:block absolute left-0 top-0 bottom-0 w-[2px] bg-[#0F172A]/[0.08] dark:bg-white/[0.08] rounded-full overflow-hidden pointer-events-none"
    >
      <motion.div
        style={{ scaleY: prefersReducedMotion ? 1 : scaleY }}
        className={`w-full h-full origin-top rounded-full ${colorClass}`}
      />
    </div>
  );
}
