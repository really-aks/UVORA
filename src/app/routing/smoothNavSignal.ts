type Listener = (isExiting: boolean) => void;

let exiting = false;
const listeners = new Set<Listener>();

function emit(): void {
  listeners.forEach((listener) => listener(exiting));
}

export function getNavExiting(): boolean {
  return exiting;
}

export function setNavExiting(next: boolean): void {
  if (exiting === next) return;
  exiting = next;
  emit();
}

export function subscribeNavExiting(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function prefersInstantMotion(): boolean {
  if (typeof window === 'undefined') return true;
  if (document.documentElement.getAttribute('data-motion') === 'reduce') return true;
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
