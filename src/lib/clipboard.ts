/**
 * Safe browser clipboard helper with graceful fallback.
 * Never claims success unless copy actually succeeded.
 */
export interface CopyResult {
  ok: boolean;
  method: 'clipboard' | 'execCommand' | 'failed';
}

export async function copyTextSafely(text: string): Promise<CopyResult> {
  if (!text) {
    return { ok: false, method: 'failed' };
  }

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true, method: 'clipboard' };
    } catch {
      // Fall through to textarea selection fallback
    }
  }

  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const succeeded = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (succeeded) {
        return { ok: true, method: 'execCommand' };
      }
    } catch {
      return { ok: false, method: 'failed' };
    }
  }

  return { ok: false, method: 'failed' };
}

/**
 * Builds a clean share URL from the current browser origin and pathname.
 */
export function buildShareUrl(pathname?: string): string {
  if (typeof window === 'undefined') {
    return pathname ?? '/';
  }
  const origin = window.location.origin;
  const targetPath = pathname ?? `${window.location.pathname}${window.location.search}`;
  return `${origin}${targetPath.startsWith('/') ? targetPath : `/${targetPath}`}`;
}
