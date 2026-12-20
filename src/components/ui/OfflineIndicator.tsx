import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

/**
 * Quiet Midnight Aurora / Daylight Crystal offline status pill.
 * Zero pulsing dots — crisp semantic amber tint communicating local-first continuity.
 */
export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          role="status"
          aria-live="polite"
          data-print-hide="true"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed left-4 bottom-[calc(5.8rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 z-40 inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[12px] font-medium glass-lit border border-amber-500/35 text-amber-800 dark:text-amber-200 bg-amber-50/85 dark:bg-[#17120A]/85 shadow-lg pointer-events-auto"
        >
          <WifiOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0" />
          <span>Offline mode — local File Studio tools remain ready</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
