/**
 * Pure developer encoding & cryptographic UUID utilities.
 * - UTF-8 safe Base64 encode/decode
 * - URL component encode/decode
 * - HTML entity encode/decode
 * - Web Crypto UUID v4 generator
 */

export interface TransformOutcome {
  ok: boolean;
  output?: string;
  error?: string;
}

export function encodeBase64Utf8(input: string): TransformOutcome {
  try {
    const bytes = new TextEncoder().encode(input);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const slice = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode(...slice);
    }
    if (typeof btoa === 'function') {
      return { ok: true, output: btoa(binary) };
    }
    return { ok: true, output: Buffer.from(bytes).toString('base64') };
  } catch {
    return { ok: false, error: 'Unable to encode input as Base64.' };
  }
}

export function decodeBase64Utf8(input: string): TransformOutcome {
  const cleaned = input.replace(/\s+/g, '');
  if (!cleaned) {
    return { ok: true, output: '' };
  }
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned) || cleaned.length % 4 === 1) {
    return {
      ok: false,
      error: 'Input contains invalid Base64 characters or malformed padding.',
    };
  }
  try {
    let bytes: Uint8Array;
    if (typeof atob === 'function') {
      const binary = atob(cleaned);
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
    } else {
      bytes = new Uint8Array(Buffer.from(cleaned, 'base64'));
    }
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { ok: true, output: decoded };
  } catch {
    return {
      ok: false,
      error: 'Could not decode Base64 as valid UTF-8 text.',
    };
  }
}

export function encodeUrlComponentSafe(input: string): TransformOutcome {
  try {
    return { ok: true, output: encodeURIComponent(input) };
  } catch {
    return { ok: false, error: 'Input contains unpaired Unicode surrogates.' };
  }
}

export function decodeUrlComponentSafe(input: string): TransformOutcome {
  try {
    return { ok: true, output: decodeURIComponent(input) };
  } catch {
    return {
      ok: false,
      error: 'Malformed percent-encoding sequence (e.g., incomplete %XX token).',
    };
  }
}

const HTML_ENCODE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const HTML_DECODE_MAP: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
};

export function encodeHtmlEntities(input: string): string {
  return input.replace(/[&<>"']/g, (char) => HTML_ENCODE_MAP[char] ?? char);
}

export function decodeHtmlEntities(input: string): string {
  return input.replace(
    /&(?:amp|lt|gt|quot|apos|nbsp|#39|#(\d+)|#x([0-9a-fA-F]+));/g,
    (match, dec?: string, hex?: string) => {
      if (HTML_DECODE_MAP[match]) return HTML_DECODE_MAP[match];
      const codePoint = dec ? Number.parseInt(dec, 10) : hex ? Number.parseInt(hex, 16) : NaN;
      if (Number.isInteger(codePoint) && codePoint >= 0 && codePoint <= 0x10ffff) {
        return String.fromCodePoint(codePoint);
      }
      return match;
    }
  );
}

export interface UuidBatchResult {
  ok: boolean;
  uuids: string[];
  error?: string;
}

/**
 * Generates RFC 4122 v4 UUIDs using Web Crypto (`crypto.randomUUID` or
 * `crypto.getRandomValues`). Never falls back to weak `Math.random()`.
 */
export function generateSecureUuids(
  count: number,
  uppercase = false
): UuidBatchResult {
  const safeCount = Math.min(Math.max(Math.floor(count), 1), 25);
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;

  if (!cryptoObj) {
    return {
      ok: false,
      uuids: [],
      error: 'Web Crypto API is unavailable in this environment.',
    };
  }

  const uuids: string[] = [];
  for (let i = 0; i < safeCount; i += 1) {
    let id: string;
    if (typeof cryptoObj.randomUUID === 'function') {
      id = cryptoObj.randomUUID();
    } else if (typeof cryptoObj.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      cryptoObj.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    } else {
      return {
        ok: false,
        uuids: [],
        error: 'Cryptographic random generation is unavailable in this browser.',
      };
    }
    uuids.push(uppercase ? id.toUpperCase() : id.toLowerCase());
  }

  return { ok: true, uuids };
}
