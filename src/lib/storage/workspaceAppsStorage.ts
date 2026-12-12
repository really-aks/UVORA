/**
 * Versioned localStorage persistence for UVORA productivity apps:
 * - Quick Notes & Scratchpad (`uvora_notes_v1`)
 * - Focus Timer Tasks & Sessions (`uvora_focus_v1`)
 * - Education Flashcards (`uvora_flashcards_v1`)
 * - Portable Local Backup Export / Restore across all UVORA keys
 */

import { LIBRARY_STORAGE_KEY } from './libraryStorage';
import { SETTINGS_STORAGE_KEY } from './settingsStorage';

export const NOTES_STORAGE_KEY = 'uvora_notes_v1';
export const FOCUS_STORAGE_KEY = 'uvora_focus_v1';
export const FLASHCARDS_STORAGE_KEY = 'uvora_flashcards_v1';
export const BACKUP_SCHEMA_VERSION = 1;

export interface WorkspaceNote {
  id: string;
  title: string;
  content: string;
  tag: string;
  pinned: boolean;
  updatedAt: number;
}

export interface FocusTask {
  id: string;
  title: string;
  completed: boolean;
  priority: 'normal' | 'high';
  createdAt: number;
}

export interface FocusWorkspaceState {
  tasks: FocusTask[];
  completedSessions: number;
  totalFocusMinutes: number;
}

export interface StudyFlashcard {
  id: string;
  deck: string;
  front: string;
  back: string;
  mastered: boolean;
  isBuiltIn?: boolean;
}

export const BUILT_IN_FLASHCARDS: StudyFlashcard[] = [
  {
    id: 'fc-builtin-1',
    deck: 'Web & Formats',
    front: 'What is the difference between SI (kB/MB) and IEC (KiB/MiB) storage units?',
    back: 'SI units use base-10 powers of 1,000 (1 MB = 1,000,000 bytes), while IEC binary units use base-2 powers of 1,024 (1 MiB = 1,048,576 bytes).',
    mastered: false,
    isBuiltIn: true,
  },
  {
    id: 'fc-builtin-2',
    deck: 'Web & Formats',
    front: 'Why is RFC 8259 JSON stricter than JavaScript object literals?',
    back: 'JSON requires double-quoted property names and strings, forbids trailing commas, comments, undefined, and functions so any language can parse it deterministically.',
    mastered: false,
    isBuiltIn: true,
  },
  {
    id: 'fc-builtin-3',
    deck: 'Web & Formats',
    front: 'Why is SHA-256 not reversible like Base64?',
    back: 'Base64 is an encoding for transport (100% reversible). SHA-256 is a one-way cryptographic hash that produces a fixed 256-bit fingerprint for integrity verification.',
    mastered: false,
    isBuiltIn: true,
  },
  {
    id: 'fc-builtin-4',
    deck: 'Accessibility & Design',
    front: 'What are the WCAG 2.1 AA minimum contrast ratios for text?',
    back: '4.5:1 for normal body text and 3.0:1 for large text (18pt / 24px regular, or 14pt / 18.66px bold) and essential UI graphics.',
    mastered: false,
    isBuiltIn: true,
  },
  {
    id: 'fc-builtin-5',
    deck: 'Accessibility & Design',
    front: 'Why should mobile touch targets be at least 44×44 CSS pixels?',
    back: '44px meets Apple HIG / WCAG 2.2 AAA target guidelines, preventing accidental mis-taps during one-handed thumb navigation.',
    mastered: false,
    isBuiltIn: true,
  },
  {
    id: 'fc-builtin-6',
    deck: 'Study & Focus',
    front: 'Why does active recall beat passive re-reading?',
    back: 'Retrieving an answer from memory strengthens neural retrieval pathways and immediately exposes gaps, whereas re-reading creates an illusion of familiarity.',
    mastered: false,
    isBuiltIn: true,
  },
];

/* ---------- Quick Notes Storage ---------- */

export function createStarterNotes(): WorkspaceNote[] {
  return [
    {
      id: 'note-welcome',
      title: 'Quick Scratchpad',
      content:
        '# Daily Scratchpad\n\nCapture meeting notes, drafts, snippets, or links here. Everything stays privately in this browser and can be exported to .md anytime.\n\n- Pin important notes to keep them at the top\n- Tag notes (Work, Study, Ideas) to filter cleanly\n- Export your full workspace backup in Settings → Privacy & Storage',
      tag: 'General',
      pinned: true,
      updatedAt: Date.now(),
    },
  ];
}

export function parseNotesJson(raw: string | null): WorkspaceNote[] {
  if (!raw) return createStarterNotes();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return createStarterNotes();
    const valid: WorkspaceNote[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const o = item as Record<string, unknown>;
      if (typeof o.id !== 'string' || !o.id.trim()) continue;
      valid.push({
        id: o.id.trim(),
        title: typeof o.title === 'string' ? o.title.slice(0, 120) : 'Untitled Note',
        content: typeof o.content === 'string' ? o.content.slice(0, 100_000) : '',
        tag: typeof o.tag === 'string' && o.tag.trim() ? o.tag.trim().slice(0, 30) : 'General',
        pinned: Boolean(o.pinned),
        updatedAt:
          typeof o.updatedAt === 'number' && Number.isFinite(o.updatedAt)
            ? o.updatedAt
            : Date.now(),
      });
    }
    return valid;
  } catch {
    return createStarterNotes();
  }
}

export function loadNotesFromStorage(): WorkspaceNote[] {
  if (typeof window === 'undefined') return createStarterNotes();
  try {
    return parseNotesJson(window.localStorage.getItem(NOTES_STORAGE_KEY));
  } catch {
    return createStarterNotes();
  }
}

export function saveNotesToStorage(notes: WorkspaceNote[]): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    return true;
  } catch {
    return false;
  }
}

/* ---------- Focus Tasks & Sessions Storage ---------- */

export function createDefaultFocusState(): FocusWorkspaceState {
  return {
    tasks: [],
    completedSessions: 0,
    totalFocusMinutes: 0,
  };
}

export function parseFocusJson(raw: string | null): FocusWorkspaceState {
  if (!raw) return createDefaultFocusState();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createDefaultFocusState();
    const o = parsed as Record<string, unknown>;
    const tasks: FocusTask[] = [];
    if (Array.isArray(o.tasks)) {
      for (const item of o.tasks) {
        if (!item || typeof item !== 'object') continue;
        const t = item as Record<string, unknown>;
        if (typeof t.id !== 'string' || typeof t.title !== 'string' || !t.title.trim()) continue;
        tasks.push({
          id: t.id.trim(),
          title: t.title.trim().slice(0, 160),
          completed: Boolean(t.completed),
          priority: t.priority === 'high' ? 'high' : 'normal',
          createdAt:
            typeof t.createdAt === 'number' && Number.isFinite(t.createdAt)
              ? t.createdAt
              : Date.now(),
        });
      }
    }
    return {
      tasks,
      completedSessions:
        typeof o.completedSessions === 'number' && o.completedSessions >= 0
          ? Math.floor(o.completedSessions)
          : 0,
      totalFocusMinutes:
        typeof o.totalFocusMinutes === 'number' && o.totalFocusMinutes >= 0
          ? Math.floor(o.totalFocusMinutes)
          : 0,
    };
  } catch {
    return createDefaultFocusState();
  }
}

export function loadFocusFromStorage(): FocusWorkspaceState {
  if (typeof window === 'undefined') return createDefaultFocusState();
  try {
    return parseFocusJson(window.localStorage.getItem(FOCUS_STORAGE_KEY));
  } catch {
    return createDefaultFocusState();
  }
}

export function saveFocusToStorage(state: FocusWorkspaceState): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(FOCUS_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/* ---------- Flashcards Storage ---------- */

export function parseFlashcardsJson(raw: string | null): StudyFlashcard[] {
  if (!raw) return BUILT_IN_FLASHCARDS.map((c) => ({ ...c }));
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return BUILT_IN_FLASHCARDS.map((c) => ({ ...c }));
    const cards: StudyFlashcard[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const c = item as Record<string, unknown>;
      if (
        typeof c.id !== 'string' ||
        typeof c.front !== 'string' ||
        typeof c.back !== 'string' ||
        !c.front.trim() ||
        !c.back.trim() ||
        seen.has(c.id)
      ) {
        continue;
      }
      seen.add(c.id);
      cards.push({
        id: c.id.trim(),
        deck: typeof c.deck === 'string' && c.deck.trim() ? c.deck.trim().slice(0, 40) : 'Custom',
        front: c.front.trim().slice(0, 300),
        back: c.back.trim().slice(0, 600),
        mastered: Boolean(c.mastered),
        isBuiltIn: Boolean(c.isBuiltIn),
      });
    }
    return cards.length > 0 ? cards : BUILT_IN_FLASHCARDS.map((c) => ({ ...c }));
  } catch {
    return BUILT_IN_FLASHCARDS.map((c) => ({ ...c }));
  }
}

export function loadFlashcardsFromStorage(): StudyFlashcard[] {
  if (typeof window === 'undefined') return BUILT_IN_FLASHCARDS.map((c) => ({ ...c }));
  try {
    return parseFlashcardsJson(window.localStorage.getItem(FLASHCARDS_STORAGE_KEY));
  } catch {
    return BUILT_IN_FLASHCARDS.map((c) => ({ ...c }));
  }
}

export function saveFlashcardsToStorage(cards: StudyFlashcard[]): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(FLASHCARDS_STORAGE_KEY, JSON.stringify(cards));
    return true;
  } catch {
    return false;
  }
}

/* ---------- Portable Full Workspace Backup & Restore ---------- */

export const ALL_PORTABLE_BACKUP_KEYS = [
  SETTINGS_STORAGE_KEY,
  LIBRARY_STORAGE_KEY,
  NOTES_STORAGE_KEY,
  FOCUS_STORAGE_KEY,
  FLASHCARDS_STORAGE_KEY,
] as const;

export interface UvoraWorkspaceBackupPayload {
  app: 'UVORA';
  version: number;
  exportedAt: string;
  keys: Partial<Record<(typeof ALL_PORTABLE_BACKUP_KEYS)[number], string>>;
}

export function buildUvoraBackupJson(
  storage: Pick<Storage, 'getItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): string {
  const keys: UvoraWorkspaceBackupPayload['keys'] = {};
  if (storage) {
    for (const key of ALL_PORTABLE_BACKUP_KEYS) {
      try {
        const val = storage.getItem(key);
        if (typeof val === 'string' && val.length > 0) {
          keys[key] = val;
        }
      } catch {
        // Skip unreadable keys
      }
    }
  }
  const payload: UvoraWorkspaceBackupPayload = {
    app: 'UVORA',
    version: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    keys,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseUvoraBackupJson(
  rawJson: string
): { ok: true; payload: UvoraWorkspaceBackupPayload; keyCount: number } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Backup file must be a JSON object.' };
    }
    const obj = parsed as Record<string, unknown>;
    if (obj.app !== 'UVORA' || !obj.keys || typeof obj.keys !== 'object') {
      return {
        ok: false,
        error: 'This JSON file is not a valid UVORA Workspace Backup.',
      };
    }

    const allowedSet = new Set<string>(ALL_PORTABLE_BACKUP_KEYS);
    const sanitizedKeys: UvoraWorkspaceBackupPayload['keys'] = {};
    let keyCount = 0;

    for (const [k, v] of Object.entries(obj.keys as Record<string, unknown>)) {
      if (allowedSet.has(k) && typeof v === 'string') {
        sanitizedKeys[k as (typeof ALL_PORTABLE_BACKUP_KEYS)[number]] = v;
        keyCount += 1;
      }
    }

    if (keyCount === 0) {
      return { ok: false, error: 'Backup file contained no restorable UVORA data.' };
    }

    return {
      ok: true,
      keyCount,
      payload: {
        app: 'UVORA',
        version: typeof obj.version === 'number' ? obj.version : BACKUP_SCHEMA_VERSION,
        exportedAt:
          typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
        keys: sanitizedKeys,
      },
    };
  } catch {
    return { ok: false, error: 'Invalid JSON syntax in backup file.' };
  }
}

export function applyUvoraBackupPayload(
  payload: UvoraWorkspaceBackupPayload,
  storage: Pick<Storage, 'setItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): { ok: boolean; restoredKeys: number; error?: string } {
  if (!storage) {
    return { ok: false, restoredKeys: 0, error: 'Browser localStorage is unavailable.' };
  }
  let restoredKeys = 0;
  try {
    for (const [k, v] of Object.entries(payload.keys)) {
      if (typeof v === 'string') {
        storage.setItem(k, v);
        restoredKeys += 1;
      }
    }
    return { ok: true, restoredKeys };
  } catch {
    return {
      ok: false,
      restoredKeys,
      error: 'Could not write restored backup to browser storage (quota or privacy restriction).',
    };
  }
}
