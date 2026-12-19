/**
 * Strict allowlist sanitizer for untrusted HTML and SVG previews.
 * Blocks scripts, event handlers, forms, iframes, embeds, style tags,
 * unsafe URL schemes (javascript:, vbscript:, data:), and remote resource loads.
 *
 * Designed as a pure string-to-safe-AST / safe-HTML serializer that works
 * in both browser (`DOMParser`) and non-DOM unit tests (strict fallback stripper).
 */

export interface SanitizationReport {
  safeHtml: string;
  removedElements: number;
  removedAttributes: number;
  blockedExternalUrls: number;
}

const ALLOWED_HTML_TAGS = new Set([
  'a',
  'abbr',
  'article',
  'aside',
  'b',
  'blockquote',
  'br',
  'caption',
  'cite',
  'code',
  'col',
  'colgroup',
  'dd',
  'del',
  'details',
  'dfn',
  'div',
  'dl',
  'dt',
  'em',
  'figcaption',
  'figure',
  'footer',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'i',
  'ins',
  'kbd',
  'li',
  'main',
  'mark',
  'nav',
  'ol',
  'p',
  'pre',
  'q',
  's',
  'samp',
  'section',
  'small',
  'span',
  'strong',
  'sub',
  'summary',
  'sup',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'time',
  'tr',
  'u',
  'ul',
  'var',
]);

const DROP_CONTENT_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'svg',
  'math',
  'form',
  'input',
  'button',
  'select',
  'textarea',
  'noscript',
  'template',
  'head',
  'title',
  'meta',
  'link',
  'base',
]);

const ALLOWED_HTML_ATTRS: Readonly<Record<string, ReadonlySet<string>>> = {
  a: new Set(['href', 'title']),
  th: new Set(['colspan', 'rowspan', 'scope']),
  td: new Set(['colspan', 'rowspan']),
  ol: new Set(['start', 'type']),
  time: new Set(['datetime']),
  details: new Set(['open']),
};

const ALLOWED_SVG_TAGS = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polyline',
  'polygon',
  'title',
  'desc',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
]);

const ALLOWED_SVG_ATTRS = new Set([
  'viewbox',
  'width',
  'height',
  'xmlns',
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-opacity',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'stroke-dashoffset',
  'opacity',
  'transform',
  'd',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'points',
  'offset',
  'stop-color',
  'stop-opacity',
  'id',
  'clip-rule',
  'gradientunits',
  'gradienttransform',
  'preserveaspectratio',
]);

function escapeHtmlText(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Allows only safe in-page anchors or http(s)/mailto links for display anchors.
 * Blocks javascript:, vbscript:, data:, file:, and protocol-relative URLs.
 */
export function isSafeAnchorHref(raw: string): boolean {
  const cleaned = raw.replace(/[\x00-\x20\x7f]/g, '').trim();
  if (!cleaned) return false;
  if (cleaned.startsWith('#')) return true;
  if (cleaned.startsWith('//')) return false;
  const lower = cleaned.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('file:')
  ) {
    return false;
  }
  try {
    const parsed = new URL(cleaned);
    return (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

function containsUnsafeSvgValue(attrName: string, value: string): boolean {
  const lower = value.toLowerCase().replace(/[\x00-\x20]/g, '');
  if (lower.includes('javascript:') || lower.includes('vbscript:') || lower.includes('data:')) {
    return true;
  }
  // Block external url(...) references while allowing internal #gradientId refs
  if (lower.includes('url(')) {
    const refs = Array.from(value.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi));
    for (const ref of refs) {
      const target = ref[1].trim();
      if (!target.startsWith('#')) {
        return true;
      }
    }
  }
  if (attrName === 'href' || attrName === 'xlink:href') {
    return !value.trim().startsWith('#');
  }
  return false;
}

function sanitizeHtmlFallback(raw: string): SanitizationReport {
  let removedElements = 0;
  let removedAttributes = 0;
  let out = raw;

  out = out.replace(/<!--[\s\S]*?-->/g, '');
  out = out.replace(
    /<(script|style|iframe|object|embed|applet|svg|math|form|noscript|template)[^>]*>[\s\S]*?<\/\1>/gi,
    () => {
      removedElements += 1;
      return '';
    }
  );
  out = out.replace(/<(script|style|iframe|object|embed|applet|meta|link|base|input|button)[^>]*\/?>/gi, () => {
    removedElements += 1;
    return '';
  });
  out = out.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, () => {
    removedAttributes += 1;
    return '';
  });
  // Escape remaining raw HTML tags safely in non-DOM fallback environments
  return {
    safeHtml: escapeHtmlText(out.replace(/<[^>]+>/g, '')),
    removedElements,
    removedAttributes,
    blockedExternalUrls: 0,
  };
}

/**
 * Sanitizes untrusted HTML using DOMParser in browser environments.
 * Never loads external resources, never executes scripts, and returns a
 * safe HTML fragment with `rel="noopener noreferrer"` on external anchors.
 */
export function sanitizeUntrustedHtml(rawHtml: string): SanitizationReport {
  if (!rawHtml.trim()) {
    return { safeHtml: '', removedElements: 0, removedAttributes: 0, blockedExternalUrls: 0 };
  }

  if (typeof DOMParser === 'undefined') {
    return sanitizeHtmlFallback(rawHtml);
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  let removedElements = 0;
  let removedAttributes = 0;
  let blockedExternalUrls = 0;

  function serializeNode(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeHtmlText(node.textContent ?? '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }

    const el = node as Element;
    const tag = el.tagName.toLowerCase();

    if (DROP_CONTENT_TAGS.has(tag)) {
      removedElements += 1;
      return '';
    }

    if (tag === 'img') {
      // Block remote images and active image loads in untrusted HTML previews
      removedElements += 1;
      const src = el.getAttribute('src') ?? '';
      if (/^(https?:|\/\/|data:)/i.test(src.trim())) {
        blockedExternalUrls += 1;
      }
      const alt = el.getAttribute('alt')?.trim();
      return alt ? `[Image omitted: ${escapeHtmlText(alt)}]` : '';
    }

    const inner = Array.from(el.childNodes).map(serializeNode).join('');

    if (!ALLOWED_HTML_TAGS.has(tag)) {
      removedElements += 1;
      return inner;
    }

    const allowedAttrs = ALLOWED_HTML_ATTRS[tag];
    const serializedAttrs: string[] = [];

    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'style' || name === 'srcdoc' || name === 'formaction') {
        removedAttributes += 1;
        continue;
      }
      if (!allowedAttrs || !allowedAttrs.has(name)) {
        removedAttributes += 1;
        continue;
      }
      if (name === 'href') {
        if (!isSafeAnchorHref(attr.value)) {
          blockedExternalUrls += 1;
          removedAttributes += 1;
          continue;
        }
        serializedAttrs.push(`href="${escapeHtmlAttr(attr.value.trim())}"`);
        serializedAttrs.push('rel="noopener noreferrer nofollow"');
        serializedAttrs.push('target="_blank"');
        continue;
      }
      if (name === 'colspan' || name === 'rowspan' || name === 'start') {
        const parsed = Number.parseInt(attr.value, 10);
        if (!Number.isFinite(parsed) || parsed < 1 || parsed > 100) {
          removedAttributes += 1;
          continue;
        }
        serializedAttrs.push(`${name}="${parsed}"`);
        continue;
      }
      serializedAttrs.push(`${name}="${escapeHtmlAttr(attr.value)}"`);
    }

    const attrStr = serializedAttrs.length > 0 ? ` ${serializedAttrs.join(' ')}` : '';
    if (tag === 'br' || tag === 'hr' || tag === 'col') {
      return `<${tag}${attrStr} />`;
    }
    return `<${tag}${attrStr}>${inner}</${tag}>`;
  }

  const body = doc.body;
  const safeHtml = body ? Array.from(body.childNodes).map(serializeNode).join('') : '';

  return { safeHtml, removedElements, removedAttributes, blockedExternalUrls };
}

/**
 * Strictly sanitizes an SVG string for static display via `<img>` Blob URL.
 * Rejects DOCTYPE/ENTITY declarations, strips scripts, foreignObject, event
 * handlers, style tags, animations, and all external references.
 */
export function sanitizeUntrustedSvg(rawSvg: string): SanitizationReport {
  if (!rawSvg.trim()) {
    return { safeHtml: '', removedElements: 0, removedAttributes: 0, blockedExternalUrls: 0 };
  }

  // Reject entity expansion / DTD declarations outright
  if (/<!\s*(DOCTYPE|ENTITY)/i.test(rawSvg)) {
    throw new Error('SVG contains DTD or ENTITY declarations, which are blocked for safety.');
  }

  if (typeof DOMParser === 'undefined') {
    const stripped = rawSvg
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    return {
      safeHtml: stripped,
      removedElements: stripped === rawSvg ? 0 : 1,
      removedAttributes: 0,
      blockedExternalUrls: 0,
    };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
  const parseErr = doc.querySelector('parsererror');
  if (parseErr) {
    throw new Error('Malformed SVG XML syntax. Unable to parse safely.');
  }

  const root = doc.documentElement;
  if (!root || root.tagName.toLowerCase() !== 'svg') {
    throw new Error('File does not contain a valid root <svg> element.');
  }

  let removedElements = 0;
  let removedAttributes = 0;
  let blockedExternalUrls = 0;

  function serializeSvgNode(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeHtmlText(node.textContent ?? '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';

    const el = node as Element;
    const tag = el.tagName.toLowerCase();

    if (!ALLOWED_SVG_TAGS.has(tag)) {
      removedElements += 1;
      return '';
    }

    const attrs: string[] = [];
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'style') {
        removedAttributes += 1;
        continue;
      }
      if (!ALLOWED_SVG_ATTRS.has(name)) {
        removedAttributes += 1;
        continue;
      }
      if (containsUnsafeSvgValue(name, attr.value)) {
        blockedExternalUrls += 1;
        removedAttributes += 1;
        continue;
      }
      // Preserve canonical camelCase for SVG attributes that require it
      const outName =
        name === 'viewbox'
          ? 'viewBox'
          : name === 'gradientunits'
            ? 'gradientUnits'
            : name === 'gradienttransform'
              ? 'gradientTransform'
              : name === 'preserveaspectratio'
                ? 'preserveAspectRatio'
                : name;
      attrs.push(`${outName}="${escapeHtmlAttr(attr.value)}"`);
    }

    if (tag === 'svg' && !el.hasAttribute('xmlns')) {
      attrs.push('xmlns="http://www.w3.org/2000/svg"');
    }

    const inner = Array.from(el.childNodes).map(serializeSvgNode).join('');
    const attrStr = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
    return `<${tag}${attrStr}>${inner}</${tag}>`;
  }

  return {
    safeHtml: serializeSvgNode(root),
    removedElements,
    removedAttributes,
    blockedExternalUrls,
  };
}
