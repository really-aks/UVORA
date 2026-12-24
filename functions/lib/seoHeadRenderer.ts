/**
 * Zero-dependency HTML <head> SEO metadata renderer shared by:
 * - Build-time prerenderer (scripts/prerender-seo-html.ts)
 * - Cloudflare Pages Functions middleware (functions/_middleware.ts)
 *
 * Replaces the atomic marker block <!-- uvora-seo-start -->...<!-- uvora-seo-end -->
 * so crawlers receive exact route-specific tags with zero duplication and zero XSS risk.
 */

export const SEO_BLOCK_START = '<!-- uvora-seo-start -->';
export const SEO_BLOCK_END = '<!-- uvora-seo-end -->';

export interface SeoHeadPayload {
  title: string;
  description: string;
  canonicalUrl: string;
  robots: string;
  ogType: 'website' | 'article';
  ogImage: string;
  ogImageType: string;
  ogImageWidth: string;
  ogImageHeight: string;
  ogImageAlt: string;
  publishedTime?: string;
  modifiedTime?: string;
  jsonLd: Record<string, unknown>;
}

const SITE_ORIGIN = 'https://uvora.pages.dev';
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.png`;
const DEFAULT_OG_IMAGE_ALT =
  'UVORA — One place. Endless possibilities. Browser-local File & Document Studio, Discover, How-To, Tech, and Explainers.';
const DEFAULT_DESCRIPTION =
  'Browser-local File & Document Studio paired with a source-verified Discover directory, practical How-To guides, Tech briefings, and evergreen Explainers.';

export function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export function escapeHtmlText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data, null, 2)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

export function renderSeoHeadBlock(payload: SeoHeadPayload): string {
  const isNoIndex = /\bnoindex\b/i.test(payload.robots);
  const lines: string[] = [
    SEO_BLOCK_START,
    `    <title>${escapeHtmlText(payload.title)}</title>`,
    `    <meta name="description" content="${escapeHtmlAttr(payload.description)}" />`,
    `    <meta name="robots" content="${escapeHtmlAttr(payload.robots)}" />`,
    `    <meta property="og:title" content="${escapeHtmlAttr(payload.title)}" />`,
    `    <meta property="og:description" content="${escapeHtmlAttr(payload.description)}" />`,
    '    <meta property="og:site_name" content="UVORA" />',
    `    <meta property="og:type" content="${escapeHtmlAttr(payload.ogType)}" />`,
    '    <meta property="og:locale" content="en_US" />',
    `    <meta property="og:url" content="${escapeHtmlAttr(payload.canonicalUrl)}" />`,
    `    <meta property="og:image" content="${escapeHtmlAttr(payload.ogImage)}" />`,
    `    <meta property="og:image:type" content="${escapeHtmlAttr(payload.ogImageType)}" />`,
    `    <meta property="og:image:width" content="${escapeHtmlAttr(payload.ogImageWidth)}" />`,
    `    <meta property="og:image:height" content="${escapeHtmlAttr(payload.ogImageHeight)}" />`,
    `    <meta property="og:image:alt" content="${escapeHtmlAttr(payload.ogImageAlt)}" />`,
    '    <meta name="twitter:card" content="summary_large_image" />',
    `    <meta name="twitter:title" content="${escapeHtmlAttr(payload.title)}" />`,
    `    <meta name="twitter:description" content="${escapeHtmlAttr(payload.description)}" />`,
    `    <meta name="twitter:image" content="${escapeHtmlAttr(payload.ogImage)}" />`,
    `    <meta name="twitter:image:alt" content="${escapeHtmlAttr(payload.ogImageAlt)}" />`,
  ];

  if (payload.publishedTime) {
    lines.push(
      `    <meta property="article:published_time" content="${escapeHtmlAttr(payload.publishedTime)}" />`
    );
  }
  if (payload.modifiedTime) {
    lines.push(
      `    <meta property="article:modified_time" content="${escapeHtmlAttr(payload.modifiedTime)}" />`
    );
  }
  if (!isNoIndex) {
    lines.push(`    <link rel="canonical" href="${escapeHtmlAttr(payload.canonicalUrl)}" />`);
  }

  lines.push(
    `    <script id="uvora-jsonld" type="application/ld+json">${safeJsonLdStringify(payload.jsonLd)}</script>`,
    `    ${SEO_BLOCK_END}`
  );
  return lines.join('\n');
}

export function replaceSeoHeadBlock(html: string, payload: SeoHeadPayload): string {
  const startIdx = html.indexOf(SEO_BLOCK_START);
  const endIdx = html.indexOf(SEO_BLOCK_END);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error('HTML template is missing <!-- uvora-seo-start --> / <!-- uvora-seo-end --> markers.');
  }
  return (
    html.slice(0, startIdx) +
    renderSeoHeadBlock(payload) +
    html.slice(endIdx + SEO_BLOCK_END.length)
  );
}

export const PRERENDER_ROOT_START = '<!-- uvora-prerender-start -->';
export const PRERENDER_ROOT_END = '<!-- uvora-prerender-end -->';

export function clearPrerenderRootBlock(html: string): string {
  const startIdx = html.indexOf(PRERENDER_ROOT_START);
  const endIdx = html.indexOf(PRERENDER_ROOT_END);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    return html;
  }
  return (
    html.slice(0, startIdx) +
    html.slice(endIdx + PRERENDER_ROOT_END.length)
  );
}

export function buildNoIndexHeadPayload(
  title: string,
  description: string,
  routePath: string,
  robots: 'noindex, follow' | 'noindex, nofollow' = 'noindex, nofollow'
): SeoHeadPayload {
  const normalized = routePath.startsWith('/') ? routePath : `/${routePath}`;
  return {
    title,
    description: description || DEFAULT_DESCRIPTION,
    canonicalUrl: `${SITE_ORIGIN}${normalized}`,
    robots,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageType: 'image/png',
    ogImageWidth: '1200',
    ogImageHeight: '630',
    ogImageAlt: DEFAULT_OG_IMAGE_ALT,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${SITE_ORIGIN}/`,
        },
      ],
    },
  };
}
