import { Keyboard, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { GlassModal } from './GlassModal';

const SHORTCUT_GROUPS = [
  {
    title: 'Global Navigation',
    items: [
      { keys: ['⌘', 'K'], altKeys: ['Ctrl', 'K'], label: 'Open universal search' },
      { keys: ['/'], altKeys: null, label: 'Quick-focus search (when not typing)' },
      { keys: ['?'], altKeys: null, label: 'Show keyboard shortcuts' },
      { keys: ['Esc'], altKeys: null, label: 'Close open modal, drawer, or menu' },
    ],
  },
  {
    title: 'Search & Dialogs',
    items: [
      { keys: ['↑', '↓'], altKeys: null, label: 'Move through search results' },
      { keys: ['Enter'], altKeys: null, label: 'Open highlighted destination' },
      { keys: ['Tab'], altKeys: null, label: 'Cycle focus inside dialogs & toolbars' },
    ],
  },
  {
    title: 'Print & Reading',
    items: [
      { keys: ['⌘', 'P'], altKeys: ['Ctrl', 'P'], label: 'Print clean guide, explainer, or fact sheet' },
    ],
  },
] as const;

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

/**
 * Keyboard shortcuts cheat sheet opened with `?` outside form fields.
 */
export function KeyboardShortcutsModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key !== '?') return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      setOpen((prev) => !prev);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <GlassModal
      isOpen={open}
      onClose={() => setOpen(false)}
      ariaLabel="Keyboard shortcuts"
      maxWidthClass="sm:max-w-lg"
    >
      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-[11px] border border-blue-500/25 bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-300 shrink-0">
              <Keyboard className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <p className="uv-spec-label text-blue-600 dark:text-blue-300">Quick Reference</p>
              <h2 className="font-display text-lg font-bold text-[#0B1120] dark:text-white leading-tight">
                Keyboard Shortcuts
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close keyboard shortcuts"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#525D70] dark:text-[#94A3B8] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2">
              <h3 className="uv-spec-label text-[#525D70] dark:text-[#94A3B8]">
                {group.title}
              </h3>
              <ul className="rounded-[12px] surface-inset divide-y divide-[#0B1120]/8 dark:divide-white/8 overflow-hidden">
                {group.items.map((item) => (
                  <li
                    key={item.label}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="text-[#1E293B] dark:text-[#E2E8F0]">{item.label}</span>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      {item.keys.map((k) => (
                        <kbd key={k} className="uv-kbd">
                          {k}
                        </kbd>
                      ))}
                      {item.altKeys && (
                        <>
                          <span className="text-[11px] text-[#64748B] px-0.5">/</span>
                          {item.altKeys.map((k) => (
                            <kbd key={k} className="uv-kbd">
                              {k}
                            </kbd>
                          ))}
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          Press <kbd className="uv-kbd">?</kbd> anytime outside text fields to toggle this guide.
        </p>
      </div>
    </GlassModal>
  );
}
