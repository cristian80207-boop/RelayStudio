import React from 'react';
import { CategoryColorToken, SocialPlatform } from '../types/workspace';

export interface PlatformSpec {
  id: SocialPlatform;
  label: string;
  shortLabel: string;
  charLimit: number;
  bestPractice: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
}

export const PLATFORM_SPECS: Record<SocialPlatform, PlatformSpec> = {
  linkedin: {
    id: 'linkedin',
    label: 'LinkedIn',
    shortLabel: 'LI',
    charLimit: 3000,
    bestPractice: 'Lead with a 1-line hook; place external links in first comment.',
    accentBg: 'bg-[#0A66C2]',
    accentText: 'text-sky-400',
    accentBorder: 'border-[#0A66C2]',
  },
  x: {
    id: 'x',
    label: 'X (Twitter)',
    shortLabel: 'X',
    charLimit: 280,
    bestPractice: 'Keep under 280 characters with one sharp takeaway.',
    accentBg: 'bg-stone-700',
    accentText: 'text-stone-200',
    accentBorder: 'border-stone-600',
  },
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    shortLabel: 'IG',
    charLimit: 2200,
    bestPractice: 'Pair with editorial visual; front-load first 125 characters.',
    accentBg: 'bg-[#C13584]',
    accentText: 'text-pink-400',
    accentBorder: 'border-[#C13584]',
  },
  facebook: {
    id: 'facebook',
    label: 'Facebook',
    shortLabel: 'FB',
    charLimit: 3000,
    bestPractice: 'Ask a direct community question to prompt comments.',
    accentBg: 'bg-[#1D4ED8]',
    accentText: 'text-blue-400',
    accentBorder: 'border-[#1D4ED8]',
  },
  threads: {
    id: 'threads',
    label: 'Threads',
    shortLabel: 'TH',
    charLimit: 500,
    bestPractice: 'Conversational 1-3 line opener under 500 characters.',
    accentBg: 'bg-[#7C3AED]',
    accentText: 'text-violet-400',
    accentBorder: 'border-[#7C3AED]',
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok',
    shortLabel: 'TT',
    charLimit: 2200,
    bestPractice: 'Open with a spoken 3-second hook and visual beat note.',
    accentBg: 'bg-[#0F766E]',
    accentText: 'text-teal-400',
    accentBorder: 'border-[#0F766E]',
  },
};

export const ALL_PLATFORMS: SocialPlatform[] = [
  'linkedin',
  'x',
  'instagram',
  'facebook',
  'threads',
  'tiktok',
];

export const CATEGORY_COLOR_TEXT: Record<CategoryColorToken, string> = {
  amber: 'text-amber-300',
  emerald: 'text-teal-300',
  sky: 'text-sky-300',
  rose: 'text-rose-300',
  slate: 'text-stone-300',
  indigo: 'text-indigo-300',
};

export const CATEGORY_COLOR_BAR: Record<CategoryColorToken, string> = {
  amber: 'bg-amber-500',
  emerald: 'bg-teal-500',
  sky: 'bg-sky-500',
  rose: 'bg-rose-500',
  slate: 'bg-stone-500',
  indigo: 'bg-indigo-500',
};

export const CATEGORY_COLOR_SURFACE: Record<CategoryColorToken, string> = {
  amber: 'bg-amber-950/35 border-amber-800/60',
  emerald: 'bg-teal-950/35 border-teal-800/60',
  sky: 'bg-sky-950/35 border-sky-800/60',
  rose: 'bg-rose-950/35 border-rose-800/60',
  slate: 'bg-[#2A2521] border-[#3F3832]',
  indigo: 'bg-indigo-950/35 border-indigo-800/60',
};

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const FULL_DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const MediaFallback: React.FC<{ title?: string; className?: string }> = ({
  title,
  className = '',
}) => (
  <div
    className={`bg-gradient-to-br from-[#2B2219] via-[#1E1A17] to-[#162724] border border-[#38312B] flex flex-col items-center justify-center p-4 text-center ${className}`}
  >
    <svg
      className="w-6 h-6 text-amber-400/70 mb-1.5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
      />
    </svg>
    <span className="text-xs text-stone-400 line-clamp-1">{title || 'Editorial Visual'}</span>
  </div>
);

export const ResilientImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = React.useState(false);

  if (!src || failed) {
    return <MediaFallback title={alt} className={className} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
