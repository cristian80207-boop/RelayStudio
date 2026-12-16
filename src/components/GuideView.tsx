import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  CheckCircle2,
  FolderKanban,
  PenSquare,
  Share2,
} from 'lucide-react';
import { WorkspaceTab } from '../types/workspace';

interface GuideViewProps {
  isSignedIn: boolean;
  categoriesCount: number;
  postsCount: number;
  slotsCount: number;
  activeProfilesCount: number;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

interface GuideStep {
  number: string;
  title: string;
  subtitle: string;
  targetTab: WorkspaceTab;
  targetLabel: string;
  accentBar: string;
  summary: string;
  steps: string[];
  tip: string;
}

const WORKFLOW_STEPS: GuideStep[] = [
  {
    number: '01',
    title: 'Set Your Brand Brain & Channels',
    subtitle: 'Teach Relay your voice and pick active networks',
    targetTab: 'profiles',
    targetLabel: 'Open Social Profiles',
    accentBar: 'bg-amber-500',
    summary:
      'Before generating posts, verify your Brand Brain settings on the Autonomous Agent screen and ensure the social channels you want to publish to are enabled in Social Profiles.',
    steps: [
      'Open Autonomous Agent and click Edit inside the Brand Brain card on the right to set your Brand Name, Industry, Brand Voice, and Target Audience.',
      'Leave Website URL blank unless you want live URL research during agent runs.',
      'Switch to Social Profiles to connect new channels or toggle existing ones active/paused and set each channel’s preferred daily posting window.',
    ],
    tip: 'Only profiles marked Active are included automatically when the Autonomous Agent drafts multi-platform posts.',
  },
  {
    number: '02',
    title: 'Run the Autonomous Agent',
    subtitle: 'Generate categories, schedule slots, and tailored drafts in one click',
    targetTab: 'autopilot',
    targetLabel: 'Open Autonomous Agent',
    accentBar: 'bg-teal-500',
    summary:
      'Describe what you want to promote or educate your audience on, choose a 7- or 14-day horizon, and let Relay assemble a ready-to-publish SocialBee-style content plan.',
    steps: [
      'Write a campaign objective in the main prompt box or click one of the quick preset directives below it.',
      'Choose your Target Networks, Horizon (7 or 14 days), and keep Context Mode on Brand Context Only for fast, low-quota runs—or switch to Live Web Research when you need fresh web sources.',
      'Click Run Autonomous Plan. Relay automatically creates missing content categories, maps weekly recurring time slots, and writes tailored posts across every selected platform.',
    ],
    tip: 'Use the Autopilot Active / Manual Review toggle in the hero header to pause or resume autonomous scheduling cadence at any time.',
  },
  {
    number: '03',
    title: 'Organize Categories & Evergreen Queues',
    subtitle: 'Control FIFO, LIFO, or Shuffle queues and refresh evergreen hooks',
    targetTab: 'categories',
    targetLabel: 'Open Categories & Queues',
    accentBar: 'bg-emerald-500',
    summary:
      'Every post belongs to a themed Content Category. Evergreen categories automatically recycle top-performing posts so your schedule never runs dry.',
    steps: [
      'Click a category card at the top to filter the post queue beneath it, or click New Category to add a new content pillar.',
      'Use the Share Next selector on any category (FIFO oldest-first, LIFO newest-first, or Shuffle) to control which queued post publishes next.',
      'Click Pause on a category to hold all its posts without deleting them, or click Refresh Hook with AI on an evergreen post to generate a fresh opening angle.',
    ],
    tip: 'Keep at least 2 evergreen categories active so your recurring calendar slots stay populated automatically.',
  },
  {
    number: '04',
    title: 'Manage Weekly Slots & Calendar',
    subtitle: 'Pair recurring weekly times with content categories',
    targetTab: 'calendar',
    targetLabel: 'Open Schedule & Calendar',
    accentBar: 'bg-sky-500',
    summary:
      'Your Weekly Category Schedule defines when each pillar goes out, while the 7-Day Calendar lets you inspect and reschedule individual posts.',
    steps: [
      'Use Add Recurring Slot in the Schedule & Calendar tab to assign a category, day of week, time, and target networks.',
      'Toggle any recurring slot active or inactive directly inside the 7-day schedule matrix.',
      'In the Upcoming Posts list below, adjust a post’s scheduled date/time or click Edit in Studio to refine its copy.',
    ],
    tip: 'Category-based slots keep your feed balanced automatically—for example, Insights on Mondays/Thursdays and Product Spotlights on Tuesdays/Fridays.',
  },
  {
    number: '05',
    title: 'Tailor & Preview in Post Studio',
    subtitle: 'Adapt one message natively for LinkedIn, X, Instagram, Threads & TikTok',
    targetTab: 'composer',
    targetLabel: 'Open Post Studio',
    accentBar: 'bg-rose-500',
    summary:
      'Write a single base idea or use the AI Post Copilot to generate native variations for each network, complete with character limits, hashtags, visuals, and first comments.',
    steps: [
      'Select a Content Category and enter a topic prompt in the AI Copilot bar, then click Generate Variations (or write directly in Base Content).',
      'Switch between network tabs (LinkedIn, X, Instagram, Facebook, Threads, TikTok) to inspect character counts and customize each platform’s wording.',
      'Attach an editorial visual from the media library, set an optional First Comment, choose Draft / Queued / Scheduled, and click Save Post.',
    ],
    tip: 'Use the live preview panel on the right side of Post Studio to verify line breaks and hook framing before queuing.',
  },
];

const SECTION_CARDS: {
  tab: WorkspaceTab;
  title: string;
  role: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    tab: 'autopilot',
    title: 'Autonomous Agent',
    role: 'Configure Brand Brain, set cadence, and generate multi-day campaigns automatically.',
    icon: Bot,
  },
  {
    tab: 'categories',
    title: 'Categories & Queues',
    role: 'Manage evergreen recycling pillars, queue ordering, category pauses, and AI hook refreshes.',
    icon: FolderKanban,
  },
  {
    tab: 'calendar',
    title: 'Schedule & Calendar',
    role: 'Map recurring weekly time slots to categories and reschedule upcoming posts.',
    icon: CalendarDays,
  },
  {
    tab: 'composer',
    title: 'Post Studio',
    role: 'Draft or AI-tailor native variants per network with live previews and media.',
    icon: PenSquare,
  },
  {
    tab: 'profiles',
    title: 'Social Profiles',
    role: 'Connect publishing destinations, toggle active channels, and set optimal daily windows.',
    icon: Share2,
  },
  {
    tab: 'analytics',
    title: 'Performance',
    role: 'Track category distribution, evergreen recycle lift, and channel reach breakdown.',
    icon: BarChart3,
  },
];

export const GuideView: React.FC<GuideViewProps> = ({
  isSignedIn,
  categoriesCount,
  postsCount,
  slotsCount,
  activeProfilesCount,
  onNavigateTab,
}) => {
  const [selectedStepIdx, setSelectedStepIdx] = useState(0);
  const currentStep = WORKFLOW_STEPS[selectedStepIdx];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <section className="bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-orange-500 to-teal-500" />
        <div className="p-6 sm:p-8 flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400">
              <BookOpen className="w-4 h-4" />
              <span>Workspace Guide</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-100">
              How to run your social calendar with Relay
            </h1>
            <p className="text-sm text-stone-400 leading-relaxed">
              Relay organizes social publishing around themed content categories, recurring weekly time
              slots, and an autonomous AI strategist that drafts native posts for every network. Follow
              the five steps below to go from brand setup to a self-sustaining queue.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto shrink-0">
            <div className="bg-[#181512] border border-[#2E2925] rounded-lg px-4 py-3">
              <p className="text-[11px] font-medium text-stone-400">Channels</p>
              <p className="text-lg font-semibold text-stone-100 font-mono-tabular mt-0.5">
                {activeProfilesCount}
              </p>
            </div>
            <div className="bg-[#181512] border border-[#2E2925] rounded-lg px-4 py-3">
              <p className="text-[11px] font-medium text-stone-400">Categories</p>
              <p className="text-lg font-semibold text-stone-100 font-mono-tabular mt-0.5">
                {categoriesCount}
              </p>
            </div>
            <div className="bg-[#181512] border border-[#2E2925] rounded-lg px-4 py-3">
              <p className="text-[11px] font-medium text-stone-400">Weekly Slots</p>
              <p className="text-lg font-semibold text-stone-100 font-mono-tabular mt-0.5">
                {slotsCount}
              </p>
            </div>
            <div className="bg-[#181512] border border-[#2E2925] rounded-lg px-4 py-3">
              <p className="text-[11px] font-medium text-stone-400">Posts</p>
              <p className="text-lg font-semibold text-stone-100 font-mono-tabular mt-0.5">
                {postsCount}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 5-Step Walkthrough */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Step Selector List */}
        <div className="lg:col-span-5 bg-[#221E1B] border border-[#342E29] rounded-xl p-3 space-y-1.5">
          {WORKFLOW_STEPS.map((step, idx) => {
            const isSelected = idx === selectedStepIdx;
            return (
              <button
                key={step.number}
                type="button"
                onClick={() => setSelectedStepIdx(idx)}
                className={`w-full text-left p-3.5 rounded-lg border transition-colors flex items-start gap-3.5 ${
                  isSelected
                    ? 'bg-[#2B241D] border-amber-500/40'
                    : 'bg-transparent border-transparent hover:bg-[#1C1917] hover:border-[#2E2925]'
                }`}
              >
                <span
                  className={`font-mono-tabular text-xs font-semibold px-2 py-1 rounded-md shrink-0 ${
                    isSelected
                      ? 'bg-amber-500 text-stone-950'
                      : 'bg-[#181512] text-stone-400 border border-[#2E2925]'
                  }`}
                >
                  {step.number}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-semibold ${
                      isSelected ? 'text-white' : 'text-stone-200'
                    }`}
                  >
                    {step.title}
                  </p>
                  <p className="text-xs text-stone-400 mt-0.5 line-clamp-2">{step.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Step Detail Card */}
        <div className="lg:col-span-7 bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
          <div className={`h-1.5 w-full ${currentStep.accentBar}`} />
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-amber-400 font-mono-tabular">
                  Step {currentStep.number} of 05
                </p>
                <h2 className="text-xl font-semibold text-stone-100 mt-1">{currentStep.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab(currentStep.targetTab)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-amber-500 text-stone-950 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
              >
                {currentStep.targetLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-sm text-stone-300 leading-relaxed">{currentStep.summary}</p>

            <div className="space-y-3 pt-2 border-t border-[#322C27]">
              <h3 className="text-xs font-semibold text-stone-400 uppercase tracking-wider">
                What to do
              </h3>
              <ul className="space-y-3">
                {currentStep.steps.map((line, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-stone-200">
                    <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#181512] border border-[#2E2925] rounded-lg p-4">
              <p className="text-xs font-semibold text-teal-400 mb-1">Workflow Tip</p>
              <p className="text-xs text-stone-300 leading-relaxed">{currentStep.tip}</p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={selectedStepIdx === 0}
                onClick={() => setSelectedStepIdx((i) => Math.max(0, i - 1))}
                className="px-3.5 py-2 text-xs font-medium border border-[#38312B] text-stone-300 hover:bg-[#292420] rounded-lg disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                Previous Step
              </button>
              <button
                type="button"
                disabled={selectedStepIdx === WORKFLOW_STEPS.length - 1}
                onClick={() =>
                  setSelectedStepIdx((i) => Math.min(WORKFLOW_STEPS.length - 1, i + 1))
                }
                className="px-3.5 py-2 text-xs font-semibold bg-[#2B2520] border border-[#3B342E] text-stone-100 hover:bg-[#352D27] rounded-lg disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                Next Step
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Workspace Directory & Key Concepts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#221E1B] border border-[#342E29] rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-stone-100">Where Everything Lives</h2>
            <p className="text-xs text-stone-400 mt-0.5">
              Jump directly to any workspace screen
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SECTION_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.tab}
                  type="button"
                  onClick={() => onNavigateTab(card.tab)}
                  className="text-left p-4 rounded-lg bg-[#181512] border border-[#2E2925] hover:border-amber-500/40 hover:bg-[#1E1A16] transition-colors group"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="text-sm font-semibold text-stone-100">{card.title}</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-stone-500 group-hover:text-amber-400 transition-colors" />
                  </div>
                  <p className="text-xs text-stone-400 leading-relaxed">{card.role}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#221E1B] border border-[#342E29] rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-stone-100">Key Concepts</h2>
            <p className="text-xs text-stone-400 mt-0.5">
              How Relay schedules and saves your work
            </p>
          </div>
          <dl className="space-y-4 text-xs">
            <div className="pt-3 border-t border-[#322C27]">
              <dt className="font-semibold text-amber-300">Evergreen Recycling</dt>
              <dd className="text-stone-300 mt-1 leading-relaxed">
                Posts marked Evergreen automatically return to the back of their category queue after
                publishing so valuable insights keep circulating.
              </dd>
            </div>
            <div className="pt-3 border-t border-[#322C27]">
              <dt className="font-semibold text-teal-300">Queue Order (FIFO / LIFO / Shuffle)</dt>
              <dd className="text-stone-300 mt-1 leading-relaxed">
                FIFO publishes the oldest post first, LIFO prioritizes your newest additions, and
                Shuffle rotates posts in varied order.
              </dd>
            </div>
            <div className="pt-3 border-t border-[#322C27]">
              <dt className="font-semibold text-indigo-300">Brand Context vs. Live Web Research</dt>
              <dd className="text-stone-300 mt-1 leading-relaxed">
                Brand Context Only relies on your Brand Brain rules for fast generation. Enable Live
                Web Research only when you want Gemini to search current topics or read a public URL.
              </dd>
            </div>
            <div className="pt-3 border-t border-[#322C27]">
              <dt className="font-semibold text-stone-200">
                {isSignedIn ? 'Cloud Sync Active' : 'Local Preview Mode vs. Sign In'}
              </dt>
              <dd className="text-stone-300 mt-1 leading-relaxed">
                {isSignedIn
                  ? 'You are signed in with Google—every category, post, schedule slot, and AI run is saved automatically to your private cloud workspace.'
                  : 'You can test every feature right away in Local Preview Mode. Click Sign in with Google in the bottom-left sidebar whenever you want to save changes permanently across sessions.'}
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
};
