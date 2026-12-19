import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useLibrary } from '../app/providers/LibraryContext';
import { normalizePathname } from '../app/routing/navState';
import {
  getDiscoverToolBySlug,
  getExplainerBySlug,
  getHowToGuideBySlug,
  getTechArticleBySlug,
} from '../data/knowledge';
import { getEntryBySpaceAndSlug, getSectionById } from '../data/platformData';
import { isValidSpaceId } from '../data/spaces';
import { getFileProductCapabilityByRoute } from '../lib/files/core/capabilityRegistry';

const SITE_ORIGIN = 'https://uvora.pages.dev';
const DEFAULT_TITLE = 'UVORA — File Studio & Knowledge Ecosystem';
const DEFAULT_DESCRIPTION =
  'Browser-local File & Document Studio paired with an independent Knowledge & Discovery ecosystem: verified product directory (Discover), practical How-To guides, curated Tech briefings, and evergreen Explainers.';

export interface ResolvedRouteMetadata {
  title: string;
  description: string;
  canonicalPath: string;
  ogType: 'website' | 'article';
  jsonLd: Record<string, unknown>;
}

function buildBreadcrumb(items: Array<{ name: string; path: string }>) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${SITE_ORIGIN}${item.path}`,
    })),
  };
}

export function resolveRouteMetadata(
  pathname: string,
  search: string,
  collections: ReadonlyArray<{ id: string; name: string; description: string }> = []
): ResolvedRouteMetadata {
  const normalized = normalizePathname(pathname);
  const canonicalUrl = `${SITE_ORIGIN}${normalized === '/' ? '/' : normalized}`;

  if (normalized === '/') {
    return {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      canonicalPath: '/',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'UVORA',
        url: `${SITE_ORIGIN}/`,
        description: DEFAULT_DESCRIPTION,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_ORIGIN}/search?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    };
  }

  if (normalized === '/search') {
    const q = new URLSearchParams(search).get('q')?.trim();
    return {
      title: q ? `Search: ${q} · UVORA` : 'Search · UVORA',
      description:
        'Search across UVORA’s File Studio tools, Discover product directory, How-To guides, Tech briefings, and Explainers.',
      canonicalPath: '/search',
      ogType: 'website',
      jsonLd: buildBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Search', path: '/search' },
      ]),
    };
  }

  if (normalized === '/discover') {
    return {
      title: 'Discover · UVORA',
      description:
        'Searchable, source-verified directory of 30 digital products and open-source tools across 10 categories with honest limitations and zero fake ratings.',
      canonicalPath: '/discover',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        ...buildBreadcrumb([
          { name: 'Home', path: '/' },
          { name: 'Discover', path: '/discover' },
        ]),
      },
    };
  }

  if (normalized.startsWith('/discover/')) {
    const slug = normalized.replace('/discover/', '').split('/')[0];
    const tool = getDiscoverToolBySlug(slug);
    if (tool) {
      return {
        title: `${tool.name} · Discover · UVORA`,
        description: tool.tagline,
        canonicalPath: `/discover/${tool.slug}`,
        ogType: 'website',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'SoftwareApplication',
              name: tool.name,
              description: tool.description,
              url: tool.officialUrl,
              applicationCategory: tool.primaryCategory,
              operatingSystem: tool.platforms.join(', '),
              author: { '@type': 'Organization', name: tool.company },
            },
            buildBreadcrumb([
              { name: 'Home', path: '/' },
              { name: 'Discover', path: '/discover' },
              { name: tool.name, path: `/discover/${tool.slug}` },
            ]),
          ],
        },
      };
    }
    return {
      title: 'Directory Entry Not Found · Discover · UVORA',
      description: DEFAULT_DESCRIPTION,
      canonicalPath: normalized,
      ogType: 'website',
      jsonLd: { '@context': 'https://schema.org', ...buildBreadcrumb([{ name: 'Home', path: '/' }]) },
    };
  }

  if (normalized === '/how-to') {
    return {
      title: 'How-To Guides · UVORA',
      description:
        'Original practical step-by-step tutorials for file privacy, PDF workflows, CSV safety, image formats, JSON validation, and AI research verification.',
      canonicalPath: '/how-to',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        ...buildBreadcrumb([
          { name: 'Home', path: '/' },
          { name: 'How-To', path: '/how-to' },
        ]),
      },
    };
  }

  if (normalized.startsWith('/how-to/')) {
    const slug = normalized.replace('/how-to/', '').split('/')[0];
    const guide = getHowToGuideBySlug(slug);
    if (guide) {
      return {
        title: `${guide.title} · How-To · UVORA`,
        description: guide.shortAnswer,
        canonicalPath: `/how-to/${guide.slug}`,
        ogType: 'article',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'HowTo',
              name: guide.title,
              description: guide.shortAnswer,
              totalTime: `PT${guide.estimatedMinutes}M`,
              step: guide.steps.map((s, idx) => ({
                '@type': 'HowToStep',
                position: idx + 1,
                name: s.title,
                text: s.instruction,
              })),
            },
            buildBreadcrumb([
              { name: 'Home', path: '/' },
              { name: 'How-To', path: '/how-to' },
              { name: guide.title, path: `/how-to/${guide.slug}` },
            ]),
          ],
        },
      };
    }
  }

  if (normalized === '/tech') {
    return {
      title: 'UVORA Tech · Curated Briefings',
      description:
        'Low-volume, source-grounded editorial briefings on web standards, privacy, AI verification, open source, and digital publishing.',
      canonicalPath: '/tech',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        ...buildBreadcrumb([
          { name: 'Home', path: '/' },
          { name: 'Tech', path: '/tech' },
        ]),
      },
    };
  }

  if (normalized.startsWith('/tech/')) {
    const slug = normalized.replace('/tech/', '').split('/')[0];
    const article = getTechArticleBySlug(slug);
    if (article) {
      return {
        title: `${article.headline} · Tech · UVORA`,
        description: article.dek,
        canonicalPath: `/tech/${article.slug}`,
        ogType: 'article',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'NewsArticle',
              headline: article.headline,
              description: article.dek,
              datePublished: article.publishedAt,
              dateModified: article.updatedAt ?? article.publishedAt,
              author: { '@type': 'Organization', name: 'UVORA Editorial' },
              publisher: { '@type': 'Organization', name: 'UVORA', url: SITE_ORIGIN },
              mainEntityOfPage: canonicalUrl,
            },
            buildBreadcrumb([
              { name: 'Home', path: '/' },
              { name: 'Tech', path: '/tech' },
              { name: article.headline, path: `/tech/${article.slug}` },
            ]),
          ],
        },
      };
    }
  }

  if (normalized === '/explainers' || normalized === '/explore') {
    return {
      title: 'Explainers & Research · UVORA',
      description:
        'Evergreen educational guides covering browser-local processing, file uploads, AI literacy, APIs, passkeys, image formats, and open-source licences.',
      canonicalPath: '/explainers',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        ...buildBreadcrumb([
          { name: 'Home', path: '/' },
          { name: 'Explainers', path: '/explainers' },
        ]),
      },
    };
  }

  if (normalized.startsWith('/explainers/')) {
    const slug = normalized.replace('/explainers/', '').split('/')[0];
    const explainer = getExplainerBySlug(slug);
    if (explainer) {
      return {
        title: `${explainer.title} · Explainers · UVORA`,
        description: explainer.subtitle,
        canonicalPath: `/explainers/${explainer.slug}`,
        ogType: 'article',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              headline: explainer.title,
              description: explainer.abstract,
              datePublished: explainer.publishedAt,
              dateModified: explainer.updatedAt,
              author: { '@type': 'Organization', name: 'UVORA Editorial' },
              publisher: { '@type': 'Organization', name: 'UVORA', url: SITE_ORIGIN },
              mainEntityOfPage: canonicalUrl,
            },
            buildBreadcrumb([
              { name: 'Home', path: '/' },
              { name: 'Explainers', path: '/explainers' },
              { name: explainer.title, path: `/explainers/${explainer.slug}` },
            ]),
          ],
        },
      };
    }
  }

  if (normalized === '/files') {
    return {
      title: 'File & Document Studio · UVORA',
      description:
        'Browser-local workspace with 17 working tools across documents, spreadsheets, PDFs, images, ZIP archives, utilities, and structured files.',
      canonicalPath: '/files',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        ...buildBreadcrumb([
          { name: 'Home', path: '/' },
          { name: 'File Studio', path: '/files' },
        ]),
      },
    };
  }

  if (normalized === '/files/tools') {
    return {
      title: 'File Studio Tool Directory · UVORA',
      description: 'Browse all 17 browser-local File & Document Studio tools by category or file format.',
      canonicalPath: '/files/tools',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        ...buildBreadcrumb([
          { name: 'Home', path: '/' },
          { name: 'File Studio', path: '/files' },
          { name: 'Tools', path: '/files/tools' },
        ]),
      },
    };
  }

  if (normalized === '/spaces') {
    return {
      title: 'Spaces · UVORA',
      description: 'Browse UVORA workspace directories and utilities.',
      canonicalPath: '/spaces',
      ogType: 'website',
      jsonLd: { '@context': 'https://schema.org', ...buildBreadcrumb([{ name: 'Home', path: '/' }, { name: 'Spaces', path: '/spaces' }]) },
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
            canonicalPath: normalized,
            ogType: 'website',
            jsonLd: {
              '@context': 'https://schema.org',
              ...buildBreadcrumb([
                { name: 'Home', path: '/' },
                { name: space.title, path: `/spaces/${spaceCandidate}` },
                { name: entry.title, path: normalized },
              ]),
            },
          };
        }
        if (spaceCandidate === 'tools') {
          const capability = getFileProductCapabilityByRoute(normalized);
          if (capability) {
            return {
              title: `${capability.title} · ${space.title} · UVORA`,
              description: capability.summary,
              canonicalPath: normalized,
              ogType: 'website',
              jsonLd: {
                '@context': 'https://schema.org',
                '@graph': [
                  {
                    '@type': 'SoftwareApplication',
                    name: capability.title,
                    description: capability.summary,
                    applicationCategory: 'UtilitiesApplication',
                    operatingSystem: 'Web Browser',
                    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
                  },
                  buildBreadcrumb([
                    { name: 'Home', path: '/' },
                    { name: 'File Studio', path: '/files' },
                    { name: capability.title, path: normalized },
                  ]),
                ],
              },
            };
          }
        }
        return {
          title: `Entry Not Found · ${space.title} · UVORA`,
          description: DEFAULT_DESCRIPTION,
          canonicalPath: normalized,
          ogType: 'website',
          jsonLd: { '@context': 'https://schema.org', ...buildBreadcrumb([{ name: 'Home', path: '/' }]) },
        };
      }
      return {
        title: `${space.title} · UVORA`,
        description: space.description,
        canonicalPath: normalized,
        ogType: 'website',
        jsonLd: { '@context': 'https://schema.org', ...buildBreadcrumb([{ name: 'Home', path: '/' }, { name: space.title, path: normalized }]) },
      };
    }
  }

  if (normalized === '/library') {
    return {
      title: 'Library · UVORA',
      description: 'Your locally saved bookmarks, custom collections, and reading history in UVORA.',
      canonicalPath: '/library',
      ogType: 'website',
      jsonLd: { '@context': 'https://schema.org', ...buildBreadcrumb([{ name: 'Home', path: '/' }, { name: 'Library', path: '/library' }]) },
    };
  }

  if (normalized.startsWith('/library/collections/')) {
    const colId = pathname.split('/').filter(Boolean)[2];
    const found = collections.find((c) => c.id === colId);
    if (found) {
      return {
        title: `${found.name} · Library · UVORA`,
        description: found.description || `Custom UVORA local collection: ${found.name}.`,
        canonicalPath: normalized,
        ogType: 'website',
        jsonLd: { '@context': 'https://schema.org', ...buildBreadcrumb([{ name: 'Home', path: '/' }, { name: 'Library', path: '/library' }, { name: found.name, path: normalized }]) },
      };
    }
    return {
      title: 'Collection · Library · UVORA',
      description: DEFAULT_DESCRIPTION,
      canonicalPath: normalized,
      ogType: 'website',
      jsonLd: { '@context': 'https://schema.org', ...buildBreadcrumb([{ name: 'Home', path: '/' }, { name: 'Library', path: '/library' }]) },
    };
  }

  const staticRoutes: Record<string, { title: string; description: string }> = {
    '/more': {
      title: 'More · UVORA',
      description: 'Browse all UVORA destinations, preferences, support tools, and policy pages.',
    },
    '/settings': {
      title: 'Settings · UVORA',
      description: 'Customize UVORA appearance, accessibility, dock behavior, and local browser storage.',
    },
    '/help': {
      title: 'Help Centre & FAQs · UVORA',
      description: 'Searchable FAQs, supported formats, device limits, shortcuts, and troubleshooting.',
    },
    '/contact': {
      title: 'Contact & Support · UVORA',
      description: 'Draft a local support message, editorial correction, or copyright request in UVORA.',
    },
    '/feedback': {
      title: 'Feedback & Problem Report Builder · UVORA',
      description: 'Draft structured feedback or issue reports locally in UVORA.',
    },
    '/whats-new': {
      title: "What's New · UVORA",
      description: 'Overview of implemented capabilities in UVORA V1.',
    },
    '/about': {
      title: 'About · UVORA',
      description: 'UVORA’s mission, local-first File Studio architecture, and Knowledge & Discovery ecosystem.',
    },
    '/privacy': {
      title: 'Privacy Policy · UVORA',
      description: 'How UVORA processes files locally in browser memory and exact localStorage keys used.',
    },
    '/terms': {
      title: 'Terms of Use · UVORA',
      description: 'Draft usage guidelines for UVORA client-side utilities and editorial content.',
    },
    '/legal/privacy': {
      title: 'Privacy Overview · UVORA',
      description: 'How UVORA handles local browser storage without remote tracking.',
    },
    '/legal/terms': {
      title: 'Terms of Use Overview · UVORA',
      description: 'Usage guidelines for UVORA client-side utilities and resources.',
    },
    '/copyright': {
      title: 'Copyright & Attribution Policy · UVORA',
      description: 'Original content standards, third-party factual naming, Section 52 context, and takedown process.',
    },
    '/editorial-policy': {
      title: 'Editorial Policy & Corrections · UVORA',
      description: 'Source verification workflow, zero fake metrics policy, AI disclosure, and public corrections log.',
    },
    '/about/editorial-policy': {
      title: 'Editorial Policy & Corrections · UVORA',
      description: 'Source verification workflow, zero fake metrics policy, AI disclosure, and public corrections log.',
    },
    '/corrections': {
      title: 'Public Corrections Log · UVORA',
      description: 'Transparent log of factual updates and corrections across UVORA.',
    },
  };

  if (staticRoutes[normalized]) {
    return {
      ...staticRoutes[normalized],
      canonicalPath: normalized,
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        ...buildBreadcrumb([
          { name: 'Home', path: '/' },
          { name: staticRoutes[normalized].title.replace(' · UVORA', ''), path: normalized },
        ]),
      },
    };
  }

  return {
    title: 'Page Not Found · UVORA',
    description: DEFAULT_DESCRIPTION,
    canonicalPath: normalized,
    ogType: 'website',
    jsonLd: {
      '@context': 'https://schema.org',
      ...buildBreadcrumb([{ name: 'Home', path: '/' }]),
    },
  };
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Synchronizes document.title, description, OpenGraph, Twitter tags, canonical URL,
 * and safe JSON-LD structured data strictly via textContent (zero raw HTML injection).
 */
export function useDocumentMetadata() {
  const { pathname, search } = useLocation();
  const { collections } = useLibrary();

  useEffect(() => {
    const meta = resolveRouteMetadata(pathname, search, collections);
    const fullUrl = `${SITE_ORIGIN}${meta.canonicalPath}`;

    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:type', meta.ogType);
    upsertMeta('property', 'og:url', fullUrl);
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', fullUrl);

    const scriptId = 'uvora-jsonld';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(meta.jsonLd);
  }, [pathname, search, collections]);
}
