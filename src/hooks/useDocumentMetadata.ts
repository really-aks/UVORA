import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useLibrary } from '../app/providers/LibraryContext';
import {
  DEFAULT_OG_IMAGE_HEIGHT,
  DEFAULT_OG_IMAGE_WIDTH,
  type ResolvedRouteMetadata,
  SITE_ORIGIN,
  resolveRouteMetadata,
} from '../lib/seo/routeMetadata';
import { classifyRouteCategory, trackEvent } from '../lib/analytics/uvoraAnalytics';

export { resolveRouteMetadata, type ResolvedRouteMetadata };

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string) {
  document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)?.remove();
}

/**
 * Synchronizes document.title, description, robots directive, OpenGraph, Twitter tags,
 * canonical URL, and safe JSON-LD structured data strictly via textContent (zero raw HTML injection).
 */
export function useDocumentMetadata() {
  const { pathname, search } = useLocation();
  const { collections } = useLibrary();

  useEffect(() => {
    const meta = resolveRouteMetadata(pathname, search, collections);
    const fullUrl = `${SITE_ORIGIN}${meta.canonicalPath}`;

    document.documentElement.lang = 'en';
    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertMeta('name', 'robots', meta.robots);

    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:type', meta.ogType);
    upsertMeta('property', 'og:url', fullUrl);
    upsertMeta('property', 'og:locale', 'en_US');
    upsertMeta('property', 'og:image', meta.ogImage);
    upsertMeta('property', 'og:image:type', meta.ogImageType);
    upsertMeta('property', 'og:image:width', DEFAULT_OG_IMAGE_WIDTH);
    upsertMeta('property', 'og:image:height', DEFAULT_OG_IMAGE_HEIGHT);
    upsertMeta('property', 'og:image:alt', meta.ogImageAlt);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);
    upsertMeta('name', 'twitter:image', meta.ogImage);
    upsertMeta('name', 'twitter:image:alt', meta.ogImageAlt);

    if (meta.publishedTime) {
      upsertMeta('property', 'article:published_time', meta.publishedTime);
    } else {
      removeMeta('property', 'article:published_time');
    }
    if (meta.modifiedTime) {
      upsertMeta('property', 'article:modified_time', meta.modifiedTime);
    } else {
      removeMeta('property', 'article:modified_time');
    }

    const isNoIndex = /\bnoindex\b/i.test(meta.robots);
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (isNoIndex) {
      canonical?.remove();
    } else {
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', fullUrl);
    }

    const scriptId = 'uvora-jsonld';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(meta.jsonLd);

    // Emits only coarse routeCategory; strict no-op unless an analytics transport is explicitly enabled.
    trackEvent('page_view', {
      routeCategory: classifyRouteCategory(meta.canonicalPath),
    });
  }, [pathname, search, collections]);
}
