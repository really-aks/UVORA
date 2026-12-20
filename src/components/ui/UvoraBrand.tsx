import {
  BookOpen,
  Compass,
  Cpu,
  FolderKanban,
  type LucideIcon,
  MessageSquareText,
  Wrench,
} from 'lucide-react';
import { useId } from 'react';
import type { SectionId } from '../../types/platform';
import type { GlassAccentEdge } from './GlassCard';

/**
 * Architectural UVORA Geometric Monogram Emblem
 * Clean precision mark with electric violet to slate depth and unique gradient IDs.
 */
export function UvoraEmblem({ size = 28 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const gradId = `uvoraArch_${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="4"
          y1="2"
          x2="28"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="28" height="28" rx="8" fill={`url(#${gradId})`} />
      <rect
        x="2.5"
        y="2.5"
        width="27"
        height="27"
        rx="7.5"
        stroke="white"
        strokeOpacity="0.18"
      />
      <path
        d="M10.25 10V16.75C10.25 19.95 12.82 22.5 16 22.5C19.18 22.5 21.75 19.95 21.75 16.75V10"
        stroke="white"
        strokeWidth="2.5"
        strokeLinecap="square"
      />
      <rect x="14.75" y="9.25" width="2.5" height="2.5" fill="#A78BFA" />
    </svg>
  );
}

export interface SectionVisualIdentity {
  icon: LucideIcon;
  edge: GlassAccentEdge;
  accentText: string;
  iconBg: string;
  orbGlow: string;
  shortLabel: string;
}

export const SECTION_VISUALS: Record<SectionId, SectionVisualIdentity> = {
  tools: {
    icon: Wrench,
    edge: 'blue',
    accentText: 'text-[#0F766E] dark:text-[#2DD4BF]',
    iconBg:
      'bg-[#0F766E]/10 dark:bg-[#2DD4BF]/14 text-[#0F766E] dark:text-[#2DD4BF] border-[#0F766E]/25 dark:border-[#2DD4BF]/25',
    orbGlow:
      'radial-gradient(circle at 80% 20%, rgba(15, 118, 110, 0.16), transparent 64%)',
    shortLabel: 'Studio',
  },
  education: {
    icon: BookOpen,
    edge: 'cyan',
    accentText: 'text-[#15803D] dark:text-[#4ADE80]',
    iconBg:
      'bg-[#15803D]/10 dark:bg-[#4ADE80]/14 text-[#15803D] dark:text-[#4ADE80] border-[#15803D]/25 dark:border-[#4ADE80]/25',
    orbGlow:
      'radial-gradient(circle at 80% 20%, rgba(21, 128, 61, 0.16), transparent 64%)',
    shortLabel: 'Learning',
  },
  technology: {
    icon: Cpu,
    edge: 'violet',
    accentText: 'text-[#C23B2B] dark:text-[#FB8072]',
    iconBg:
      'bg-[#C23B2B]/10 dark:bg-[#FB8072]/14 text-[#C23B2B] dark:text-[#FB8072] border-[#C23B2B]/25 dark:border-[#FB8072]/25',
    orbGlow:
      'radial-gradient(circle at 80% 20%, rgba(194, 59, 43, 0.16), transparent 64%)',
    shortLabel: 'Tech',
  },
  explore: {
    icon: Compass,
    edge: 'aurora',
    accentText: 'text-[#B45309] dark:text-[#FBBF24]',
    iconBg:
      'bg-[#B45309]/10 dark:bg-[#FBBF24]/14 text-[#B45309] dark:text-[#FBBF24] border-[#B45309]/25 dark:border-[#FBBF24]/25',
    orbGlow:
      'radial-gradient(circle at 80% 20%, rgba(180, 83, 9, 0.16), transparent 64%)',
    shortLabel: 'Discover',
  },
  answers: {
    icon: MessageSquareText,
    edge: 'violet',
    accentText: 'text-[#3730A3] dark:text-[#A5B4FC]',
    iconBg:
      'bg-[#3730A3]/10 dark:bg-[#A5B4FC]/14 text-[#3730A3] dark:text-[#A5B4FC] border-[#3730A3]/25 dark:border-[#A5B4FC]/25',
    orbGlow:
      'radial-gradient(circle at 80% 20%, rgba(55, 48, 163, 0.16), transparent 64%)',
    shortLabel: 'Explainers',
  },
  resources: {
    icon: FolderKanban,
    edge: 'cyan',
    accentText: 'text-[#6D28D9] dark:text-[#A78BFA]',
    iconBg:
      'bg-[#6D28D9]/10 dark:bg-[#A78BFA]/14 text-[#6D28D9] dark:text-[#A78BFA] border-[#6D28D9]/25 dark:border-[#A78BFA]/25',
    orbGlow:
      'radial-gradient(circle at 80% 20%, rgba(109, 40, 217, 0.16), transparent 64%)',
    shortLabel: 'Resources',
  },
};
