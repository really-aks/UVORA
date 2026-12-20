import { AnimatePresence, motion } from 'motion/react';
import { type ReactNode, type RefObject, useRef } from 'react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

type ModalPlacement = 'center' | 'drawer' | 'bottom';

interface GlassModalProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  placement?: ModalPlacement;
  maxWidthClass?: string;
  showMobileHandle?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1.15, 0.36, 1];

export function GlassModal({
  isOpen,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  placement = 'center',
  maxWidthClass = 'sm:max-w-2xl',
  showMobileHandle = true,
  initialFocusRef,
  children,
}: GlassModalProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap({
    isOpen,
    containerRef: panelRef,
    onEscape: onClose,
    initialFocusRef,
  });

  const containerAlignment =
    placement === 'drawer'
      ? 'items-end sm:items-stretch sm:justify-end sm:p-4'
      : placement === 'bottom'
        ? 'items-end justify-center'
        : 'items-end sm:items-start sm:justify-center sm:pt-14 sm:px-4';

  const panelShape =
    placement === 'drawer'
      ? `w-full ${maxWidthClass} rounded-t-[30px] sm:rounded-[26px] max-h-[92dvh] sm:max-h-[calc(100dvh-2rem)]`
      : placement === 'bottom'
        ? 'w-full rounded-t-[30px] border-b-0 max-h-[88dvh]'
        : `w-full ${maxWidthClass} rounded-t-[30px] sm:rounded-[26px] max-h-[90dvh] sm:max-h-[82dvh]`;

  const motionInitial =
    placement === 'drawer'
      ? { opacity: 0, x: 18, y: 12 }
      : { opacity: 0, y: 20, scale: 0.985 };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: EASE_OUT }}
          className={`fixed inset-0 z-50 pt-[env(safe-area-inset-top,0px)] flex ${containerAlignment} bg-slate-900/38 dark:bg-[#020510]/68 backdrop-blur-[10px]`}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          onClick={onClose}
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={motionInitial}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={motionInitial}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className={`relative glass-deep ${panelShape} flex flex-col overflow-hidden focus:outline-none`}
            onClick={(event) => event.stopPropagation()}
          >
            {/* Top liquid specular reflection hairline */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] opacity-95"
              style={{
                background:
                  'linear-gradient(90deg, transparent 4%, rgba(255, 255, 255, 0.92) 22%, rgba(168, 85, 247, 0.72) 40%, rgba(56, 189, 248, 0.88) 58%, rgba(45, 212, 191, 0.75) 76%, rgba(255, 255, 255, 0.85) 90%, transparent 98%)',
              }}
            />

            {showMobileHandle && (
              <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
                <div
                  className="w-11 h-1.5 rounded-full bg-slate-400/55 dark:bg-white/25"
                  aria-hidden="true"
                />
              </div>
            )}

            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
