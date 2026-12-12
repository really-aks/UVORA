/**
 * Cryptographically secure local password & passphrase generator powered by Web Crypto.
 * Never falls back to predictable Math.random().
 */

export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}

export interface PassphraseOptions {
  wordCount: number;
  separator: '-' | '_' | '.' | ' ';
  capitalize: boolean;
  includeNumber: boolean;
}

export interface StrengthAssessment {
  entropyBits: number;
  label: 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  tone: 'red' | 'amber' | 'blue' | 'emerald';
}

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{}|;:,.<>?';
const AMBIGUOUS = new Set(['0', 'O', 'o', '1', 'l', 'I', '|']);

export const PASSPHRASE_WORDS: readonly string[] = [
  'amber', 'anchor', 'apricot', 'arcade', 'atlas', 'aurora', 'autumn', 'bamboo',
  'banner', 'basalt', 'beacon', 'breeze', 'bridge', 'brook', 'cabin', 'canyon',
  'canvas', 'caravan', 'cedar', 'chalice', 'cipher', 'citadel', 'clover', 'cobalt',
  'comet', 'compass', 'copper', 'coral', 'crater', 'crimson', 'crystal', 'current',
  'cypress', 'dawn', 'delta', 'desert', 'dolphin', 'drift', 'dune', 'echo',
  'eclipse', 'ember', 'emerald', 'equinox', 'falcon', 'fathom', 'feather', 'fern',
  'fjord', 'flint', 'forest', 'fossil', 'foundry', 'frost', 'galaxy', 'garnet',
  'geyser', 'glacier', 'glade', 'granite', 'grove', 'harbor', 'harvest', 'haven',
  'hazel', 'hearth', 'helix', 'horizon', 'indigo', 'inlet', 'island', 'ivory',
  'jasper', 'juniper', 'kelp', 'kestrel', 'kindle', 'lagoon', 'lantern', 'larch',
  'lattice', 'laurel', 'lichen', 'linden', 'lumen', 'meadow', 'marble', 'marsh',
  'meridian', 'mesa', 'meteor', 'mineral', 'mist', 'monolith', 'mosaic', 'moss',
  'nebula', 'nectar', 'nickel', 'nimbus', 'north', 'oak', 'oasis', 'obsidian',
  'ochre', 'olive', 'onyx', 'opal', 'orbit', 'orchard', 'osprey', 'otter',
  'paddock', 'pebble', 'pelican', 'pendulum', 'peony', 'peridot', 'petal', 'phoenix',
  'pine', 'pioneer', 'plume', 'polar', 'poplar', 'prairie', 'prism', 'pulsar',
  'quartz', 'quiver', 'radiant', 'rain', 'ravine', 'redwood', 'reef', 'ridge',
  'ripple', 'river', 'saffron', 'saguaro', 'salmon', 'sapphire', 'savanna', 'scarlet',
  'sequoia', 'shale', 'shelter', 'sierra', 'silver', 'slate', 'solstice', 'sparrow',
  'spruce', 'starling', 'summit', 'sundial', 'sylvan', 'tamarack', 'terrace', 'thistle',
  'thunder', 'timber', 'topaz', 'torrent', 'tundra', 'umber', 'valley', 'velvet',
  'verdant', 'vermilion', 'vessel', 'violet', 'voyager', 'walnut', 'waterfall', 'willow',
  'winter', 'wren', 'yarrow', 'zenith', 'zephyr', 'zircon',
];

function getSecureRandomIndex(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi || typeof cryptoApi.getRandomValues !== 'function') {
    throw new Error('Web Crypto API is unavailable in this browser environment.');
  }
  const limit = Math.floor(0x1_0000_0000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  let value = 0;
  do {
    cryptoApi.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % maxExclusive;
}

function filterAmbiguous(chars: string, exclude: boolean): string {
  if (!exclude) return chars;
  return Array.from(chars)
    .filter((c) => !AMBIGUOUS.has(c))
    .join('');
}

export function assessEntropyBits(entropyBits: number): StrengthAssessment {
  const rounded = Math.round(entropyBits * 10) / 10;
  if (rounded < 45) return { entropyBits: rounded, label: 'Weak', tone: 'red' };
  if (rounded < 65) return { entropyBits: rounded, label: 'Fair', tone: 'amber' };
  if (rounded < 95) return { entropyBits: rounded, label: 'Strong', tone: 'blue' };
  return { entropyBits: rounded, label: 'Very Strong', tone: 'emerald' };
}

export function generateSecurePassword(
  options: PasswordOptions
): { ok: true; value: string; assessment: StrengthAssessment } | { ok: false; error: string } {
  const length = Math.max(8, Math.min(64, Math.floor(options.length)));
  const activeSets: string[] = [];

  if (options.uppercase) activeSets.push(filterAmbiguous(UPPER, options.excludeAmbiguous));
  if (options.lowercase) activeSets.push(filterAmbiguous(LOWER, options.excludeAmbiguous));
  if (options.digits) activeSets.push(filterAmbiguous(DIGITS, options.excludeAmbiguous));
  if (options.symbols) activeSets.push(filterAmbiguous(SYMBOLS, options.excludeAmbiguous));

  const nonEmptySets = activeSets.filter((s) => s.length > 0);
  if (nonEmptySets.length === 0) {
    return { ok: false, error: 'Select at least one character group.' };
  }

  const combinedPool = nonEmptySets.join('');
  try {
    const chars: string[] = [];
    // Guarantee at least one character from each enabled group
    for (const group of nonEmptySets) {
      chars.push(group[getSecureRandomIndex(group.length)]);
    }
    while (chars.length < length) {
      chars.push(combinedPool[getSecureRandomIndex(combinedPool.length)]);
    }
    // Cryptographic Fisher-Yates shuffle
    for (let i = chars.length - 1; i > 0; i -= 1) {
      const j = getSecureRandomIndex(i + 1);
      const tmp = chars[i];
      chars[i] = chars[j];
      chars[j] = tmp;
    }

    const entropyBits = length * Math.log2(combinedPool.length);
    return {
      ok: true,
      value: chars.join(''),
      assessment: assessEntropyBits(entropyBits),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to generate cryptographic password.',
    };
  }
}

export function generateSecurePassphrase(
  options: PassphraseOptions
): { ok: true; value: string; assessment: StrengthAssessment } | { ok: false; error: string } {
  const wordCount = Math.max(3, Math.min(8, Math.floor(options.wordCount)));
  try {
    const words: string[] = [];
    for (let i = 0; i < wordCount; i += 1) {
      const raw = PASSPHRASE_WORDS[getSecureRandomIndex(PASSPHRASE_WORDS.length)];
      words.push(options.capitalize ? raw[0].toUpperCase() + raw.slice(1) : raw);
    }

    let extraEntropy = 0;
    if (options.includeNumber) {
      const num = getSecureRandomIndex(900) + 100; // 100..999
      const targetIdx = getSecureRandomIndex(words.length);
      words[targetIdx] = `${words[targetIdx]}${num}`;
      extraEntropy = Math.log2(900 * words.length);
    }

    const entropyBits = wordCount * Math.log2(PASSPHRASE_WORDS.length) + extraEntropy;
    return {
      ok: true,
      value: words.join(options.separator),
      assessment: assessEntropyBits(entropyBits),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to generate cryptographic passphrase.',
    };
  }
}

export function generateSecurePin(
  rawLength: number
): { ok: true; value: string; assessment: StrengthAssessment } | { ok: false; error: string } {
  const length = Math.max(4, Math.min(12, Math.floor(rawLength)));
  try {
    const digits: string[] = [];
    for (let i = 0; i < length; i += 1) {
      digits.push(String(getSecureRandomIndex(10)));
    }
    const entropyBits = length * Math.log2(10);
    return {
      ok: true,
      value: digits.join(''),
      assessment: assessEntropyBits(entropyBits),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to generate cryptographic PIN.',
    };
  }
}

export interface PasswordAuditReport {
  length: number;
  hasLower: boolean;
  hasUpper: boolean;
  hasDigits: boolean;
  hasSymbols: boolean;
  poolSize: number;
  assessment: StrengthAssessment;
  crackTimeOffline: string;
  warnings: string[];
}

const COMMON_WEAK_TOKENS = [
  'password',
  'qwerty',
  '123456',
  'admin',
  'letmein',
  'welcome',
  'iloveyou',
  'abc123',
  'monkey',
  'dragon',
  'uvora',
];

function formatCrackTime(entropyBits: number): string {
  // Estimate against fast offline GPU cluster at 10^10 guesses/sec (average half-space)
  const guessesPerSec = 1e10;
  const seconds = Math.pow(2, Math.max(0, entropyBits - 1)) / guessesPerSec;
  if (seconds < 1) return 'Instant (< 1 second)';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86_400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 86_400 * 365) return `${Math.round(seconds / 86_400)} days`;
  const years = seconds / (86_400 * 365.25);
  if (years < 1000) return `${Math.round(years).toLocaleString()} years`;
  if (years < 1e6) return `${(years / 1e3).toFixed(1)} thousand years`;
  if (years < 1e9) return `${(years / 1e6).toFixed(1)} million years`;
  if (years < 1e12) return `${(years / 1e9).toFixed(1)} billion years`;
  return 'Trillions+ years';
}

export function analyzeExistingPassword(candidate: string): PasswordAuditReport {
  const chars = Array.from(candidate);
  const length = chars.length;
  const hasLower = /[a-z]/.test(candidate);
  const hasUpper = /[A-Z]/.test(candidate);
  const hasDigits = /[0-9]/.test(candidate);
  const hasSymbols = /[^A-Za-z0-9]/.test(candidate);

  let poolSize = 0;
  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasDigits) poolSize += 10;
  if (hasSymbols) poolSize += 32;

  const warnings: string[] = [];
  if (length === 0) {
    return {
      length: 0,
      hasLower: false,
      hasUpper: false,
      hasDigits: false,
      hasSymbols: false,
      poolSize: 0,
      assessment: assessEntropyBits(0),
      crackTimeOffline: 'Instant',
      warnings: ['Type or paste a password above to run a local-only audit.'],
    };
  }

  const uniqueChars = new Set(chars).size;
  let penaltyBits = 0;

  if (length < 12) {
    warnings.push('Use at least 12–16 characters for durable offline resistance.');
  }
  if (/(.)\1{2,}/.test(candidate)) {
    warnings.push('Contains 3+ repeated identical characters in a row.');
    penaltyBits += 12;
  }
  if (/(?:0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef|qwer|asdf|zxcv)/i.test(candidate)) {
    warnings.push('Contains a predictable keyboard or sequential pattern.');
    penaltyBits += 18;
  }
  const lowered = candidate.toLowerCase();
  if (COMMON_WEAK_TOKENS.some((tok) => lowered.includes(tok))) {
    warnings.push('Matches a widely known dictionary or default password pattern.');
    penaltyBits += 28;
  }
  if (length >= 6 && uniqueChars / length < 0.5) {
    warnings.push('Low character variety (many characters repeat).');
    penaltyBits += 14;
  }
  if ((hasLower ? 1 : 0) + (hasUpper ? 1 : 0) + (hasDigits ? 1 : 0) + (hasSymbols ? 1 : 0) < 2 && length < 20) {
    warnings.push('Mixing character groups or adding extra length significantly improves entropy.');
  }

  const rawEntropy = poolSize > 0 ? length * Math.log2(poolSize) : 0;
  const effectiveEntropy = Math.max(0, rawEntropy - penaltyBits);

  return {
    length,
    hasLower,
    hasUpper,
    hasDigits,
    hasSymbols,
    poolSize,
    assessment: assessEntropyBits(effectiveEntropy),
    crackTimeOffline: formatCrackTime(effectiveEntropy),
    warnings,
  };
}
