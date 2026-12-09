import { Layers } from 'lucide-react';
import { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  fallbackTitle?: string;
  className?: string;
  containerClassName?: string;
  subtleDarkScrim?: boolean;
}

export function SafeImage({
  src,
  alt,
  fallbackTitle,
  className = 'w-full h-full object-cover',
  containerClassName = 'relative overflow-hidden bg-slate-200/60 dark:bg-slate-900/70',
  subtleDarkScrim = false,
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${containerClassName} flex flex-col items-center justify-center bg-gradient-to-br from-violet-500/15 via-blue-500/10 to-cyan-500/15 dark:from-violet-600/25 dark:via-slate-900 dark:to-cyan-600/20 p-6 text-center`}
      >
        <Layers
          className="w-7 h-7 text-blue-600/70 dark:text-cyan-300/80 mb-2"
          aria-hidden="true"
        />
        <span className="font-display text-sm font-semibold text-slate-700 dark:text-slate-200">
          {fallbackTitle ?? 'UVORA'}
        </span>
      </div>
    );
  }

  return (
    <div className={containerClassName}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setHasError(true)}
        className={className}
      />
      {subtleDarkScrim && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent dark:from-[#060913]/55 dark:via-[#060913]/10 dark:to-transparent"
        />
      )}
    </div>
  );
}
