import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { getSpacePath, isValidSpaceId } from '../data/spaces';

/**
 * Safely migrates legacy UVORA hash URLs (e.g. #/tools, #/education, #/)
 * to clean History API routes (/spaces/tools, /spaces/education, /).
 *
 * Rules:
 * - Only redirects known legacy hash targets so real in-page anchor hashes
 *   (like #main-content) are never hijacked.
 * - Uses `{ replace: true }` so browser Back/Forward history stays clean
 *   with zero redirect loops.
 */
export function resolveLegacyHashPath(hash: string): string | null {
  if (!hash || !hash.startsWith('#')) return null;

  const trimmed = hash.slice(1).trim();
  if (trimmed === '/' || trimmed === '') {
    return hash === '#/' ? '/' : null;
  }

  const normalized = trimmed.replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase();

  // Direct legacy pillar hashes: #/tools, #tools, #/education, etc.
  if (isValidSpaceId(normalized)) {
    return getSpacePath(normalized);
  }

  // Legacy nested pattern if someone prefixed spaces: #/spaces/tools
  if (normalized.startsWith('spaces/')) {
    const remainder = normalized.slice('spaces/'.length);
    if (isValidSpaceId(remainder)) {
      return getSpacePath(remainder);
    }
  }

  return null;
}

export function LegacyHashRedirect() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const migrateCurrentHash = () => {
      const target = resolveLegacyHashPath(window.location.hash);
      if (!target) return;

      // Avoid redundant navigation if already on target with no hash
      if (location.pathname === target && !window.location.hash) {
        return;
      }

      navigate(target, { replace: true });
    };

    migrateCurrentHash();
    window.addEventListener('hashchange', migrateCurrentHash);
    return () => window.removeEventListener('hashchange', migrateCurrentHash);
  }, [location.pathname, location.hash, navigate]);

  return null;
}
