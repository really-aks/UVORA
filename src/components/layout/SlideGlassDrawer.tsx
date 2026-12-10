import {
  HelpCircle,
  MessageSquarePlus,
  MoreHorizontal,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { getActiveDrawerItem } from '../../app/routing/navState';
import {
  PLATFORM_SECTIONS,
  getEntriesBySection,
  getSpacePath,
} from '../../data/platformData';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import type { ThemeMode } from '../../theme/tokens';
import { Button } from '../ui/Button';
import { GlassMenu, type GlassMenuItem } from '../ui/GlassMenu';
import { ThemeToggle } from '../ui/ThemeToggle';
import { SECTION_VISUALS, UvoraEmblem } from '../ui/UvoraBrand';

interface SlideGlassDrawerProps {
  isOpen: boolean;
  theme: ThemeMode;
  onClose: () => void;
  onOpenSearch: () => void;
  onToggleTheme: () => void;
  onSelectTheme: (mode: ThemeMode) => void;
}

const DRAWER_SPRING = {
  type: 'spring',
  stiffness: 380,
  damping: 36,
} as const;

/**
 * Floating Left Slide-In Liquid Glass Navigation Drawer
 * Complements the 5-tab mobile bottom bar without duplicating primary tabs:
 * prioritizes direct access to all 6 Spaces, followed by Settings, Help,
 * Feedback, More, Theme controls, and global Search.
 */
export function SlideGlassDrawer({
  isOpen,
  theme,
  onClose,
  onOpenSearch,
  onToggleTheme,
  onSelectTheme,
}: SlideGlassDrawerProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const drawerRef = useRef<HTMLElement | null>(null);

  useFocusTrap({
    isOpen,
    containerRef: drawerRef,
    onEscape: onClose,
  });

  const activeDrawerItem = getActiveDrawerItem(pathname);

  const handleGo = (to: string) => {
    navigate(to);
    onClose();
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x < -70 || info.velocity.x < -320) {
      onClose();
    }
  };

  const spaceItems: GlassMenuItem[] = PLATFORM_SECTIONS.map((section) => {
    const visual = SECTION_VISUALS[section.id];
    const targetPath = getSpacePath(section.id);
    return {
      id: section.id,
      label: section.title,
      description: section.tagline,
      count: getEntriesBySection(section.id).length,
      icon: visual.icon,
      iconBg: visual.iconBg,
      active: activeDrawerItem === section.id,
      onSelect: () => handleGo(targetPath),
    };
  });

  const supportItems: GlassMenuItem[] = [
    {
      id: 'settings',
      label: 'Settings',
      description: 'Appearance, accessibility, and privacy preferences',
      icon: Settings,
      active: activeDrawerItem === 'settings',
      onSelect: () => handleGo('/settings'),
    },
    {
      id: 'help',
      label: 'Help Centre',
      description: 'Guides, shortcuts, and platform FAQs',
      icon: HelpCircle,
      active: activeDrawerItem === 'help',
      onSelect: () => handleGo('/help'),
    },
    {
      id: 'feedback',
      label: 'Feedback',
      description: 'Share suggestions or report an issue',
      icon: MessageSquarePlus,
      active: activeDrawerItem === 'feedback',
      onSelect: () => handleGo('/feedback'),
    },
    {
      id: 'more',
      label: 'More & Legal',
      description: "What's New, About UVORA, Privacy, and Terms",
      icon: MoreHorizontal,
      active: activeDrawerItem === 'more',
      onSelect: () => handleGo('/more'),
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="UVORA Spaces and Support Menu"
          className="fixed inset-0 z-50 flex items-stretch justify-start p-3 sm:p-4 bg-slate-950/45 dark:bg-[#02040B]/70 backdrop-blur-[5px]"
        >
          <motion.aside
            ref={drawerRef}
            tabIndex={-1}
            initial={{ x: '-105%', opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '-105%', opacity: 0.7 }}
            transition={DRAWER_SPRING}
            drag="x"
            dragConstraints={{ left: -340, right: 0 }}
            dragElastic={{ left: 0.15, right: 0.04 }}
            onDragEnd={handleDragEnd}
            onClick={(event) => event.stopPropagation()}
            className="relative w-[88vw] max-w-[332px] rounded-[28px] glass-deep flex flex-col overflow-hidden focus:outline-none"
          >
            {/* Top aurora specular edge */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-px opacity-85"
              style={{
                background:
                  'linear-gradient(90deg, transparent 5%, rgba(168, 85, 247, 0.7) 30%, rgba(59, 130, 246, 0.85) 55%, rgba(34, 211, 238, 0.7) 80%, transparent 95%)',
              }}
            />

            {/* Header */}
            <div className="px-5 pt-5 pb-4 flex items-center justify-between border-b border-slate-900/8 dark:border-white/10">
              <button
                type="button"
                onClick={() => handleGo('/')}
                className="flex items-center gap-3 text-left rounded-xl py-0.5 pr-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
              >
                <UvoraEmblem size={28} />
                <div>
                  <p className="font-display text-base font-bold text-[#0A1124] dark:text-white leading-tight">
                    UVORA
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Quick jump · Slide left to close
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-900/6 dark:hover:bg-white/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Navigation List — Spaces first, then Settings & Support */}
            <div className="flex-1 overflow-y-auto no-scrollbar px-3 py-3 space-y-5">
              <div>
                <div className="px-3 pb-1.5 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Spaces
                  </p>
                  <button
                    type="button"
                    onClick={() => handleGo('/spaces')}
                    className="min-h-[32px] px-1.5 text-[11px] font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded"
                  >
                    View all
                  </button>
                </div>
                <GlassMenu items={spaceItems} ariaLabel="UVORA Spaces" />
              </div>

              <div>
                <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Settings &amp; Support
                </p>
                <GlassMenu
                  items={supportItems}
                  ariaLabel="Settings and support links"
                />
              </div>
            </div>

            {/* Bottom Controls */}
            <div className="p-4 border-t border-slate-900/8 dark:border-white/10 space-y-3 pb-safe">
              <ThemeToggle
                theme={theme}
                onToggle={onToggleTheme}
                onSelect={onSelectTheme}
                variant="segmented"
                className="w-full"
              />

              <Button
                variant="primary"
                className="w-full min-h-[46px] rounded-full"
                onClick={() => {
                  onClose();
                  onOpenSearch();
                }}
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>Search UVORA</span>
              </Button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
