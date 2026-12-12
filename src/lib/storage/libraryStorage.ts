/**
 * Versioned browser-local persistence for UVORA Library.
 * Handles Saved Items, Custom Collections, Reading History, and Education Lesson Progress.
 * Pure functions allow deterministic unit testing without DOM dependencies.
 */

export const LIBRARY_STORAGE_KEY = 'uvora_library_v1';
export const LIBRARY_SCHEMA_VERSION = 1;
export const MAX_HISTORY_ITEMS = 40;
export const MAX_RECENT_FILES = 20;
export const MAX_SAVED_FILE_SNAPSHOTS = 10;
export const MAX_FILE_SNAPSHOT_CHARS = 60_000;

export type WorkspaceFileStorageMode = 'memory-only' | 'saved-snapshot';

export interface WorkspaceFileRecord {
  id: string;
  fileName: string;
  extension: string;
  category: string;
  sizeBytes: number;
  editedAt: number;
  storageMode: WorkspaceFileStorageMode;
  snapshotText?: string;
}

export interface LibraryCollection {
  id: string;
  name: string;
  description: string;
  entryIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface HistoryRecord {
  entryId: string;
  viewedAt: number;
  viewCount: number;
}

export interface LibraryState {
  version: number;
  savedIds: string[];
  collections: LibraryCollection[];
  history: HistoryRecord[];
  completedLessonIds: string[];
  recentFiles: WorkspaceFileRecord[];
}

export interface StorageWriteOutcome {
  ok: boolean;
  error?: string;
}

export function createEmptyLibraryState(): LibraryState {
  return {
    version: LIBRARY_SCHEMA_VERSION,
    savedIds: [],
    collections: [],
    history: [],
    completedLessonIds: [],
    recentFiles: [],
  };
}

function dedupeStrings(items: unknown): string[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    if (typeof item === 'string' && item.trim() && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function sanitizeCollection(raw: unknown): LibraryCollection | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  if (typeof obj.name !== 'string' || !obj.name.trim()) return null;
  const now = Date.now();
  return {
    id: obj.id.trim(),
    name: obj.name.trim().slice(0, 80),
    description: typeof obj.description === 'string' ? obj.description.trim().slice(0, 240) : '',
    entryIds: dedupeStrings(obj.entryIds),
    createdAt: typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) ? obj.createdAt : now,
    updatedAt: typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : now,
  };
}

function sanitizeHistory(raw: unknown): HistoryRecord[] {
  if (!Array.isArray(raw)) return [];
  const byId = new Map<string, HistoryRecord>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (typeof obj.entryId !== 'string' || !obj.entryId.trim()) continue;
    const viewedAt =
      typeof obj.viewedAt === 'number' && Number.isFinite(obj.viewedAt)
        ? obj.viewedAt
        : Date.now();
    const viewCount =
      typeof obj.viewCount === 'number' && Number.isFinite(obj.viewCount) && obj.viewCount > 0
        ? Math.floor(obj.viewCount)
        : 1;
    const existing = byId.get(obj.entryId);
    if (!existing || viewedAt > existing.viewedAt) {
      byId.set(obj.entryId, { entryId: obj.entryId, viewedAt, viewCount });
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => b.viewedAt - a.viewedAt)
    .slice(0, MAX_HISTORY_ITEMS);
}

function sanitizeWorkspaceFiles(raw: unknown): WorkspaceFileRecord[] {
  if (!Array.isArray(raw)) return [];
  const byId = new Map<string, WorkspaceFileRecord>();
  let snapshotCount = 0;

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (typeof obj.id !== 'string' || !obj.id.trim()) continue;
    if (typeof obj.fileName !== 'string' || !obj.fileName.trim()) continue;

    const editedAt =
      typeof obj.editedAt === 'number' && Number.isFinite(obj.editedAt)
        ? obj.editedAt
        : Date.now();
    const sizeBytes =
      typeof obj.sizeBytes === 'number' && Number.isFinite(obj.sizeBytes) && obj.sizeBytes >= 0
        ? Math.floor(obj.sizeBytes)
        : 0;
    const hasValidSnapshot =
      obj.storageMode === 'saved-snapshot' &&
      typeof obj.snapshotText === 'string' &&
      obj.snapshotText.length <= MAX_FILE_SNAPSHOT_CHARS &&
      snapshotCount < MAX_SAVED_FILE_SNAPSHOTS;

    if (hasValidSnapshot) snapshotCount += 1;

    byId.set(obj.id.trim(), {
      id: obj.id.trim(),
      fileName: obj.fileName.trim().slice(0, 140),
      extension: typeof obj.extension === 'string' ? obj.extension.trim().slice(0, 16) : '',
      category: typeof obj.category === 'string' ? obj.category.trim().slice(0, 24) : 'text',
      sizeBytes,
      editedAt,
      storageMode: hasValidSnapshot ? 'saved-snapshot' : 'memory-only',
      snapshotText: hasValidSnapshot ? (obj.snapshotText as string) : undefined,
    });
  }

  return Array.from(byId.values())
    .sort((a, b) => b.editedAt - a.editedAt)
    .slice(0, MAX_RECENT_FILES);
}

/**
 * Validates and migrates raw parsed JSON into a guaranteed-valid LibraryState.
 */
export function parseLibraryState(rawJson: string | null): LibraryState {
  if (!rawJson) return createEmptyLibraryState();
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return createEmptyLibraryState();
    }
    const obj = parsed as Record<string, unknown>;
    const seenCollectionIds = new Set<string>();
    const collections: LibraryCollection[] = [];
    if (Array.isArray(obj.collections)) {
      for (const rawCol of obj.collections) {
        const col = sanitizeCollection(rawCol);
        if (col && !seenCollectionIds.has(col.id)) {
          seenCollectionIds.add(col.id);
          collections.push(col);
        }
      }
    }

    return {
      version: LIBRARY_SCHEMA_VERSION,
      savedIds: dedupeStrings(obj.savedIds),
      collections,
      history: sanitizeHistory(obj.history),
      completedLessonIds: dedupeStrings(obj.completedLessonIds),
      recentFiles: sanitizeWorkspaceFiles(obj.recentFiles),
    };
  } catch {
    return createEmptyLibraryState();
  }
}

export function loadLibraryFromStorage(
  storage: Pick<Storage, 'getItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): LibraryState {
  if (!storage) return createEmptyLibraryState();
  try {
    return parseLibraryState(storage.getItem(LIBRARY_STORAGE_KEY));
  } catch {
    return createEmptyLibraryState();
  }
}

export function saveLibraryToStorage(
  state: LibraryState,
  storage: Pick<Storage, 'setItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): StorageWriteOutcome {
  if (!storage) {
    return { ok: false, error: 'Browser local storage is unavailable in this environment.' };
  }
  try {
    storage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Could not save to local storage (quota exceeded or private mode restriction).',
    };
  }
}

/* ---------- Pure State Reducers ---------- */

export function toggleSavedEntry(state: LibraryState, entryId: string): LibraryState {
  if (!entryId.trim()) return state;
  const exists = state.savedIds.includes(entryId);
  return {
    ...state,
    savedIds: exists
      ? state.savedIds.filter((id) => id !== entryId)
      : [entryId, ...state.savedIds],
  };
}

export function addSavedEntry(state: LibraryState, entryId: string): LibraryState {
  if (!entryId.trim() || state.savedIds.includes(entryId)) return state;
  return {
    ...state,
    savedIds: [entryId, ...state.savedIds],
  };
}

export function removeSavedEntry(state: LibraryState, entryId: string): LibraryState {
  return {
    ...state,
    savedIds: state.savedIds.filter((id) => id !== entryId),
  };
}

export function createCollectionInState(
  state: LibraryState,
  name: string,
  description = '',
  idOverride?: string
): { state: LibraryState; collection: LibraryCollection } | null {
  const cleanName = name.trim().slice(0, 80);
  if (!cleanName) return null;
  const now = Date.now();
  const slugBase = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const id =
    idOverride ??
    `col-${slugBase || 'list'}-${now.toString(36)}-${Math.floor(Math.random() * 1000).toString(36)}`;
  const collection: LibraryCollection = {
    id,
    name: cleanName,
    description: description.trim().slice(0, 240),
    entryIds: [],
    createdAt: now,
    updatedAt: now,
  };
  return {
    collection,
    state: {
      ...state,
      collections: [collection, ...state.collections],
    },
  };
}

export function renameCollectionInState(
  state: LibraryState,
  collectionId: string,
  nextName: string,
  nextDescription?: string
): LibraryState {
  const cleanName = nextName.trim().slice(0, 80);
  if (!cleanName) return state;
  return {
    ...state,
    collections: state.collections.map((col) =>
      col.id === collectionId
        ? {
            ...col,
            name: cleanName,
            description:
              nextDescription !== undefined
                ? nextDescription.trim().slice(0, 240)
                : col.description,
            updatedAt: Date.now(),
          }
        : col
    ),
  };
}

export function deleteCollectionInState(
  state: LibraryState,
  collectionId: string
): LibraryState {
  return {
    ...state,
    collections: state.collections.filter((col) => col.id !== collectionId),
  };
}

export function addEntryToCollectionInState(
  state: LibraryState,
  collectionId: string,
  entryId: string
): LibraryState {
  if (!entryId.trim()) return state;
  return {
    ...state,
    collections: state.collections.map((col) => {
      if (col.id !== collectionId) return col;
      if (col.entryIds.includes(entryId)) return col;
      return {
        ...col,
        entryIds: [entryId, ...col.entryIds],
        updatedAt: Date.now(),
      };
    }),
  };
}

export function removeEntryFromCollectionInState(
  state: LibraryState,
  collectionId: string,
  entryId: string
): LibraryState {
  return {
    ...state,
    collections: state.collections.map((col) => {
      if (col.id !== collectionId) return col;
      return {
        ...col,
        entryIds: col.entryIds.filter((id) => id !== entryId),
        updatedAt: Date.now(),
      };
    }),
  };
}

export function recordEntryViewInState(
  state: LibraryState,
  entryId: string,
  now = Date.now()
): LibraryState {
  if (!entryId.trim()) return state;
  const existing = state.history.find((item) => item.entryId === entryId);
  const nextRecord: HistoryRecord = existing
    ? { entryId, viewedAt: now, viewCount: existing.viewCount + 1 }
    : { entryId, viewedAt: now, viewCount: 1 };

  const rest = state.history.filter((item) => item.entryId !== entryId);
  return {
    ...state,
    history: [nextRecord, ...rest].slice(0, MAX_HISTORY_ITEMS),
  };
}

export function toggleLessonCompletedInState(
  state: LibraryState,
  lessonId: string
): LibraryState {
  if (!lessonId.trim()) return state;
  const exists = state.completedLessonIds.includes(lessonId);
  return {
    ...state,
    completedLessonIds: exists
      ? state.completedLessonIds.filter((id) => id !== lessonId)
      : [...state.completedLessonIds, lessonId],
  };
}

export function recordWorkspaceFileInState(
  state: LibraryState,
  file: {
    id?: string;
    fileName: string;
    extension: string;
    category: string;
    sizeBytes: number;
    snapshotText?: string;
  },
  now = Date.now()
): { state: LibraryState; record: WorkspaceFileRecord; snapshotTruncated: boolean } {
  const cleanName = file.fileName.trim().slice(0, 140) || 'untitled.txt';
  const id =
    file.id?.trim() ||
    `file-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}-${now.toString(36)}`;

  let snapshotText: string | undefined;
  let storageMode: WorkspaceFileStorageMode = 'memory-only';
  let snapshotTruncated = false;

  if (typeof file.snapshotText === 'string') {
    if (file.snapshotText.length <= MAX_FILE_SNAPSHOT_CHARS) {
      snapshotText = file.snapshotText;
      storageMode = 'saved-snapshot';
    } else {
      snapshotTruncated = true;
    }
  }

  const record: WorkspaceFileRecord = {
    id,
    fileName: cleanName,
    extension: file.extension.toLowerCase().slice(0, 16),
    category: file.category.slice(0, 24),
    sizeBytes: Math.max(0, Math.floor(file.sizeBytes)),
    editedAt: now,
    storageMode,
    snapshotText,
  };

  const rest = state.recentFiles.filter(
    (item) =>
      item.id !== record.id &&
      !(item.fileName === record.fileName && item.storageMode === 'memory-only' && record.storageMode === 'memory-only')
  );

  // Enforce MAX_SAVED_FILE_SNAPSHOTS across all records (oldest snapshots drop their text body)
  let keptSnapshots = record.storageMode === 'saved-snapshot' ? 1 : 0;
  const normalizedRest = rest.map((item) => {
    if (item.storageMode === 'saved-snapshot') {
      if (keptSnapshots < MAX_SAVED_FILE_SNAPSHOTS) {
        keptSnapshots += 1;
        return item;
      }
      return {
        ...item,
        storageMode: 'memory-only' as const,
        snapshotText: undefined,
      };
    }
    return item;
  });

  return {
    record,
    snapshotTruncated,
    state: {
      ...state,
      recentFiles: [record, ...normalizedRest].slice(0, MAX_RECENT_FILES),
    },
  };
}

export function removeWorkspaceFileInState(
  state: LibraryState,
  fileId: string
): LibraryState {
  return {
    ...state,
    recentFiles: state.recentFiles.filter((file) => file.id !== fileId),
  };
}

export function clearWorkspaceFilesInState(state: LibraryState): LibraryState {
  return {
    ...state,
    recentFiles: [],
  };
}
