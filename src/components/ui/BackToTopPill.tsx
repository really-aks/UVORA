import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUp } from 'lucide-react';
import { useEffect, useState } from 'react';

export function BackToTopPill() {
  const [visible, setVisible] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => {
      setVisible(window.scrollY > 520);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          data-print-hide="true"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.94 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="fixed right-4 bottom-[calc(5.8rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 lg:right-6 z-40"
        >
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 min-h-[40px] text-[12px] font-medium glass-lit border border-black/[0.08] dark:border-white/[0.12] text-[#0F141E] dark:text-[#F4F6F9] hover:border-blue-500/40 dark:hover:border-blue-400/40 shadow-lg cursor-pointer transition-colors"
          >
            <ArrowUp className="w-3.5 h-3.5 text-blue-600 dark:text-blue-300" aria-hidden="true" />
            <span className="hidden sm:inline">Top</span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
