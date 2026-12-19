import { isValidSpaceId } from '../../data/spaces';
import type { CoreSpaceId, PrimaryNavId } from '../../types/platform';

/**
 * Normalizes a router pathname so trailing slashes or mixed casing
 * never break active-state synchronization.
 */
export function normalizePathname(pathname: string): string {
  const trimmed = pathname.trim();
  if (!trimmed || trimmed === '/') return '/';
  return trimmed.replace(/\/+$/, '').toLowerCase();
}

function matchesRoutePrefix(normalizedPath: string, prefix: string): boolean {
  return normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`);
}

const MORE_GROUP_ROUTES = [
  '/more',
  '/settings',
  '/help',
  '/contact',
  '/feedback',
  '/whats-new',
  '/about',
  '/legal',
  '/privacy',
  '/terms',
  '/copyright',
  '/editorial-policy',
  '/corrections',
  '/tech',
  '/explainers',
  '/explore',
  '/how-to',
] as const;

const MORE_WITHOUT_SETTINGS_ROUTES = [
  '/more',
  '/help',
  '/contact',
  '/feedback',
  '/whats-new',
  '/about',
  '/legal',
  '/privacy',
  '/terms',
  '/copyright',
  '/editorial-policy',
  '/corrections',
  '/tech',
  '/explainers',
  '/explore',
  '/how-to',
] as const;

/**
 * Single source of truth for the 5 primary navigation destinations.
 * Returns `null` for unmatched/404 routes so Home is never falsely highlighted.
 */
export function getActivePrimaryNav(pathname: string): PrimaryNavId | null {
  const normalized = normalizePathname(pathname);

  if (normalized === '/') return 'home';
  if (matchesRoutePrefix(normalized, '/discover')) return 'discover';
  if (matchesRoutePrefix(normalized, '/spaces') || matchesRoutePrefix(normalized, '/files')) {
    return 'spaces';
  }
  if (matchesRoutePrefix(normalized, '/library')) return 'library';
  if (MORE_GROUP_ROUTES.some((prefix) => matchesRoutePrefix(normalized, prefix))) {
    return 'more';
  }

  return null;
}

/**
 * Extracts the active Space ID from `/spaces/:spaceId` or `/spaces/:spaceId/:slug`.
 */
export function getActiveSpaceId(pathname: string): CoreSpaceId | null {
  const normalized = normalizePathname(pathname);
  if (!normalized.startsWith('/spaces/')) return null;

  const segments = normalized.split('/').filter(Boolean);
  const candidate = segments[1];
  return isValidSpaceId(candidate) ? candidate : null;
}

/**
 * Sidebar helper for More group (Settings has its own dedicated sidebar link).
 */
export function isSidebarSettingsActive(pathname: string): boolean {
  return matchesRoutePrefix(normalizePathname(pathname), '/settings');
}

export function isSidebarMoreActive(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return MORE_WITHOUT_SETTINGS_ROUTES.some((prefix) =>
    matchesRoutePrefix(normalized, prefix)
  );
}
