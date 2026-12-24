/**
 * Build-time semantic HTML content generator for UVORA's 86 canonical indexable routes.
 *
 * Every heading, eyebrow, and introductory paragraph is sourced directly from the live
 * application registries or exact literal strings from the matching React page component.
 * No invented marketing copy, no hidden SEO text, and all text/attributes are escaped
 * with escapeHtmlText / escapeHtmlAttr before injection into <div id="root">.
 *
 * React's createRoot() cleanly replaces these children on mount with zero hydration risk.
 */

import {
  DISCOVER_CATEGORIES,
  DISCOVER_TOOLS,
  EXPLAINER_ARTICLES,
  HOW_TO_GUIDES,
  TECH_ARTICLES,
  getDiscoverToolBySlug,
  getExplainerBySlug,
  getHowToGuideBySlug,
  getTechArticleBySlug,
} from '../src/data/knowledge';
import {
  ACTIVE_FILE_STUDIO_PRODUCTS,
  FILE_STUDIO_CATEGORIES,
  getFileProductCapabilityByRoute,
} from '../src/lib/files/core/capabilityRegistry';
import {
  PRERENDER_ROOT_END,
  PRERENDER_ROOT_START,
  escapeHtmlAttr,
  escapeHtmlText,
} from '../functions/lib/seoHeadRenderer';

export { PRERENDER_ROOT_END, PRERENDER_ROOT_START };

interface SemanticLink {
  href: string;
  label: string;
}

interface SemanticRouteContent {
  eyebrow?: string;
  h1: string;
  lead: string;
  extraParagraph?: string;
  links?: readonly SemanticLink[];
}

const STATIC_CANONICAL_CONTENT: Readonly<Record<string, SemanticRouteContent>> = {
  '/': {
    eyebrow: 'Browser-local digital ecosystem · Zero file uploads · No account required',
    h1: 'One place for everyday files, verified software, and clear tech reading.',
    lead: 'Work on PDFs, spreadsheets, images, and archives directly in browser memory — then explore independent guides, directory profiles, and primary-source briefings.',
    links: [
      { href: '/files', label: `${ACTIVE_FILE_STUDIO_PRODUCTS.length} File Studio tools (${FILE_STUDIO_CATEGORIES.length} categories · local RAM)` },
      { href: '/discover', label: `${DISCOVER_TOOLS.length} Verified software` },
      { href: '/how-to', label: `${HOW_TO_GUIDES.length} How-To manuals` },
      { href: '/tech', label: `${TECH_ARTICLES.length} Tech briefings` },
      { href: '/explainers', label: `${EXPLAINER_ARTICLES.length} Explainers` },
    ],
  },
  '/files': {
    h1: 'Local File Workspace',
    lead: `${ACTIVE_FILE_STUDIO_PRODUCTS.length} verified browser utilities across PDFs, spreadsheets, documents, images, ZIP archives, and structured text. Every byte remains inside your tab.`,
    links: [
      { href: '/files/tools', label: 'Tool & Format Directory' },
      ...ACTIVE_FILE_STUDIO_PRODUCTS.slice(0, 8).map((p) => ({
        href: p.routePath,
        label: p.title,
      })),
    ],
  },
  '/files/tools': {
    h1: 'Tool & Format Directory',
    lead: `${ACTIVE_FILE_STUDIO_PRODUCTS.length} verified browser utilities across PDFs, spreadsheets, documents, images, ZIP archives, and structured text. Every byte remains inside your tab.`,
    links: ACTIVE_FILE_STUDIO_PRODUCTS.map((p) => ({
      href: p.routePath,
      label: p.title,
    })),
  },
  '/discover': {
    h1: 'Independent Digital Product Directory',
    lead: `${DISCOVER_TOOLS.length} real software tools across ${DISCOVER_CATEGORIES.length} categories with official links, honest limitations, and transparent pricing.`,
    links: [
      { href: '/', label: 'Home' },
      { href: '/how-to', label: 'How-To guides' },
      { href: '/tech', label: 'Tech briefings' },
      { href: '/explainers', label: 'Explainers' },
    ],
  },
  '/how-to': {
    h1: 'Step-by-step guides for real file, web, and software tasks.',
    lead: 'Direct answers first, followed by actionable checklists, privacy notes, and troubleshooting — connected straight to UVORA’s local File Studio tools.',
    links: [
      { href: '/', label: 'Home' },
      { href: '/files', label: 'File Studio' },
      { href: '/discover', label: 'Discover directory' },
      { href: '/explainers', label: 'Explainers' },
    ],
  },
  '/tech': {
    h1: 'Signal over noise in software, standards, and privacy.',
    lead: 'Source-linked briefings separating confirmed facts from open questions. No recycled press releases or simulated live tickers.',
    links: [
      { href: '/', label: 'Home' },
      { href: '/explainers', label: 'Explainers' },
      { href: '/editorial-policy', label: 'Editorial Policy' },
    ],
  },
  '/explainers': {
    h1: 'Foundational concepts, explained clearly.',
    lead: 'Calm, structured reference monographs covering browser privacy, AI literacy, open standards, media formats, and software licences — complete with margin glossaries and primary citations.',
    links: [
      { href: '/', label: 'Home' },
      { href: '/tech', label: 'Tech briefings' },
      { href: '/how-to', label: 'How-To guides' },
    ],
  },
  '/about': {
    h1: 'One place. Endless possibilities.',
    lead: 'UVORA (pronounced Yoo-VOR-ah) is a calm, browser-local platform built to handle everyday file workflows and independent software research without accounts, tracking, or unnecessary uploads.',
    links: [
      { href: '/files', label: 'File Studio' },
      { href: '/editorial-policy', label: 'Editorial Policy' },
      { href: '/privacy', label: 'Privacy Policy' },
      { href: '/contact', label: 'Contact UVORA' },
    ],
  },
  '/help': {
    h1: 'Help & Troubleshooting',
    lead: 'Practical answers on supported formats, browser-local processing, device limits, file safety, and downloads.',
    links: [
      { href: '/files', label: 'File Studio' },
      { href: '/contact', label: 'Contact UVORA' },
      { href: '/privacy', label: 'Privacy Policy' },
    ],
  },
  '/contact': {
    h1: 'Contact UVORA',
    lead: 'Send a general enquiry, technical support question, partnership message, copyright concern, or privacy request. Submitted securely via /api/contact to UVORA’s private inbox when database storage is enabled.',
    links: [
      { href: '/privacy', label: 'Privacy Policy' },
      { href: '/copyright', label: 'Copyright Policy' },
      { href: '/help', label: 'Help & Troubleshooting' },
    ],
  },
  '/whats-new': {
    h1: 'What’s Built in UVORA V1.0',
    lead: 'An honest overview of the active capabilities currently shipped in UVORA V1.0.',
    links: [
      { href: '/files', label: 'File Studio' },
      { href: '/discover', label: 'Discover directory' },
      { href: '/about', label: 'About UVORA' },
    ],
  },
  '/privacy': {
    h1: 'Privacy Policy',
    lead: 'Plain-language description of how UVORA V1.0 handles files, browser storage, and external font requests.',
    extraParagraph:
      'UVORA is operated independently under the public name UVORA (“the Operator”) and applies the laws of India, subject to legally required jurisdictional exceptions.',
    links: [
      { href: '/terms', label: 'Terms of Use' },
      { href: '/copyright', label: 'Copyright Policy' },
      { href: '/contact', label: 'Contact UVORA' },
    ],
  },
  '/terms': {
    h1: 'Terms of Use',
    lead: 'Usage guidelines for UVORA V1.0 and File & Document Studio.',
    extraParagraph:
      'Effective December 23, 2026. These plain-language terms describe usage expectations for UVORA and should be read alongside the Privacy Policy and Copyright Policy.',
    links: [
      { href: '/privacy', label: 'Privacy Policy' },
      { href: '/copyright', label: 'Copyright Policy' },
      { href: '/contact', label: 'Contact UVORA' },
    ],
  },
  '/copyright': {
    h1: 'Copyright, Attribution & Takedown Policy',
    lead: 'How UVORA creates original content, references third-party software factually, handles attributions, and responds to rights-holder requests.',
    links: [
      { href: '/editorial-policy', label: 'Editorial Policy' },
      { href: '/privacy', label: 'Privacy Policy' },
      { href: '/contact', label: 'Contact UVORA' },
    ],
  },
  '/editorial-policy': {
    h1: 'Editorial Policy, Verification & Corrections',
    lead: 'How UVORA researches, labels, verifies, and corrects entries across Discover, How-To, Tech, and Explainers.',
    links: [
      { href: '/discover', label: 'Discover directory' },
      { href: '/tech', label: 'Tech briefings' },
      { href: '/copyright', label: 'Copyright Policy' },
    ],
  },
};

export function resolveSemanticRouteContent(routePath: string): SemanticRouteContent | null {
  const staticEntry = STATIC_CANONICAL_CONTENT[routePath];
  if (staticEntry) return staticEntry;

  if (routePath.startsWith('/spaces/tools/')) {
    const cap = getFileProductCapabilityByRoute(routePath);
    if (cap) {
      return {
        eyebrow: 'File & Document Studio · Browser-local',
        h1: cap.title,
        lead: cap.summary,
        links: [
          { href: '/files', label: 'Local File Workspace' },
          { href: '/files/tools', label: 'All File Studio tools' },
        ],
      };
    }
  }

  if (routePath.startsWith('/discover/')) {
    const slug = routePath.slice('/discover/'.length);
    const tool = getDiscoverToolBySlug(slug);
    if (tool) {
      return {
        eyebrow: `Discover · By ${tool.company}`,
        h1: tool.name,
        lead: tool.tagline,
        links: [
          { href: '/discover', label: 'Back to Discover directory' },
          { href: '/editorial-policy', label: 'Editorial Policy' },
        ],
      };
    }
  }

  if (routePath.startsWith('/how-to/')) {
    const slug = routePath.slice('/how-to/'.length);
    const guide = getHowToGuideBySlug(slug);
    if (guide) {
      return {
        eyebrow: 'How-To Guide',
        h1: guide.title,
        lead: guide.shortAnswer,
        links: [
          { href: '/how-to', label: 'Back to How-To Library' },
          { href: '/files', label: 'File Studio' },
        ],
      };
    }
  }

  if (routePath.startsWith('/tech/')) {
    const slug = routePath.slice('/tech/'.length);
    const article = getTechArticleBySlug(slug);
    if (article) {
      return {
        eyebrow: 'UVORA Tech Briefing',
        h1: article.headline,
        lead: article.dek,
        links: [
          { href: '/tech', label: 'Back to UVORA Tech' },
          { href: '/editorial-policy', label: 'Editorial Policy' },
        ],
      };
    }
  }

  if (routePath.startsWith('/explainers/')) {
    const slug = routePath.slice('/explainers/'.length);
    const explainer = getExplainerBySlug(slug);
    if (explainer) {
      return {
        eyebrow: 'Evergreen Explainer',
        h1: explainer.title,
        lead: explainer.subtitle,
        links: [
          { href: '/explainers', label: 'Back to Explainers' },
          { href: '/tech', label: 'UVORA Tech' },
        ],
      };
    }
  }

  return null;
}

export function renderSemanticRootHtml(content: SemanticRouteContent): string {
  const parts: string[] = [
    PRERENDER_ROOT_START,
    '<main class="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-12 pb-16 space-y-6">',
  ];

  if (content.eyebrow) {
    parts.push(
      `  <p class="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">${escapeHtmlText(content.eyebrow)}</p>`
    );
  }

  parts.push(
    `  <h1 class="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#141821] dark:text-[#F2F4F7] leading-tight">${escapeHtmlText(content.h1)}</h1>`,
    `  <p class="text-base text-[#4C5565] dark:text-[#C5CDD9] leading-relaxed max-w-2xl">${escapeHtmlText(content.lead)}</p>`
  );

  if (content.extraParagraph) {
    parts.push(
      `  <p class="text-sm text-[#586071] dark:text-[#9AA5B6] leading-relaxed max-w-2xl">${escapeHtmlText(content.extraParagraph)}</p>`
    );
  }

  if (content.links && content.links.length > 0) {
    parts.push('  <nav aria-label="Primary links" class="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-sm">');
    for (const link of content.links) {
      parts.push(
        `    <a href="${escapeHtmlAttr(link.href)}" class="text-[#0F766E] dark:text-[#2DD4BF] hover:underline">${escapeHtmlText(link.label)}</a>`
      );
    }
    parts.push('  </nav>');
  }

  parts.push('</main>', PRERENDER_ROOT_END);
  return parts.join('\n');
}

export function injectSemanticRootHtml(html: string, content: SemanticRouteContent): string {
  const emptyRoot = '<div id="root"></div>';
  const idx = html.indexOf(emptyRoot);
  if (idx === -1) {
    throw new Error('HTML template is missing empty <div id="root"></div> mount node.');
  }
  return (
    html.slice(0, idx) +
    `<div id="root">\n${renderSemanticRootHtml(content)}\n    </div>` +
    html.slice(idx + emptyRoot.length)
  );
}
