/**
 * Cloudflare Pages Functions middleware.
 *
 * Responsibilities:
 * 1. Immediately bypass all /api/* routes (zero interference with API handlers or JSON 404 catch-all).
 * 2. Return genuine HTTP 404 (non-HTML) for missing static assets instead of SPA HTML fallback.
 * 3. Issue permanent HTTP 301 redirects for legacy/duplicate aliases (query string preserved before #hash).
 * 4. Serve valid SPA routes normally via context.next() (HTTP 200 with public/_headers intact).
 * 5. Return genuine HTTP 404 with the SPA HTML body + X-Robots-Tag: noindex, nofollow on unknown
 *    routes so search engines see a real 404 and users still see the custom UVORA NotFoundPage UI.
 *
 * Security headers from public/_headers are preserved; unknown /admin/* paths receive strict
 * private no-store / noindex / same-origin headers.
 */

import {
  GOOGLE_SITE_VERIFICATION_CONTENT,
  isAdminRoutePath,
  isApiPath,
  isGoogleSiteVerificationPath,
  isKnownAppRoute,
  isStaticAssetPath,
  normalizeRoutePath,
  resolveLegacyRedirect,
} from './lib/routeManifest';
import {
  buildNoIndexHeadPayload,
  clearPrerenderRootBlock,
  replaceSeoHeadBlock,
} from './lib/seoHeadRenderer';

export interface PagesMiddlewareEnv {
  ASSETS?: {
    fetch: (input: Request | URL | string) => Promise<Response>;
  };
}

export interface PagesMiddlewareContext {
  request: Request;
  env?: PagesMiddlewareEnv;
  next: () => Promise<Response>;
}

const STRIPPED_BODY_HEADERS = ['content-length', 'content-encoding', 'etag', 'last-modified'];

function copySafeHeaders(source: Headers): Headers {
  const headers = new Headers(source);
  for (const name of STRIPPED_BODY_HEADERS) {
    headers.delete(name);
  }
  return headers;
}

function buildNotFoundAssetResponse(method: string): Response {
  return new Response(method === 'HEAD' ? null : 'Not Found', {
    status: 404,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

function buildRedirectResponse(location: string): Response {
  return new Response(null, {
    status: 301,
    headers: {
      Location: location,
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function safeReplaceHead(
  html: string,
  title: string,
  description: string,
  routePath: string,
  robots: 'noindex, follow' | 'noindex, nofollow'
): string {
  try {
    return clearPrerenderRootBlock(
      replaceSeoHeadBlock(html, buildNoIndexHeadPayload(title, description, routePath, robots))
    );
  } catch {
    return html;
  }
}

export async function handlePagesMiddlewareRequest(
  context: PagesMiddlewareContext
): Promise<Response> {
  const { request } = context;
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return context.next();
  }

  // 1. Leave all /api/* routes completely untouched (handled by functions/api/*).
  if (isApiPath(url.pathname)) {
    return context.next();
  }

  // Only inspect safe navigation/retrieval methods.
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return context.next();
  }

  // 1b. Exact Google Search Console verification file: respond directly before context.next()
  // so Cloudflare Pages pretty-URL canonicalization cannot emit a 308 stripping ".html".
  if (isGoogleSiteVerificationPath(url.pathname)) {
    const headers = new Headers({
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    });
    return new Response(request.method === 'HEAD' ? null : GOOGLE_SITE_VERIFICATION_CONTENT, {
      status: 200,
      headers,
    });
  }

  // 2. Static assets: pass through, but prevent SPA HTML fallback from masking missing assets as 200.
  if (isStaticAssetPath(url.pathname)) {
    const assetRes = await context.next();
    const contentType = assetRes.headers.get('content-type') ?? '';
    if (assetRes.status === 200 && /\btext\/html\b/i.test(contentType)) {
      return buildNotFoundAssetResponse(request.method);
    }
    return assetRes;
  }

  // 3. Permanent HTTP 301 redirects for /corrections and legacy URL aliases.
  const redirectLocation = resolveLegacyRedirect(url.pathname, url.search);
  if (redirectLocation) {
    return buildRedirectResponse(redirectLocation);
  }

  // 4. Known valid SPA routes (prerendered static HTML served for all 86 canonical + static noindex routes).
  const normalized = normalizeRoutePath(url.pathname);
  if (isKnownAppRoute(url.pathname)) {
    // Dynamic private routes cannot be prerendered per-ID; rewrite head to noindex so raw HTML never leaks homepage SEO.
    const isDynamicAdmin = normalized.startsWith('/admin/submissions/');
    const isDynamicCollection = normalized.startsWith('/library/collections/');
    if (isDynamicAdmin || isDynamicCollection) {
      const res = await context.next();
      const headers = copySafeHeaders(res.headers);
      headers.set('Content-Type', 'text/html; charset=utf-8');
      headers.set('X-Robots-Tag', 'noindex, nofollow');
      if (isDynamicAdmin) {
        headers.set('Cache-Control', 'no-store, private');
        headers.set('Pragma', 'no-cache');
        headers.set('Referrer-Policy', 'same-origin');
      } else {
        headers.set('Cache-Control', 'no-store');
      }
      if (request.method === 'HEAD') {
        return new Response(null, { status: res.status, headers });
      }
      const html = await res.text();
      const patched = isDynamicAdmin
        ? safeReplaceHead(html, 'UVORA Admin', 'Private administration area for UVORA.', '/admin', 'noindex, nofollow')
        : safeReplaceHead(
            html,
            'Collection · Library · UVORA',
            'Custom local collection stored in your browser.',
            normalized,
            'noindex, nofollow'
          );
      return new Response(patched, { status: res.status, headers });
    }
    return context.next();
  }

  // 5. Unknown route: return genuine HTTP 404 with SPA HTML + noindex head so custom NotFoundPage renders.
  let shellRes: Response | null = null;
  if (context.env?.ASSETS?.fetch) {
    try {
      const candidate = await context.env.ASSETS.fetch(new Request(new URL('/index.html', url)));
      if (candidate.ok) {
        shellRes = candidate;
      }
    } catch {
      shellRes = null;
    }
  }
  if (!shellRes) {
    shellRes = await context.next();
  }

  const headers = copySafeHeaders(shellRes.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('X-Content-Type-Options', headers.get('X-Content-Type-Options') ?? 'nosniff');

  if (isAdminRoutePath(url.pathname)) {
    headers.set('Cache-Control', 'no-store, private');
    headers.set('Pragma', 'no-cache');
    headers.set('Referrer-Policy', 'same-origin');
  } else {
    headers.set('Cache-Control', 'no-store');
  }

  if (request.method === 'HEAD') {
    return new Response(null, { status: 404, headers });
  }
  const rawHtml = await shellRes.text();
  const body = safeReplaceHead(
    rawHtml,
    'Page Not Found · UVORA',
    'The requested page could not be found on UVORA.',
    normalized,
    'noindex, nofollow'
  );
  return new Response(body, { status: 404, headers });
}

export const onRequest = (context: PagesMiddlewareContext) =>
  handlePagesMiddlewareRequest(context);
