import { useState } from 'react';

interface EditorialVisualProps {
  src: string;
  alt: string;
  aspectClass?: string;
  className?: string;
  imgClassName?: string;
  fallbackGradient?: string;
  loading?: 'eager' | 'lazy';
  priority?: boolean;
}

/**
 * Resilient architectural media frame with graceful CSS fallback if an asset
 * cannot load, plus subtle hover zoom option via parent `group`.
 */
export function EditorialVisual({
  src,
  alt,
  aspectClass = 'aspect-[16/9]',
  className = '',
  imgClassName = '',
  fallbackGradient = 'from-slate-200 via-slate-100 to-slate-200 dark:from-[#0E131D] dark:via-[#141B29] dark:to-[#0E131D]',
  loading = 'lazy',
  priority = false,
}: EditorialVisualProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${fallbackGradient} ${aspectClass} ${className}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : loading}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : undefined}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            loaded || priority ? 'opacity-100' : 'opacity-0'
          } ${imgClassName}`}
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(109,40,217,0.14),transparent_60%),radial-gradient(circle_at_75%_70%,rgba(15,118,110,0.12),transparent_60%)]"
        />
      )}
    </div>
  );
}
