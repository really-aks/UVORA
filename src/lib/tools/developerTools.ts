/**
 * Pure developer encoding, JWT inspection, hex/binary conversion, hashing & UUID utilities.
 * - UTF-8 safe Base64 & Base64URL encode/decode
 * - URL component encode/decode
 * - HTML entity encode/decode
 * - Hexadecimal & Binary UTF-8 encode/decode
 * - JWT Header/Payload inspector with exp/iat claim formatting (no signature verification claim)
 * - Web Crypto SHA-1, SHA-256, SHA-384, SHA-512 hashing + Checksum verifier
 * - Web Crypto UUID v4 generator
 */

export interface TransformOutcome {
  ok: boolean;
  output?: string;
  error?: string;
}

export function encodeBase64Utf8(input: string, urlSafe = false): TransformOutcome {
  try {
    const bytes = new TextEncoder().encode(input);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const slice = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode(...slice);
    }
    let b64 =
      typeof btoa === 'function'
        ? btoa(binary)
        : Buffer.from(bytes).toString('base64');
    if (urlSafe) {
      b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    }
    return { ok: true, output: b64 };
  } catch {
    return { ok: false, error: 'Unable to encode input as Base64.' };
  }
}

export function decodeBase64Utf8(input: string): TransformOutcome {
  let cleaned = input.replace(/\s+/g, '');
  if (!cleaned) {
    return { ok: true, output: '' };
  }
  // Automatically accept Base64URL as well as standard Base64
  cleaned = cleaned.replace(/-/g, '+').replace(/_/g, '/');
  if (cleaned.length % 4 === 2) cleaned += '==';
  else if (cleaned.length % 4 === 3) cleaned += '=';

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

export function encodeHexUtf8(input: string): TransformOutcome {
  const bytes = new TextEncoder().encode(input);
  return {
    ok: true,
    output: Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(' '),
  };
}

export function decodeHexUtf8(input: string): TransformOutcome {
  const cleaned = input.replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '');
  if (!cleaned) return { ok: true, output: '' };
  if (cleaned.length % 2 !== 0) {
    return { ok: false, error: 'Hex input must contain an even number of hexadecimal characters.' };
  }
  try {
    const bytes = new Uint8Array(cleaned.length / 2);
    for (let i = 0; i < cleaned.length; i += 2) {
      bytes[i / 2] = Number.parseInt(cleaned.slice(i, i + 2), 16);
    }
    return { ok: true, output: new TextDecoder('utf-8', { fatal: true }).decode(bytes) };
  } catch {
    return { ok: false, error: 'Hex bytes could not be decoded as valid UTF-8 text.' };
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

export interface DecodedJwtResult {
  ok: true;
  headerJson: string;
  payloadJson: string;
  signaturePart: string;
  algorithm: string;
  issuedAt?: string;
  expiresAt?: string;
  isExpired?: boolean;
}

/**
 * Inspects a JSON Web Token locally without sending tokens to any server.
 * Note: Decodes header & payload only; does not verify cryptographic signatures without secret keys.
 */
export function inspectJwtToken(
  token: string,
  nowMs = Date.now()
): DecodedJwtResult | { ok: false; error: string } {
  const cleaned = token.trim().replace(/^Bearer\s+/i, '');
  if (!cleaned) {
    return { ok: false, error: 'Paste a JWT string (header.payload.signature) to inspect.' };
  }
  const parts = cleaned.split('.');
  if (parts.length < 2 || parts.length > 3) {
    return {
      ok: false,
      error: 'A valid JWT has 3 dot-separated segments (header.payload.signature).',
    };
  }
  const headerDec = decodeBase64Utf8(parts[0]);
  const payloadDec = decodeBase64Utf8(parts[1]);
  if (!headerDec.ok || !headerDec.output || !payloadDec.ok || !payloadDec.output) {
    return { ok: false, error: 'Could not Base64URL-decode JWT header or payload.' };
  }
  try {
    const headerObj = JSON.parse(headerDec.output) as Record<string, unknown>;
    const payloadObj = JSON.parse(payloadDec.output) as Record<string, unknown>;

    const iat = typeof payloadObj.iat === 'number' ? new Date(payloadObj.iat * 1000) : null;
    const exp = typeof payloadObj.exp === 'number' ? new Date(payloadObj.exp * 1000) : null;

    return {
      ok: true,
      headerJson: JSON.stringify(headerObj, null, 2),
      payloadJson: JSON.stringify(payloadObj, null, 2),
      signaturePart: parts[2] ?? '',
      algorithm: typeof headerObj.alg === 'string' ? headerObj.alg : 'unknown',
      issuedAt: iat && !Number.isNaN(iat.getTime()) ? iat.toISOString() : undefined,
      expiresAt: exp && !Number.isNaN(exp.getTime()) ? exp.toISOString() : undefined,
      isExpired: exp && !Number.isNaN(exp.getTime()) ? exp.getTime() < nowMs : undefined,
    };
  } catch {
    return { ok: false, error: 'JWT header or payload did not contain valid JSON.' };
  }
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

export type SupportedHashAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';

export async function computeShaDigest(
  input: string,
  algorithm: SupportedHashAlgorithm = 'SHA-256'
): Promise<TransformOutcome> {
  const subtle = typeof globalThis !== 'undefined' ? globalThis.crypto?.subtle : undefined;
  if (!subtle) {
    return {
      ok: false,
      error: 'Web Crypto SubtleCrypto is unavailable in this environment (requires HTTPS or localhost).',
    };
  }
  try {
    const bytes = new TextEncoder().encode(input);
    const digest = await subtle.digest(algorithm, bytes);
    const hex = Array.from(new Uint8Array(digest), (b) =>
      b.toString(16).padStart(2, '0')
    ).join('');
    return { ok: true, output: hex };
  } catch {
    return {
      ok: false,
      error: `Unable to compute ${algorithm} hash in this browser.`,
    };
  }
}
