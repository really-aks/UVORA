import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  type ReadingListKind,
  isSavedInReadingList,
  subscribeReadingList,
  toggleReadingListItem,
} from '../../lib/storage/readingListStorage';

interface SaveReadingButtonProps {
  kind: ReadingListKind;
  slug: string;
  className?: string;
}

export function SaveReadingButton({ kind, slug, className = '' }: SaveReadingButtonProps) {
  const [saved, setSaved] = useState(() => isSavedInReadingList(kind, slug));

  useEffect(() => {
    setSaved(isSavedInReadingList(kind, slug));
    return subscribeReadingList((items) => {
      setSaved(items.some((item) => item.kind === kind && item.slug === slug));
    });
  }, [kind, slug]);

  return (
    <button
      type="button"
      onClick={() => toggleReadingListItem(kind, slug)}
      aria-pressed={saved}
      data-print-hide="true"
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
        saved
          ? 'bg-blue-500/14 border-blue-500/35 text-blue-700 dark:text-blue-300'
          : 'bg-white/50 dark:bg-white/[0.04] border-[#0B1120]/12 dark:border-white/12 text-[#334155] dark:text-[#CBD5E1] hover:border-blue-500/35 hover:text-blue-700 dark:hover:text-blue-300'
      } ${className}`}
    >
      {saved ? (
        <BookmarkCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Bookmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{saved ? 'Saved' : 'Save to reading list'}</span>
    </button>
  );
}
