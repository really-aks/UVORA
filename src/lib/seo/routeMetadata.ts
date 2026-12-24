import { normalizePathname } from '../../app/routing/navState';
import {
  DISCOVER_TOOLS,
  EXPLAINER_ARTICLES,
  HOW_TO_GUIDES,
  TECH_ARTICLES,
  getDiscoverToolBySlug,
  getExplainerBySlug,
  getHowToGuideBySlug,
  getTechArticleBySlug,
} from '../../data/knowledge';
import { getEntryBySpaceAndSlug, getSectionById } from '../../data/platformData';
import { isValidSpaceId } from '../../data/spaces';
import {
  ACTIVE_FILE_STUDIO_PRODUCTS,
  getFileProductCapabilityByRoute,
} from '../files/core/capabilityRegistry';

export const SITE_ORIGIN = 'https://uvora.pages.dev';
export const SITE_NAME = 'UVORA';
export const SITE_TAGLINE = 'One place. Endless possibilities.';
export const DEFAULT_TITLE = 'UVORA — File Studio & Knowledge Ecosystem';
export const DEFAULT_DESCRIPTION =
  'Browser-local File & Document Studio paired with a source-verified Discover directory, practical How-To guides, Tech briefings, and evergreen Explainers.';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.png`;
export const DEFAULT_OG_IMAGE_TYPE = 'image/png';
export const DEFAULT_OG_IMAGE_WIDTH = '1200';
export const DEFAULT_OG_IMAGE_HEIGHT = '630';
export const DEFAULT_OG_IMAGE_ALT =
  'UVORA — One place. Endless possibilities. Browser-local File & Document Studio, Discover, How-To, Tech, and Explainers.';

const HOW_TO_SEO_TITLES: Readonly<Record<string, string>> = {
  'merge-and-split-pdfs-locally': 'Merge, Split & Reorder PDFs Locally · UVORA',
  'inspect-file-before-opening': 'Inspect File Type & SHA-256 Hash Safely · UVORA',
  'inspect-zip-archive-safely': 'Inspect & Extract ZIP Archives Safely · UVORA',
  'open-and-inspect-csv-safely': 'Open & Export CSV/TSV Without Errors · UVORA',
  'format-and-validate-json': 'Format, Validate & Debug JSON Files · UVORA',
  'choose-image-formats-web': 'Resize & Choose PNG, JPEG, WebP or SVG · UVORA',
  'compare-text-files-locally': 'Compare Text, Code & Config Files Locally · UVORA',
  'format-and-inspect-markdown': 'Write & Preview Markdown and HTML Safely · UVORA',
  'verify-ai-research-claims': 'Verify AI Research & Source Claims · UVORA',
  'verify-software-downloads': 'Verify Software Downloads & Installers · UVORA',
  'protect-private-files-online': 'Check If Online File Tools Upload Files · UVORA',
};

const TECH_SEO_TITLES: Readonly<Record<string, string>> = {
  'browser-local-file-tools-web-platform': 'Browser APIs for Local-First File Tools · UVORA',
  'passkeys-replacing-shared-passwords': 'Passkeys & WebAuthn: Practical Status · UVORA',
  'evaluating-ai-generated-citations-and-sources': 'Verifying AI Citations & Web Sources · UVORA',
  'why-open-document-and-pdf-standards-endure': 'Open Document Formats & Long-Term Access · UVORA',
  'rise-of-local-first-open-source-developer-utilities': 'Local-First Dev Tools Over Cloud Lock-In · UVORA',
  'india-digital-publishing-privacy-and-copyright-basics': 'India Privacy & Copyright for Publishers · UVORA',
};

const EXPLAINER_SEO_TITLES: Readonly<Record<string, string>> = {
  'local-vs-cloud-file-processing': 'Local vs Cloud File Processing Explained · UVORA',
  'what-happens-when-you-upload-a-file': 'What Happens When You Upload a File · UVORA',
  'how-ai-assistants-make-mistakes': 'How AI Assistants Make Mistakes · UVORA',
  'how-apis-work': 'How APIs, JSON, Status Codes & Auth Work · UVORA',
  'how-passkeys-work': 'How Passkeys Work Without Passwords · UVORA',
  'how-image-formats-differ': 'PNG, JPEG, WebP, AVIF & SVG Compared · UVORA',
  'how-open-source-licenses-work': 'Open-Source Licences: MIT, GPL & More · UVORA',
};

export type RobotsDirective =
  | 'index, follow'
  | 'noindex, follow'
  | 'noindex, nofollow';

export interface ResolvedRouteMetadata {
  title: string;
  description: string;
  canonicalPath: string;
  ogType: 'website' | 'article';
  ogImage: string;
  ogImageType: string;
  ogImageAlt: string;
  robots: RobotsDirective;
  indexable: boolean;
  publishedTime?: string;
  modifiedTime?: string;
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

function truncateDescription(text: string, maxLen = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 90 ? sliced.slice(0, lastSpace) : sliced).replace(/[,:;.\s-]+$/, '')}…`;
}

function buildOrganizationSchema() {
  return {
    '@type': 'Organization',
    '@id': `${SITE_ORIGIN}/#organization`,
    name: SITE_NAME,
    url: `${SITE_ORIGIN}/`,
    logo: `${SITE_ORIGIN}/pwa-512x512.png`,
    description: DEFAULT_DESCRIPTION,
  };
}

/**
 * Central, single-source-of-truth metadata resolver for all UVORA routes.
 * Enforces explicit indexing rules, canonical deduplication, unique titles/descriptions,
 * and factually grounded Schema.org JSON-LD (no fabricated ratings, reviews, or addresses).
 */
export function resolveRouteMetadata(
  pathname: string,
  search: string,
  collections: ReadonlyArray<{ id: string; name: string; description: string }> = []
): ResolvedRouteMetadata {
  const normalized = normalizePathname(pathname);
  const canonicalBase = (path: string) => `${SITE_ORIGIN}${path === '/' ? '/' : path}`;
  const baseImage = {
    ogImage: DEFAULT_OG_IMAGE,
    ogImageType: DEFAULT_OG_IMAGE_TYPE,
    ogImageAlt: DEFAULT_OG_IMAGE_ALT,
  };

  if (normalized === '/') {
    return {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      canonicalPath: '/',
      ogType: 'website',
      ...baseImage,
      robots: 'index, follow',
      indexable: true,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          buildOrganizationSchema(),
          {
            '@type': 'WebSite',
            '@id': `${SITE_ORIGIN}/#website`,
            name: SITE_NAME,
            url: `${SITE_ORIGIN}/`,
            description: DEFAULT_DESCRIPTION,
            inLanguage: 'en',
            publisher: { '@id': `${SITE_ORIGIN}/#organization` },
            potentialAction: {
              '@type': 'SearchAction',
              target: `${SITE_ORIGIN}/search?q={search_term_string}`,
              'query-input': 'required name=search_term_string',
            },
          },
          {
            '@type': 'WebApplication',
            name: SITE_NAME,
            alternateName: DEFAULT_TITLE,
            url: `${SITE_ORIGIN}/`,
            applicationCategory: 'UtilitiesApplication',
            operatingSystem: 'Any (Modern Web Browser)',
            browserRequirements: 'Requires JavaScript',
            description: DEFAULT_DESCRIPTION,
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'USD',
            },
          },
        ],
      },
    };
  }

  // Private administration routes are always non-indexable and omitted from sitemap.
  if (normalized === '/admin' || normalized.startsWith('/admin/')) {
    return {
      title: 'UVORA Admin',
      description: 'Private administration area for UVORA.',
      canonicalPath: '/admin',
      ogType: 'website',
      ...baseImage,
      robots: 'noindex, nofollow',
      indexable: false,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'UVORA Admin',
      },
    };
  }

  // Search results pages should never be indexed.
  if (normalized === '/search') {
    const q = new URLSearchParams(search).get('q')?.trim();
    return {
      title: q ? `Search: ${q.slice(0, 48)} · UVORA` : 'Search · UVORA',
      description:
        'Search across UVORA’s File Studio tools, Discover product directory, How-To guides, Tech briefings, and Explainers.',
      canonicalPath: '/search',
      ogType: 'website',
      ...baseImage,
      robots: 'noindex, follow',
      indexable: false,
      jsonLd: {
        '@context': 'https://schema.org',
        ...buildBreadcrumb([
          { name: 'Home', path: '/' },
          { name: 'Search', path: '/search' },
        ]),
      },
    };
  }

  if (normalized === '/discover') {
    return {
      title: 'Discover Software Directory · UVORA',
      description: truncateDescription(
        `Browse ${DISCOVER_TOOLS.length} source-verified digital tools and open-source projects across 10 categories with pricing notes, platforms, and honest limitations.`
      ),
      canonicalPath: '/discover',
      ogType: 'website',
      ...baseImage,
      robots: 'index, follow',
      indexable: true,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: 'UVORA Discover Software Directory',
            url: canonicalBase('/discover'),
            description: `Source-verified directory of ${DISCOVER_TOOLS.length} software products and open-source tools.`,
            isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
          },
          buildBreadcrumb([
            { name: 'Home', path: '/' },
            { name: 'Discover', path: '/discover' },
          ]),
        ],
      },
    };
  }

  if (normalized.startsWith('/discover/')) {
    const slug = normalized.replace('/discover/', '').split('/')[0];
    const tool = getDiscoverToolBySlug(slug);
    if (tool) {
      const rawDesc = `${tool.name}: ${tool.tagline} Platforms: ${tool.platforms.join(', ')}.`;
      const enrichedDesc =
        rawDesc.length < 110 ? `${rawDesc} Pricing, sources & alternatives.` : rawDesc;
      return {
        title: `${tool.name} — Profile & Alternatives · UVORA`,
        description: truncateDescription(enrichedDesc),
        canonicalPath: `/discover/${tool.slug}`,
        ogType: 'website',
        ...baseImage,
        robots: 'index, follow',
        indexable: true,
        modifiedTime: tool.lastVerifiedAt,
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
      title: 'Directory Entry Not Found · UVORA',
      description: DEFAULT_DESCRIPTION,
      canonicalPath: normalized,
      ogType: 'website',
      ...baseImage,
      robots: 'noindex, nofollow',
      indexable: false,
      jsonLd: { '@context': 'https://schema.org', ...buildBreadcrumb([{ name: 'Home', path: '/' }]) },
    };
  }

  if (normalized === '/how-to') {
    return {
      title: 'How-To Guides & Practical Tutorials · UVORA',
      description: truncateDescription(
        `${HOW_TO_GUIDES.length} original step-by-step tutorials covering file privacy, PDF workflows, CSV safety, image formats, JSON validation, and source verification.`
      ),
      canonicalPath: '/how-to',
      ogType: 'website',
      ...baseImage,
      robots: 'index, follow',
      indexable: true,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: 'UVORA How-To Guides',
            url: canonicalBase('/how-to'),
            description: 'Original step-by-step practical guides for browser-local file workflows and digital safety.',
          },
          buildBreadcrumb([
            { name: 'Home', path: '/' },
            { name: 'How-To', path: '/how-to' },
          ]),
        ],
      },
    };
  }

  if (normalized.startsWith('/how-to/')) {
    const slug = normalized.replace('/how-to/', '').split('/')[0];
    const guide = getHowToGuideBySlug(slug);
    if (guide) {
      return {
        title: HOW_TO_SEO_TITLES[guide.slug] ?? `${guide.title} · UVORA`,
        description: truncateDescription(guide.shortAnswer),
        canonicalPath: `/how-to/${guide.slug}`,
        ogType: 'article',
        ...baseImage,
        robots: 'index, follow',
        indexable: true,
        publishedTime: guide.publishedAt,
        modifiedTime: guide.reviewedAt,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'HowTo',
              name: guide.title,
              description: guide.shortAnswer,
              totalTime: `PT${guide.estimatedMinutes}M`,
              datePublished: guide.publishedAt,
              dateModified: guide.reviewedAt,
              image: DEFAULT_OG_IMAGE,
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
    return {
      title: 'Guide Not Found · UVORA',
      description: DEFAULT_DESCRIPTION,
      canonicalPath: normalized,
      ogType: 'website',
      ...baseImage,
      robots: 'noindex, nofollow',
      indexable: false,
      jsonLd: { '@context': 'https://schema.org', ...buildBreadcrumb([{ name: 'Home', path: '/' }]) },
    };
  }

  if (normalized === '/tech') {
    return {
      title: 'UVORA Tech — Curated Briefings & Analysis',
      description: truncateDescription(
        `${TECH_ARTICLES.length} source-grounded editorial briefings on web standards, file privacy, AI verification, open source, and digital publishing.`
      ),
      canonicalPath: '/tech',
      ogType: 'website',
      ...baseImage,
      robots: 'index, follow',
      indexable: true,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: 'UVORA Tech Briefings',
            url: canonicalBase('/tech'),
            description: 'Low-volume, source-grounded technology briefings separating confirmed facts from unknowns.',
          },
          buildBreadcrumb([
            { name: 'Home', path: '/' },
            { name: 'Tech', path: '/tech' },
          ]),
        ],
      },
    };
  }

  if (normalized.startsWith('/tech/')) {
    const slug = normalized.replace('/tech/', '').split('/')[0];
    const article = getTechArticleBySlug(slug);
    if (article) {
      return {
        title: TECH_SEO_TITLES[article.slug] ?? `${article.headline} · UVORA`,
        description: truncateDescription(article.dek),
        canonicalPath: `/tech/${article.slug}`,
        ogType: 'article',
        ...baseImage,
        robots: 'index, follow',
        indexable: true,
        publishedTime: article.publishedAt,
        modifiedTime: article.updatedAt ?? article.publishedAt,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              headline: article.headline,
              description: article.dek,
              image: DEFAULT_OG_IMAGE,
              datePublished: article.publishedAt,
              dateModified: article.updatedAt ?? article.publishedAt,
              author: { '@type': 'Organization', name: 'UVORA Systems & Research' },
              publisher: buildOrganizationSchema(),
              mainEntityOfPage: canonicalBase(`/tech/${article.slug}`),
              inLanguage: 'en',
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
    return {
      title: 'Briefing Not Found · UVORA',
      description: DEFAULT_DESCRIPTION,
      canonicalPath: normalized,
      ogType: 'website',
      ...baseImage,
      robots: 'noindex, nofollow',
      indexable: false,
      jsonLd: { '@context': 'https://schema.org', ...buildBreadcrumb([{ name: 'Home', path: '/' }]) },
    };
  }

  if (normalized === '/explainers' || normalized === '/explore') {
    return {
      title: 'Explainers & Research Monographs · UVORA',
      description: truncateDescription(
        `${EXPLAINER_ARTICLES.length} evergreen research guides covering browser-local processing, file uploads, AI literacy, APIs, passkeys, image formats, and open-source licences.`
      ),
      canonicalPath: '/explainers',
      ogType: 'website',
      ...baseImage,
      robots: normalized === '/explore' ? 'noindex, follow' : 'index, follow',
      indexable: normalized === '/explainers',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: 'UVORA Explainers & Research',
            url: canonicalBase('/explainers'),
            description: 'Evergreen educational guides with methodology, primary references, and explicit limitations.',
          },
          buildBreadcrumb([
            { name: 'Home', path: '/' },
            { name: 'Explainers', path: '/explainers' },
          ]),
        ],
      },
    };
  }

  if (normalized.startsWith('/explainers/')) {
    const slug = normalized.replace('/explainers/', '').split('/')[0];
    const explainer = getExplainerBySlug(slug);
    if (explainer) {
      return {
        title: EXPLAINER_SEO_TITLES[explainer.slug] ?? `${explainer.title} · UVORA`,
        description: truncateDescription(explainer.subtitle || explainer.abstract),
        canonicalPath: `/explainers/${explainer.slug}`,
        ogType: 'article',
        ...baseImage,
        robots: 'index, follow',
        indexable: true,
        publishedTime: explainer.publishedAt,
        modifiedTime: explainer.updatedAt,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              headline: explainer.title,
              description: explainer.abstract,
              image: DEFAULT_OG_IMAGE,
              datePublished: explainer.publishedAt,
              dateModified: explainer.updatedAt,
              author: { '@type': 'Organization', name: 'UVORA Systems & Research' },
              publisher: buildOrganizationSchema(),
              mainEntityOfPage: canonicalBase(`/explainers/${explainer.slug}`),
              inLanguage: 'en',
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
    return {
      title: 'Explainer Not Found · UVORA',
      description: DEFAULT_DESCRIPTION,
      canonicalPath: normalized,
      ogType: 'website',
      ...baseImage,
      robots: 'noindex, nofollow',
      indexable: false,
      jsonLd: { '@context': 'https://schema.org', ...buildBreadcrumb([{ name: 'Home', path: '/' }]) },
    };
  }

  if (normalized === '/files') {
    return {
      title: 'File & Document Studio · UVORA',
      description: truncateDescription(
        `Browser-local workspace with ${ACTIVE_FILE_STUDIO_PRODUCTS.length} tools for PDFs, documents, spreadsheets, images, ZIP archives, hashes, and structured text. Files stay in RAM.`
      ),
      canonicalPath: '/files',
      ogType: 'website',
      ...baseImage,
      robots: 'index, follow',
      indexable: true,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebApplication',
            name: 'UVORA File & Document Studio',
            url: canonicalBase('/files'),
            applicationCategory: 'UtilitiesApplication',
            operatingSystem: 'Any (Modern Web Browser)',
            description: `${ACTIVE_FILE_STUDIO_PRODUCTS.length} browser-local file and document tools running strictly inside device memory.`,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          },
          buildBreadcrumb([
            { name: 'Home', path: '/' },
            { name: 'File Studio', path: '/files' },
          ]),
        ],
      },
    };
  }

  if (normalized === '/files/tools' || normalized === '/spaces/tools') {
    return {
      title: 'All File Studio Tools Directory · UVORA',
      description: truncateDescription(
        `Browse all ${ACTIVE_FILE_STUDIO_PRODUCTS.length} browser-local File & Document Studio tools by category or file format with clear processing limits.`
      ),
      canonicalPath: '/files/tools',
      ogType: 'website',
      ...baseImage,
      robots: normalized === '/spaces/tools' ? 'noindex, follow' : 'index, follow',
      indexable: normalized === '/files/tools',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: 'UVORA File Studio Tool Directory',
            url: canonicalBase('/files/tools'),
            description: `Complete catalog of ${ACTIVE_FILE_STUDIO_PRODUCTS.length} browser-local File & Document Studio tools.`,
          },
          buildBreadcrumb([
            { name: 'Home', path: '/' },
            { name: 'File Studio', path: '/files' },
            { name: 'Tools', path: '/files/tools' },
          ]),
        ],
      },
    };
  }

  if (normalized === '/spaces') {
    return {
      title: 'Workspace Spaces Index · UVORA',
      description: 'Navigation hub for legacy UVORA workspace spaces and canonical File Studio utilities.',
      canonicalPath: '/spaces',
      ogType: 'website',
      ...baseImage,
      robots: 'noindex, follow',
      indexable: false,
      jsonLd: {
        '@context': 'https://schema.org',
        ...buildBreadcrumb([
          { name: 'Home', path: '/' },
          { name: 'Spaces', path: '/spaces' },
        ]),
      },
    };
  }

  if (normalized.startsWith('/spaces/')) {
    const segments = normalized.split('/').filter(Boolean);
    const spaceCandidate = segments[1];
    const slugCandidate = segments[2];

    if (isValidSpaceId(spaceCandidate)) {
      const space = getSectionById(spaceCandidate);
      if (slugCandidate) {
        if (spaceCandidate === 'tools') {
          const capability = getFileProductCapabilityByRoute(normalized);
          if (capability) {
            return {
              title: `${capability.title} · ${space.title} · UVORA`,
              description: truncateDescription(capability.summary),
              canonicalPath: capability.routePath,
              ogType: 'website',
              ...baseImage,
              robots: 'index, follow',
              indexable: true,
              jsonLd: {
                '@context': 'https://schema.org',
                '@graph': [
                  {
                    '@type': 'SoftwareApplication',
                    name: capability.title,
                    description: capability.summary,
                    url: canonicalBase(capability.routePath),
                    applicationCategory: 'UtilitiesApplication',
                    operatingSystem: 'Any (Modern Web Browser)',
                    browserRequirements: 'Requires JavaScript',
                    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
                  },
                  buildBreadcrumb([
                    { name: 'Home', path: '/' },
                    { name: 'File Studio', path: '/files' },
                    { name: capability.title, path: capability.routePath },
                  ]),
                ],
              },
            };
          }
        }
        const entry = getEntryBySpaceAndSlug(spaceCandidate, slugCandidate);
        if (entry) {
          return {
            title: `${entry.title} · ${space.title} · UVORA`,
            description: truncateDescription(entry.summary),
            canonicalPath: normalized,
            ogType: 'website',
            ...baseImage,
            robots: 'noindex, follow',
            indexable: false,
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
        return {
          title: `Entry Not Found · ${space.title} · UVORA`,
          description: DEFAULT_DESCRIPTION,
          canonicalPath: normalized,
          ogType: 'website',
          ...baseImage,
          robots: 'noindex, nofollow',
          indexable: false,
          jsonLd: { '@context': 'https://schema.org', ...buildBreadcrumb([{ name: 'Home', path: '/' }]) },
        };
      }
      // Legacy non-tool space indexes stay accessible but are excluded from search indexing.
      return {
        title: `${space.title} Space · UVORA`,
        description: truncateDescription(space.description),
        canonicalPath: normalized,
        ogType: 'website',
        ...baseImage,
        robots: 'noindex, follow',
        indexable: false,
        jsonLd: {
          '@context': 'https://schema.org',
          ...buildBreadcrumb([
            { name: 'Home', path: '/' },
            { name: space.title, path: normalized },
          ]),
        },
      };
    }
  }

  // Personal/local-storage utility routes are always non-indexable.
  if (normalized === '/library') {
    return {
      title: 'Saved Library · UVORA',
      description: 'Your locally saved bookmarks, custom collections, and reading history stored in this browser.',
      canonicalPath: '/library',
      ogType: 'website',
      ...baseImage,
      robots: 'noindex, nofollow',
      indexable: false,
      jsonLd: {
        '@context': 'https://schema.org',
        ...buildBreadcrumb([
          { name: 'Home', path: '/' },
          { name: 'Library', path: '/library' },
        ]),
      },
    };
  }

  if (normalized.startsWith('/library/collections/')) {
    const colId = pathname.split('/').filter(Boolean)[2];
    const found = collections.find((c) => c.id === colId);
    return {
      title: found ? `${found.name} · Library · UVORA` : 'Collection · Library · UVORA',
      description: found?.description || 'Custom local collection stored in your browser.',
      canonicalPath: normalized,
      ogType: 'website',
      ...baseImage,
      robots: 'noindex, nofollow',
      indexable: false,
      jsonLd: {
        '@context': 'https://schema.org',
        ...buildBreadcrumb([
          { name: 'Home', path: '/' },
          { name: 'Library', path: '/library' },
        ]),
      },
    };
  }

  if (normalized === '/settings' || normalized.startsWith('/settings/')) {
    return {
      title: 'Settings & Local Storage · UVORA',
      description: 'Customize UVORA appearance, accessibility, dock behavior, analytics preference, and browser storage.',
      canonicalPath: '/settings',
      ogType: 'website',
      ...baseImage,
      robots: 'noindex, nofollow',
      indexable: false,
      jsonLd: {
        '@context': 'https://schema.org',
        ...buildBreadcrumb([
          { name: 'Home', path: '/' },
          { name: 'Settings', path: '/settings' },
        ]),
      },
    };
  }

  const staticRoutes: Record<
    string,
    {
      title: string;
      description: string;
      canonicalPath?: string;
      robots: RobotsDirective;
      indexable: boolean;
    }
  > = {
    '/more': {
      title: 'All Destinations · UVORA',
      description: 'Mobile navigation hub for UVORA destinations, preferences, support tools, and policy pages.',
      robots: 'noindex, follow',
      indexable: false,
    },
    '/help': {
      title: 'Help Centre, Limits & FAQs · UVORA',
      description:
        'Searchable answers covering browser-local file privacy, supported formats, device memory limits, keyboard shortcuts, and troubleshooting.',
      robots: 'index, follow',
      indexable: true,
    },
    '/contact': {
      title: 'Contact Support, Privacy & Requests · UVORA',
      description:
        'Contact UVORA via form or uvora.contact@gmail.com for support, privacy, grievance, copyright, or partnership requests with local draft export.',
      robots: 'index, follow',
      indexable: true,
    },
    '/feedback': {
      title: 'Feedback & Bug Report Form · UVORA',
      description:
        'Report a bug, suggest a feature, or share tool and UX feedback for UVORA without transmitting files or private document data.',
      robots: 'noindex, follow',
      indexable: false,
    },
    '/whats-new': {
      title: "What's New in V1.0 — Studio & Guides · UVORA",
      description:
        'Overview of active capabilities across the 17 File & Document Studio tools, Discover, How-To guides, Tech briefings, and Explainers in UVORA V1.0.',
      robots: 'index, follow',
      indexable: true,
    },
    '/about': {
      title: 'About UVORA — Mission & Architecture',
      description:
        'Learn why UVORA pairs a browser-local File & Document Studio with source-verified software discovery, practical guides, and research explainers.',
      robots: 'index, follow',
      indexable: true,
    },
    '/privacy': {
      title: 'Privacy Policy & Local Storage · UVORA',
      description:
        'Plain-language disclosure of RAM-only file processing, storage keys, font requests, 28-day minimum post-resolution retention, and privacy requests.',
      robots: 'index, follow',
      indexable: true,
    },
    '/terms': {
      title: 'Terms of Use & Legal Notices · UVORA',
      description:
        'Usage guidelines for UVORA’s browser-local utilities, including liability limits, feedback terms, operator contact, and India governing law.',
      robots: 'index, follow',
      indexable: true,
    },
    '/legal/privacy': {
      title: 'Privacy Policy · UVORA',
      description:
        'Plain-language disclosure of RAM-only file processing, storage keys, font requests, 28-day minimum post-resolution retention, and privacy requests.',
      canonicalPath: '/privacy',
      robots: 'noindex, follow',
      indexable: false,
    },
    '/legal/terms': {
      title: 'Terms of Use · UVORA',
      description:
        'Usage guidelines for UVORA’s browser-local utilities, including liability limits, feedback terms, operator contact, and India governing law.',
      canonicalPath: '/terms',
      robots: 'noindex, follow',
      indexable: false,
    },
    '/copyright': {
      title: 'Copyright, Attribution & Takedown Policy · UVORA',
      description:
        'Original content standards, factual software naming, Section 52 context, open-source notices, and takedown requests via uvora.contact@gmail.com.',
      robots: 'index, follow',
      indexable: true,
    },
    '/editorial-policy': {
      title: 'Editorial Policy & Verification Standards · UVORA',
      description:
        'How UVORA verifies primary sources, separates facts from unknowns, prohibits fake metrics, discloses AI assistance, and logs corrections.',
      robots: 'index, follow',
      indexable: true,
    },
    '/about/editorial-policy': {
      title: 'Editorial Policy & Verification Standards · UVORA',
      description:
        'How UVORA verifies primary sources, separates facts from unknowns, prohibits fake metrics, discloses AI assistance, and logs corrections.',
      canonicalPath: '/editorial-policy',
      robots: 'noindex, follow',
      indexable: false,
    },
    '/corrections': {
      title: 'Public Corrections Log · UVORA',
      description:
        'Transparent log of factual updates, link repairs, and substantive editorial corrections across UVORA publications.',
      canonicalPath: '/editorial-policy',
      robots: 'noindex, follow',
      indexable: false,
    },
  };

  if (staticRoutes[normalized]) {
    const entry = staticRoutes[normalized];
    const targetCanonical = entry.canonicalPath ?? normalized;
    return {
      title: entry.title,
      description: truncateDescription(entry.description),
      canonicalPath: targetCanonical,
      ogType: 'website',
      ...baseImage,
      robots: entry.robots,
      indexable: entry.indexable,
      jsonLd: {
        '@context': 'https://schema.org',
        ...buildBreadcrumb([
          { name: 'Home', path: '/' },
          { name: entry.title.replace(/\s*·\s*UVORA$/, '').split(' — ')[0], path: targetCanonical },
        ]),
      },
    };
  }

  return {
    title: 'Page Not Found · UVORA',
    description: DEFAULT_DESCRIPTION,
    canonicalPath: normalized,
    ogType: 'website',
    ...baseImage,
    robots: 'noindex, nofollow',
    indexable: false,
    jsonLd: {
      '@context': 'https://schema.org',
      ...buildBreadcrumb([{ name: 'Home', path: '/' }]),
    },
  };
}
