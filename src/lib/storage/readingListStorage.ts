export type ReadingListKind = 'how-to' | 'tech' | 'explainer';

export interface ReadingListItem {
  kind: ReadingListKind;
  slug: string;
  savedAt: number;
}

export const READING_LIST_STORAGE_KEY = 'uvora_reading_list_v1';
const READING_LIST_EVENT = 'uvora:reading-list-change';

function sanitizeItems(raw: unknown): ReadingListItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const valid: ReadingListItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const kind = item.kind;
    const slug = item.slug;
    if (kind !== 'how-to' && kind !== 'tech' && kind !== 'explainer') continue;
    if (typeof slug !== 'string' || !slug.trim()) continue;
    const key = `${kind}:${slug}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const savedAt =
      typeof item.savedAt === 'number' && Number.isFinite(item.savedAt) ? item.savedAt : Date.now();
    valid.push({ kind, slug, savedAt });
  }
  return valid;
}

export function loadReadingList(): ReadingListItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(READING_LIST_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeItems(JSON.parse(raw));
  } catch {
    return [];
  }
}

function saveReadingList(items: ReadingListItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(READING_LIST_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(READING_LIST_EVENT, { detail: items }));
  } catch {
    // Ignore storage quota or private-mode errors safely.
  }
}

export function isSavedInReadingList(kind: ReadingListKind, slug: string): boolean {
  return loadReadingList().some((item) => item.kind === kind && item.slug === slug);
}

export function toggleReadingListItem(kind: ReadingListKind, slug: string): ReadingListItem[] {
  const current = loadReadingList();
  const exists = current.some((item) => item.kind === kind && item.slug === slug);
  const next = exists
    ? current.filter((item) => !(item.kind === kind && item.slug === slug))
    : [{ kind, slug, savedAt: Date.now() }, ...current];
  saveReadingList(next);
  return next;
}

export function clearReadingList(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(READING_LIST_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(READING_LIST_EVENT, { detail: [] }));
  } catch {
    // Ignore storage errors safely.
  }
}

export function notifyReadingListUpdated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(READING_LIST_EVENT, { detail: loadReadingList() }));
}

export function subscribeReadingList(callback: (items: ReadingListItem[]) => void): () => void {
  if (typeof window === 'undefined') return () => undefined;

  const onCustom = (event: Event) => {
    const detail = (event as CustomEvent<ReadingListItem[]>).detail;
    callback(detail ? sanitizeItems(detail) : loadReadingList());
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key === READING_LIST_STORAGE_KEY || event.key === null) {
      callback(loadReadingList());
    }
  };

  window.addEventListener(READING_LIST_EVENT, onCustom);
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener(READING_LIST_EVENT, onCustom);
    window.removeEventListener('storage', onStorage);
  };
}
