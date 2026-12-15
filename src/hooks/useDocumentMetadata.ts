import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useLibrary } from '../app/providers/LibraryContext';
import { normalizePathname } from '../app/routing/navState';
import { getEntryBySpaceAndSlug, getSectionById } from '../data/platformData';
import { isValidSpaceId } from '../data/spaces';
import { getFileProductCapabilityByRoute } from '../lib/files/core/capabilityRegistry';

const DEFAULT_TITLE = 'UVORA — One place. Endless possibilities.';
const DEFAULT_DESCRIPTION =
  'UVORA is a unified digital workspace uniting interactive browser tools, structured education, technology guides, explore pathways, answers, and reusable resources.';

export function resolveRouteMetadata(
  pathname: string,
  search: string,
  collections: ReadonlyArray<{ id: string; name: string; description: string }>
): { title: string; description: string } {
  const normalized = normalizePathname(pathname);

  if (normalized === '/') {
    return { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION };
  }

  if (normalized === '/search') {
    const q = new URLSearchParams(search).get('q')?.trim();
    return {
      title: q ? `Search: ${q} · UVORA` : 'Search · UVORA',
      description: 'Search across UVORA’s interactive tools, guides, answers, and reusable templates with multi-filter ranking.',
    };
  }

  if (normalized === '/discover') {
    return {
      title: 'Discover · UVORA',
      description: 'Explore editorial highlights, curated collections, and the full UVORA catalog across all six Spaces.',
    };
  }

  if (normalized === '/spaces') {
    return {
      title: 'Spaces · UVORA',
      description: 'Browse all six UVORA Spaces: Tools, Education, Technology, Explore, Answers, and Resources.',
    };
  }

  if (normalized.startsWith('/spaces/')) {
    const segments = normalized.split('/').filter(Boolean);
    const spaceCandidate = segments[1];
    const slugCandidate = segments[2];

    if (isValidSpaceId(spaceCandidate)) {
      const space = getSectionById(spaceCandidate);
      if (slugCandidate) {
        const entry = getEntryBySpaceAndSlug(spaceCandidate, slugCandidate);
        if (entry) {
          return {
            title: `${entry.title} · ${space.title} · UVORA`,
            description: entry.summary,
          };
        }
        if (spaceCandidate === 'tools') {
          const capability = getFileProductCapabilityByRoute(normalized);
          if (capability) {
            return {
              title: `${capability.title} · ${space.title} · UVORA`,
              description: capability.summary,
            };
          }
        }
        return {
          title: `Entry Not Found · ${space.title} · UVORA`,
          description: DEFAULT_DESCRIPTION,
        };
      }
      return {
        title: `${space.title} · UVORA`,
        description: space.description,
      };
    }
  }

  if (normalized === '/library') {
    return {
      title: 'Library · UVORA',
      description: 'Your locally saved bookmarks, custom collections, and reading history in UVORA.',
    };
  }

  if (normalized.startsWith('/library/collections/')) {
    const colId = pathname.split('/').filter(Boolean)[2];
    const found = collections.find((c) => c.id === colId);
    if (found) {
      return {
        title: `${found.name} · Library · UVORA`,
        description: found.description || `Custom UVORA local collection: ${found.name}.`,
      };
    }
    return {
      title: 'Collection · Library · UVORA',
      description: DEFAULT_DESCRIPTION,
    };
  }

  const staticRoutes: Record<string, { title: string; description: string }> = {
    '/more': {
      title: 'More · UVORA',
      description: 'Settings, Help Centre, Feedback builder, platform capabilities, and legal notices.',
    },
    '/settings': {
      title: 'Settings · UVORA',
      description: 'Customize UVORA appearance, accessibility, dock behavior, search preferences, and local browser storage.',
    },
    '/help': {
      title: 'Help Centre & FAQs · UVORA',
      description: 'Searchable FAQs, keyboard shortcuts, and guidance for using UVORA.',
    },
    '/feedback': {
      title: 'Feedback & Problem Report Builder · UVORA',
      description: 'Draft structured feedback or issue reports locally in UVORA.',
    },
    '/whats-new': {
      title: "What's New · UVORA",
      description: 'Overview of implemented capabilities in UVORA V1.0.',
    },
    '/about': {
      title: 'About · UVORA',
      description: 'Product vision, local-first principles, and the six UVORA Spaces.',
    },
    '/legal/privacy': {
      title: 'Privacy Overview · UVORA',
      description: 'How UVORA handles local browser storage without remote tracking.',
    },
    '/legal/terms': {
      title: 'Terms of Use Overview · UVORA',
      description: 'Usage guidelines for UVORA client-side utilities and resources.',
    },
  };

  if (staticRoutes[normalized]) {
    return staticRoutes[normalized];
  }

  return {
    title: 'Page Not Found · UVORA',
    description: DEFAULT_DESCRIPTION,
  };
}

/**
 * Keeps document.title and <meta name="description"> accurately synchronized
 * with the active React Router location.
 */
export function useDocumentMetadata() {
  const { pathname, search } = useLocation();
  const { collections } = useLibrary();

  useEffect(() => {
    const { title, description } = resolveRouteMetadata(pathname, search, collections);
    document.title = title;

    const metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', description);
    }
  }, [pathname, search, collections]);
}
