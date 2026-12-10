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
 * Distinctive UVORA Prism Orb Emblem
 * Uses unique per-instance gradient IDs via useId() so hidden desktop/mobile
 * instances never interfere with SVG paint references on Android browsers.
 */
export function UvoraEmblem({ size = 28 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const outerId = `uvoraOrbOuter_${uid}`;
  const specularId = `uvoraOrbSpecular_${uid}`;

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
          id={outerId}
          x1="2"
          y1="2"
          x2="30"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="48%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
        <radialGradient
          id={specularId}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(11 9) rotate(48) scale(16)"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="2" y="2" width="28" height="28" rx="9" fill={`url(#${outerId})`} />
      <rect x="2" y="2" width="28" height="28" rx="9" fill={`url(#${specularId})`} />
      <rect
        x="2.5"
        y="2.5"
        width="27"
        height="27"
        rx="8.5"
        stroke="white"
        strokeOpacity="0.35"
      />
      <path
        d="M10.5 10.75V16.6C10.5 19.65 12.96 22.1 16 22.1C19.04 22.1 21.5 19.65 21.5 16.6V10.75"
        stroke="white"
        strokeWidth="2.45"
        strokeLinecap="round"
      />
      <circle cx="16" cy="11.25" r="1.5" fill="white" fillOpacity="0.92" />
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
    accentText: 'text-blue-700 dark:text-sky-300',
    iconBg:
      'bg-blue-500/12 dark:bg-blue-500/20 text-blue-700 dark:text-sky-300 border-blue-500/25 dark:border-sky-400/30',
    orbGlow:
      'radial-gradient(circle at 80% 20%, rgba(37, 99, 235, 0.28), transparent 64%)',
    shortLabel: 'Utilities',
  },
  education: {
    icon: BookOpen,
    edge: 'cyan',
    accentText: 'text-cyan-700 dark:text-cyan-300',
    iconBg:
      'bg-cyan-500/12 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border-cyan-500/25 dark:border-cyan-400/30',
    orbGlow:
      'radial-gradient(circle at 80% 20%, rgba(6, 182, 212, 0.26), transparent 64%)',
    shortLabel: 'Learning',
  },
  technology: {
    icon: Cpu,
    edge: 'violet',
    accentText: 'text-violet-700 dark:text-violet-300',
    iconBg:
      'bg-violet-500/12 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 border-violet-500/25 dark:border-violet-400/30',
    orbGlow:
      'radial-gradient(circle at 80% 20%, rgba(139, 92, 246, 0.28), transparent 64%)',
    shortLabel: 'Systems',
  },
  explore: {
    icon: Compass,
    edge: 'aurora',
    accentText: 'text-indigo-700 dark:text-cyan-200',
    iconBg:
      'bg-indigo-500/12 dark:bg-indigo-500/22 text-indigo-700 dark:text-indigo-200 border-indigo-500/25 dark:border-cyan-400/30',
    orbGlow:
      'radial-gradient(circle at 80% 20%, rgba(99, 102, 241, 0.28), transparent 64%)',
    shortLabel: 'Discovery',
  },
  answers: {
    icon: MessageSquareText,
    edge: 'violet',
    accentText: 'text-purple-700 dark:text-purple-300',
    iconBg:
      'bg-purple-500/12 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 border-purple-500/25 dark:border-purple-400/30',
    orbGlow:
      'radial-gradient(circle at 80% 20%, rgba(168, 85, 247, 0.26), transparent 64%)',
    shortLabel: 'Knowledge',
  },
  resources: {
    icon: FolderKanban,
    edge: 'cyan',
    accentText: 'text-teal-700 dark:text-cyan-300',
    iconBg:
      'bg-teal-500/12 dark:bg-cyan-500/20 text-teal-700 dark:text-cyan-300 border-teal-500/25 dark:border-cyan-400/30',
    orbGlow:
      'radial-gradient(circle at 80% 20%, rgba(20, 184, 166, 0.24), transparent 64%)',
    shortLabel: 'Templates',
  },
};
