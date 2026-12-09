import { AnimatePresence, motion } from 'motion/react';
import { type ReactNode, useEffect } from 'react';

type ModalPlacement = 'center' | 'drawer' | 'bottom';

interface GlassModalProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  placement?: ModalPlacement;
  maxWidthClass?: string;
  showMobileHandle?: boolean;
  children: ReactNode;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function GlassModal({
  isOpen,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  placement = 'center',
  maxWidthClass = 'sm:max-w-2xl',
  showMobileHandle = true,
  children,
}: GlassModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const containerAlignment =
    placement === 'drawer'
      ? 'items-end sm:items-stretch sm:justify-end'
      : placement === 'bottom'
        ? 'items-end justify-center'
        : 'items-end sm:items-start sm:justify-center sm:pt-16 sm:px-4';

  const panelShape =
    placement === 'drawer'
      ? `w-full ${maxWidthClass} rounded-t-[28px] sm:rounded-none sm:border-y-0 sm:border-r-0 max-h-[90vh] sm:max-h-screen`
      : placement === 'bottom'
        ? 'w-full rounded-t-[28px] border-b-0 max-h-[86vh]'
        : `w-full ${maxWidthClass} rounded-t-[28px] sm:rounded-[24px] max-h-[88vh] sm:max-h-[80vh]`;

  const motionInitial =
    placement === 'drawer'
      ? { opacity: 0, y: 20 }
      : { opacity: 0, y: 18, scale: 0.985 };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: EASE_OUT }}
          className={`fixed inset-0 z-50 flex ${containerAlignment} bg-slate-950/55 dark:bg-[#02040C]/76 backdrop-blur-[4px]`}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          onClick={onClose}
        >
          <motion.div
            initial={motionInitial}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={motionInitial}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className={`relative glass-deep ${panelShape} flex flex-col overflow-hidden`}
            onClick={(event) => event.stopPropagation()}
          >
            {/* Top aurora specular reflection hairline */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-85"
              style={{
                background:
                  'linear-gradient(90deg, transparent 6%, rgba(139, 92, 246, 0.65) 30%, rgba(59, 130, 246, 0.78) 54%, rgba(34, 211, 238, 0.65) 78%, transparent 94%)',
              }}
            />

            {showMobileHandle && (
              <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
                <div
                  className="w-10 h-1.5 rounded-full bg-slate-400/50 dark:bg-white/25"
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
