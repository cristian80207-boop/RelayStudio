import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Globe, Loader2, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  AgentRun,
  AutopilotCadence,
  ContentCategory,
  SocialPlatform,
  UserProfile,
} from '../types/workspace';
import { ALL_PLATFORMS, PLATFORM_SPECS } from './PlatformMeta';

interface AutopilotViewProps {
  brandProfile: UserProfile;
  categories: ContentCategory[];
  agentRuns: AgentRun[];
  activePlatforms: SocialPlatform[];
  isRunningAgent: boolean;
  agentError: string | null;
  onRunAutopilot: (params: {
    goal: string;
    horizonDays: number;
    useWebResearch: boolean;
    targetPlatforms: SocialPlatform[];
  }) => Promise<void>;
  onSaveBrandProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onToggleAutopilotSetting: (enabled: boolean, cadence: AutopilotCadence) => Promise<void>;
  onNavigateTab: (tab: 'categories' | 'calendar' | 'composer') => void;
}

const PRESET_GOALS = [
  'Launch a 7-day thought leadership and product spotlight series highlighting tactile craftsmanship and studio focus workflows.',
  'Build an evergreen educational queue answering top buyer questions while scheduling 2 conversion posts per week.',
  'Run a multi-platform audience engagement sprint with provocative industry takes on LinkedIn, X, and Threads.',
];

export const AutopilotView: React.FC<AutopilotViewProps> = ({
  brandProfile,
  categories,
  agentRuns,
  activePlatforms,
  isRunningAgent,
  agentError,
  onRunAutopilot,
  onSaveBrandProfile,
  onToggleAutopilotSetting,
  onNavigateTab,
}) => {
  const [goal, setGoal] = useState(
    'Create a balanced 7-day social campaign mixing evergreen educational insights, studio culture moments, and product highlights.'
  );
  const [horizonDays, setHorizonDays] = useState<number>(7);
  const [useWebResearch, setUseWebResearch] = useState<boolean>(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>(
    activePlatforms.length > 0 ? activePlatforms : ['linkedin', 'x', 'instagram']
  );

  const [editingBrand, setEditingBrand] = useState(false);
  const [brandName, setBrandName] = useState(brandProfile.brandName);
  const [brandIndustry, setBrandIndustry] = useState(brandProfile.brandIndustry || '');
  const [brandVoice, setBrandVoice] = useState(brandProfile.brandVoice || '');
  const [targetAudience, setTargetAudience] = useState(brandProfile.targetAudience || '');
  const [websiteUrl, setWebsiteUrl] = useState(brandProfile.websiteUrl || '');
  const [savingBrand, setSavingBrand] = useState(false);

  useEffect(() => {
    if (!editingBrand) {
      setBrandName(brandProfile.brandName);
      setBrandIndustry(brandProfile.brandIndustry || '');
      setBrandVoice(brandProfile.brandVoice || '');
      setTargetAudience(brandProfile.targetAudience || '');
      setWebsiteUrl(brandProfile.websiteUrl || '');
    }
  }, [brandProfile, editingBrand]);

  const togglePlatform = (p: SocialPlatform) => {
    setSelectedPlatforms((prev) => {
      if (prev.includes(p)) {
        return prev.length > 1 ? prev.filter((item) => item !== p) : prev;
      }
      return [...prev, p];
    });
  };

  const handleBrandSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBrand(true);
    try {
      await onSaveBrandProfile({
        brandName,
        brandIndustry,
        brandVoice,
        targetAudience,
        websiteUrl,
      });
      setEditingBrand(false);
    } finally {
      setSavingBrand(false);
    }
  };

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal.trim() || isRunningAgent) return;
    await onRunAutopilot({
      goal: goal.trim(),
      horizonDays,
      useWebResearch,
      targetPlatforms: selectedPlatforms,
    });
  };

  const latestRun = agentRuns[0];

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
          <div className="relative bg-gradient-to-r from-[#2D2216] via-[#3A2815] to-[#134E4A] px-6 sm:px-8 py-6 text-white overflow-hidden border-b border-[#3B322A]">
            <svg
              className="absolute right-0 top-0 h-full w-64 text-amber-400/15 pointer-events-none"
              viewBox="0 0 220 120"
              fill="none"
              aria-hidden="true"
            >
              <path d="M40 34H158L142 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M196 60H78L94 44" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M60 88H178L162 104" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="176" cy="34" r="4" fill="currentColor" />
              <circle cx="60" cy="60" r="4" fill="currentColor" />
              <circle cx="196" cy="88" r="4" fill="currentColor" />
            </svg>

            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-xl">
                <p className="text-xs font-semibold text-amber-300 mb-1.5">
                  Autonomous Social Media Agent
                </p>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                  Strategy, categories, and multi-platform queues on autopilot
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onToggleAutopilotSetting(
                      !brandProfile.autopilotEnabled,
                      brandProfile.autopilotCadence
                    )
                  }
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    brandProfile.autopilotEnabled
                      ? 'bg-emerald-500/20 border-emerald-300/40 text-emerald-200 hover:bg-emerald-500/30'
                      : 'bg-white/10 border-white/20 text-stone-200 hover:bg-white/20'
                  }`}
                >
                  {brandProfile.autopilotEnabled ? 'Autopilot Active · Pause' : 'Manual Review · Enable'}
                </button>
              </div>
            </div>
          </div>

          <form onSubmit={handleRun} className="p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="autopilot-goal"
                  className="text-sm font-semibold text-stone-100"
                >
                  Campaign objective or content directive
                </label>
                <span className="text-xs text-stone-400">
                  Generates categories, weekly slots, and tailored posts
                </span>
              </div>
              <textarea
                id="autopilot-goal"
                rows={3}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                maxLength={500}
                placeholder="Describe what you want the agent to plan, draft, and schedule..."
                className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-4 py-3 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-500 focus:outline-none transition-colors"
              />
              <div className="mt-2.5 flex flex-wrap gap-2">
                {PRESET_GOALS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setGoal(preset)}
                    className="text-left text-xs text-amber-200 hover:text-amber-100 bg-[#2C241B] hover:bg-[#382D21] px-3 py-1.5 rounded-md transition-colors truncate max-w-xs border border-amber-500/25"
                  >
                    Idea {idx + 1}: {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div>
                <p className="text-xs font-semibold text-stone-300 mb-2">Target networks</p>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_PLATFORMS.map((platform) => {
                    const active = selectedPlatforms.includes(platform);
                    const spec = PLATFORM_SPECS[platform];
                    return (
                      <button
                        key={platform}
                        type="button"
                        onClick={() => togglePlatform(platform)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? `${spec.accentBg} ${spec.accentBorder} text-white`
                            : 'bg-[#181512] border-[#38312B] text-stone-300 hover:border-stone-500'
                        }`}
                      >
                        {spec.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="horizon-select"
                    className="block text-xs font-semibold text-stone-300 mb-2"
                  >
                    Planning horizon
                  </label>
                  <select
                    id="horizon-select"
                    value={horizonDays}
                    onChange={(e) => setHorizonDays(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 focus:border-amber-500 focus:outline-none"
                  >
                    <option value={7}>Next 7 Days</option>
                    <option value={14}>Next 14 Days</option>
                    <option value={30}>Next 30 Days</option>
                  </select>
                </div>

                <div>
                  <p className="block text-xs font-semibold text-stone-300 mb-2">
                    Live web grounding
                  </p>
                  <button
                    type="button"
                    onClick={() => setUseWebResearch((v) => !v)}
                    className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                      useWebResearch
                        ? 'bg-teal-950/60 border-teal-500/50 text-teal-200'
                        : 'bg-[#181512] border-[#3B342E] text-stone-300 hover:bg-[#292420]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    {useWebResearch ? 'Search Enabled' : 'Brand Context Only'}
                  </button>
                </div>
              </div>
            </div>

            {agentError && (
              <div className="rounded-lg border border-red-800/70 bg-red-950/50 px-4 py-3 text-sm text-red-200">
                {agentError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#322C27]">
              <div className="text-xs text-stone-400">
                Uses <span className="font-semibold text-teal-300">{categories.length}</span>{' '}
                existing categories &middot; Respects evergreen recycling rules
              </div>
              <button
                type="submit"
                disabled={isRunningAgent || !goal.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-amber-500 text-stone-950 rounded-lg hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                {isRunningAgent ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Running Autonomous Agent...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    Run Autonomous Plan
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Brand Voice & Cadence Sidebar */}
        <aside className="lg:col-span-4 bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-orange-500 to-teal-500" />
          <div className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-stone-100">Brand Brain</h2>
                <p className="text-xs text-stone-400">Voice &amp; audience rules used by AI</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingBrand((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-200 bg-[#2E261D] hover:bg-[#3A2F23] border border-amber-500/25 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {editingBrand ? 'Cancel' : 'Edit'}
              </button>
            </div>

            {editingBrand ? (
              <form onSubmit={handleBrandSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">Brand Name</label>
                  <input
                    type="text"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    maxLength={120}
                    required
                    className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">Industry</label>
                  <input
                    type="text"
                    value={brandIndustry}
                    onChange={(e) => setBrandIndustry(e.target.value)}
                    maxLength={120}
                    className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">Brand Voice</label>
                  <textarea
                    rows={2}
                    value={brandVoice}
                    onChange={(e) => setBrandVoice(e.target.value)}
                    maxLength={600}
                    className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Target Audience
                  </label>
                  <textarea
                    rows={2}
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    maxLength={600}
                    className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">Website URL</label>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    maxLength={300}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingBrand}
                  className="w-full px-4 py-2 text-xs font-semibold bg-teal-600 text-white rounded-lg hover:bg-teal-500 transition-colors"
                >
                  {savingBrand ? 'Saving...' : 'Save Brand Brain'}
                </button>
              </form>
            ) : (
              <dl className="space-y-4 text-sm">
                <div className="pt-2 border-t border-[#322C27]">
                  <dt className="text-xs font-medium text-amber-400">Brand</dt>
                  <dd className="font-semibold text-stone-100 mt-0.5">{brandProfile.brandName}</dd>
                </div>
                <div className="pt-3 border-t border-[#322C27]">
                  <dt className="text-xs font-medium text-teal-400">Voice &amp; Tone</dt>
                  <dd className="text-stone-300 mt-0.5 leading-relaxed">
                    {brandProfile.brandVoice || 'Clear, practical, and authentic.'}
                  </dd>
                </div>
                <div className="pt-3 border-t border-[#322C27]">
                  <dt className="text-xs font-medium text-indigo-300">Target Audience</dt>
                  <dd className="text-stone-300 mt-0.5 leading-relaxed">
                    {brandProfile.targetAudience || 'Professionals and founders.'}
                  </dd>
                </div>
                <div className="pt-3 border-t border-[#322C27]">
                  <dt className="text-xs font-medium text-stone-400 mb-1.5">Autopilot Cadence</dt>
                  <dd>
                    <div className="flex items-center gap-1 p-1 bg-[#181512] rounded-lg border border-[#2E2925]">
                      {(
                        [
                          { id: 'weekdays', label: 'Weekdays' },
                          { id: 'three_per_week', label: '3x / Wk' },
                          { id: 'daily', label: 'Daily' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onToggleAutopilotSetting(brandProfile.autopilotEnabled, opt.id)
                          }
                          className={`flex-1 px-2 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                            brandProfile.autopilotCadence === opt.id
                              ? 'bg-amber-500 text-stone-950'
                              : 'text-stone-400 hover:text-stone-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </aside>
      </section>

      {/* Latest Agent Run Outcome & Execution Log */}
      {latestRun && (
        <section className="bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
          <div className="h-1 w-full bg-teal-500" />
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#322C27]">
              <div>
                <div className="flex items-center gap-2 text-xs text-stone-400 mb-1">
                  <span
                    className={
                      latestRun.status === 'completed'
                        ? 'font-semibold text-teal-400'
                        : latestRun.status === 'running'
                          ? 'font-semibold text-amber-400'
                          : 'font-semibold text-red-400'
                    }
                  >
                    {latestRun.status === 'completed'
                      ? 'Completed'
                      : latestRun.status === 'running'
                        ? 'Running'
                        : 'Failed'}
                  </span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="font-mono-tabular text-stone-300">
                    {latestRun.postsCreated} posts &middot; {latestRun.categoriesCreated} categories &middot;{' '}
                    {latestRun.slotsCreated} slots
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-stone-100">Latest Autonomous Run</h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab('categories')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#3B342E] text-stone-200 hover:bg-[#2B2521] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Inspect Queues
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('calendar')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-teal-600 text-white hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Open Calendar
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
              <div className="lg:col-span-6 space-y-3">
                <p className="text-xs font-semibold text-amber-400">Objective</p>
                <p className="text-sm font-medium text-stone-100">{latestRun.goal}</p>
                <p className="text-xs font-semibold text-teal-400 pt-2">Strategy Summary</p>
                <p className="text-sm text-stone-300 leading-relaxed">{latestRun.summary}</p>
              </div>

              <div className="lg:col-span-6 bg-[#181512] rounded-xl p-5 border border-[#322C27]">
                <p className="text-xs font-semibold text-stone-300 mb-3">Execution Trace</p>
                <ul className="space-y-2.5">
                  {latestRun.actionsLog.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-stone-200">
                      <Check className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Agent Run History */}
      {agentRuns.length > 1 && (
        <section className="bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#322C27] flex items-center justify-between bg-[#1D1916]">
            <h2 className="text-base font-semibold text-stone-100">Previous Agent Cycles</h2>
            <span className="text-xs text-stone-400 font-mono-tabular">
              {agentRuns.length} total runs
            </span>
          </div>
          <div className="divide-y divide-[#322C27]">
            {agentRuns.slice(1, 6).map((run) => (
              <div
                key={run.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#292420] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-stone-100 truncate">{run.goal}</p>
                  <p className="text-xs text-stone-400 mt-0.5 line-clamp-1">{run.summary}</p>
                </div>
                <div className="flex items-center gap-4 shrink-0 text-xs text-stone-400 font-mono-tabular">
                  <span>{run.postsCreated} posts</span>
                  <button
                    type="button"
                    onClick={() => setGoal(run.goal)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 hover:text-amber-300"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reuse
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
