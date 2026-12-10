import { isValidSpaceId } from '../../data/spaces';
import type { CoreSpaceId, PrimaryNavId } from '../../types/platform';

export type DrawerNavItemId =
  | CoreSpaceId
  | 'settings'
  | 'help'
  | 'feedback'
  | 'more';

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
  '/feedback',
  '/whats-new',
  '/about',
  '/legal',
] as const;

const MORE_WITHOUT_SETTINGS_ROUTES = [
  '/more',
  '/help',
  '/feedback',
  '/whats-new',
  '/about',
  '/legal',
] as const;

/**
 * Single source of truth for the 5 primary navigation destinations.
 * Returns `null` for unmatched/404 routes so Home is never falsely highlighted.
 */
export function getActivePrimaryNav(pathname: string): PrimaryNavId | null {
  const normalized = normalizePathname(pathname);

  if (normalized === '/') return 'home';
  if (matchesRoutePrefix(normalized, '/discover')) return 'discover';
  if (matchesRoutePrefix(normalized, '/spaces')) return 'spaces';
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
 * Single source of truth for active items inside SlideGlassDrawer.
 * Ensures `/settings` activates Settings (never Home), `/spaces/*` activates
 * the exact Space, and `/help`, `/feedback`, and `/more` match accurately.
 */
export function getActiveDrawerItem(pathname: string): DrawerNavItemId | null {
  const normalized = normalizePathname(pathname);

  const activeSpace = getActiveSpaceId(normalized);
  if (activeSpace) return activeSpace;

  if (matchesRoutePrefix(normalized, '/settings')) return 'settings';
  if (matchesRoutePrefix(normalized, '/help')) return 'help';
  if (matchesRoutePrefix(normalized, '/feedback')) return 'feedback';
  if (
    matchesRoutePrefix(normalized, '/more') ||
    matchesRoutePrefix(normalized, '/whats-new') ||
    matchesRoutePrefix(normalized, '/about') ||
    matchesRoutePrefix(normalized, '/legal')
  ) {
    return 'more';
  }

  return null;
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
