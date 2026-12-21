/**
 * Privacy-first analytics & event taxonomy for UVORA.
 *
 * Design principles:
 * - Zero cookies, zero cross-site identifiers, zero third-party ad scripts.
 * - No manual Cloudflare Web Analytics beacon is injected by client code;
 *   aggregate page-view analytics uses Cloudflare Pages automatic injection
 *   when enabled in the dashboard (permitted by CSP in `public/_headers`).
 * - Strict allowlist sanitizer blocks file contents, filenames, document metadata,
 *   passwords, emails, raw messages, and raw user search queries.
 * - No analytics network request is emitted unless an explicit transport is registered.
 */

export type UvoraAnalyticsEventName =
  | 'page_view'
  | 'section_visit'
  | 'discover_search'
  | 'howto_engagement'
  | 'studio_tool_open'
  | 'studio_task_success'
  | 'studio_task_error'
  | 'nav_usage';

export interface UvoraAnalyticsEvent {
  name: UvoraAnalyticsEventName;
  timestamp: string;
  section?: string;
  routeCategory?: string;
  toolId?: string;
  errorCode?: string;
  action?: string;
  queryLengthBucket?: '0' | '1-3' | '4-10' | '11+';
  hasResults?: boolean;
}

const ALLOWED_EVENT_NAMES = new Set<UvoraAnalyticsEventName>([
  'page_view',
  'section_visit',
  'discover_search',
  'howto_engagement',
  'studio_tool_open',
  'studio_task_success',
  'studio_task_error',
  'nav_usage',
]);

const ALLOWED_PAYLOAD_KEYS = new Set<string>([
  'section',
  'routeCategory',
  'toolId',
  'errorCode',
  'action',
  'queryLengthBucket',
  'hasResults',
]);

export const FORBIDDEN_TELEMETRY_KEYS = [
  'file',
  'files',
  'filename',
  'fileName',
  'fileContent',
  'content',
  'text',
  'document',
  'password',
  'passphrase',
  'email',
  'message',
  'body',
  'query',
  'searchText',
  'metadata',
  'exif',
] as const;

export type AnalyticsTransport = (event: UvoraAnalyticsEvent) => void;

let activeTransport: AnalyticsTransport | null = null;
let telemetryEnabled = false;

export function configureAnalyticsTransport(
  transport: AnalyticsTransport | null,
  enabled = Boolean(transport)
): void {
  activeTransport = transport;
  telemetryEnabled = enabled;
}

export function bucketQueryLength(rawQuery: string): '0' | '1-3' | '4-10' | '11+' {
  const len = rawQuery.trim().length;
  if (len === 0) return '0';
  if (len <= 3) return '1-3';
  if (len <= 10) return '4-10';
  return '11+';
}

/**
 * Classifies a pathname into a coarse route category so analytics never leak
 * dynamic collection IDs, search terms, or arbitrary URL fragments.
 */
export function classifyRouteCategory(pathname: string): string {
  const p = (pathname || '/').split('?')[0].split('#')[0];
  if (p === '/') return 'home';
  if (p === '/files' || p === '/files/tools') return 'file-studio';
  if (p.startsWith('/spaces/tools/')) return 'file-studio-tool';
  if (p === '/discover' || p.startsWith('/discover/')) return 'discover';
  if (p === '/how-to' || p.startsWith('/how-to/')) return 'how-to';
  if (p === '/tech' || p.startsWith('/tech/')) return 'tech';
  if (p === '/explainers' || p.startsWith('/explainers/')) return 'explainers';
  if (p.startsWith('/library')) return 'library';
  if (p.startsWith('/settings')) return 'settings';
  if (p === '/search') return 'search';
  if (p === '/contact' || p === '/feedback') return 'support';
  return 'other';
}

/**
 * Produces a strictly allowlisted analytics payload or returns null if the event name is invalid.
 * Any forbidden key (filenames, contents, emails, raw queries, passwords) is dropped unconditionally.
 */
export function sanitizeAnalyticsEvent(
  name: UvoraAnalyticsEventName,
  rawProps: Record<string, unknown> = {}
): UvoraAnalyticsEvent | null {
  if (!ALLOWED_EVENT_NAMES.has(name)) return null;

  const clean: UvoraAnalyticsEvent = {
    name,
    timestamp: new Date().toISOString(),
  };

  for (const [key, value] of Object.entries(rawProps)) {
    if (!ALLOWED_PAYLOAD_KEYS.has(key)) continue;
    if (key === 'hasResults' && typeof value === 'boolean') {
      clean.hasResults = value;
      continue;
    }
    if (typeof value === 'string') {
      const safe = value.trim().replace(/[^\w:/.-]/g, '').slice(0, 64);
      if (!safe) continue;
      if (key === 'section') clean.section = safe;
      else if (key === 'routeCategory') clean.routeCategory = safe;
      else if (key === 'toolId') clean.toolId = safe;
      else if (key === 'errorCode') clean.errorCode = safe;
      else if (key === 'action') clean.action = safe;
      else if (
        key === 'queryLengthBucket' &&
        (safe === '0' || safe === '1-3' || safe === '4-10' || safe === '11+')
      ) {
        clean.queryLengthBucket = safe;
      }
    }
  }

  return clean;
}

/**
 * Emits a privacy-safe event ONLY when telemetry is explicitly enabled and a transport is configured.
 * Default state in V1 is disabled (no background network calls).
 */
export function trackEvent(
  name: UvoraAnalyticsEventName,
  rawProps: Record<string, unknown> = {}
): UvoraAnalyticsEvent | null {
  const sanitized = sanitizeAnalyticsEvent(name, rawProps);
  if (!sanitized || !telemetryEnabled || !activeTransport) {
    return null;
  }
  try {
    activeTransport(sanitized);
  } catch {
    // Analytics must never interrupt user workflows.
  }
  return sanitized;
}
