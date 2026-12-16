import React, { useMemo } from 'react';
import {
  AgentRun,
  ContentCategory,
  ScheduleSlot,
  SocialPost,
  SocialProfile,
} from '../types/workspace';
import { CATEGORY_COLOR_BAR, PLATFORM_SPECS } from './PlatformMeta';

interface AnalyticsViewProps {
  categories: ContentCategory[];
  posts: SocialPost[];
  profiles: SocialProfile[];
  slots: ScheduleSlot[];
  agentRuns: AgentRun[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  categories,
  posts,
  profiles,
  slots,
  agentRuns,
}) => {
  const stats = useMemo(() => {
    const totalFollowers = profiles.reduce((acc, p) => acc + p.followersCount, 0);
    const avgEngagement =
      profiles.length > 0
        ? profiles.reduce((acc, p) => acc + p.engagementRate, 0) / profiles.length
        : 0;
    const evergreenPosts = posts.filter((p) => p.isEvergreen).length;
    const totalRecycles = posts.reduce((acc, p) => acc + p.recycleCount, 0);
    const activeSlots = slots.filter((s) => s.isActive).length;
    return {
      totalFollowers,
      avgEngagement,
      evergreenPosts,
      totalRecycles,
      activeSlots,
    };
  }, [profiles, posts, slots]);

  const categoryBreakdown = useMemo(() => {
    const maxCount = Math.max(
      1,
      ...categories.map((c) => posts.filter((p) => p.categoryId === c.id).length)
    );
    return categories.map((cat) => {
      const count = posts.filter((p) => p.categoryId === cat.id).length;
      const pct = Math.round((count / maxCount) * 100);
      return { cat, count, pct };
    });
  }, [categories, posts]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-100">
          Workspace Performance &amp; Content Mix
        </h1>
        <p className="text-sm text-stone-400 mt-1">
          Live breakdown of channel reach, evergreen recycling leverage, and weekly queue balance.
        </p>
      </div>

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
          <div className="h-1.5 w-full bg-amber-500" />
          <div className="p-5">
            <p className="text-xs font-medium text-amber-300">Connected Audience</p>
            <p className="text-2xl font-semibold font-mono-tabular text-stone-100 mt-1">
              {stats.totalFollowers.toLocaleString()}
            </p>
            <p className="text-xs text-stone-400 mt-1">
              Across {profiles.filter((p) => p.isActive).length} active channels
            </p>
          </div>
        </div>

        <div className="bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
          <div className="h-1.5 w-full bg-teal-500" />
          <div className="p-5">
            <p className="text-xs font-medium text-teal-300">Average Engagement</p>
            <p className="text-2xl font-semibold font-mono-tabular text-stone-100 mt-1">
              {stats.avgEngagement.toFixed(1)}%
            </p>
            <p className="text-xs text-teal-400 mt-1 font-medium">Weighted across active networks</p>
          </div>
        </div>

        <div className="bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
          <div className="h-1.5 w-full bg-indigo-500" />
          <div className="p-5">
            <p className="text-xs font-medium text-indigo-300">Evergreen Leverage</p>
            <p className="text-2xl font-semibold font-mono-tabular text-stone-100 mt-1">
              {stats.evergreenPosts} / {posts.length}
            </p>
            <p className="text-xs text-stone-400 mt-1 font-mono-tabular">
              {stats.totalRecycles} lifetime recycles
            </p>
          </div>
        </div>

        <div className="bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
          <div className="h-1.5 w-full bg-rose-500" />
          <div className="p-5">
            <p className="text-xs font-medium text-rose-300">Weekly Slot Coverage</p>
            <p className="text-2xl font-semibold font-mono-tabular text-stone-100 mt-1">
              {stats.activeSlots} slots
            </p>
            <p className="text-xs text-stone-400 mt-1 font-mono-tabular">
              {agentRuns.length} autonomous runs logged
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-6 bg-[#221E1B] border border-[#342E29] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-stone-100">Content Pillar Distribution</h2>
            <p className="text-xs text-stone-400 mt-0.5">
              Balanced queues prevent audience fatigue across evergreen and promotional streams.
            </p>
          </div>
          <div className="space-y-4">
            {categoryBreakdown.map(({ cat, count, pct }) => (
              <div key={cat.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-stone-100">{cat.name}</span>
                  <span className="font-mono-tabular text-stone-400">
                    {count} posts &middot; Target {cat.weeklyTarget}/wk
                  </span>
                </div>
                <div className="h-2.5 w-full bg-[#14110F] rounded-full overflow-hidden border border-[#2E2925]">
                  <div
                    className={`h-full rounded-full ${CATEGORY_COLOR_BAR[cat.colorToken]}`}
                    style={{ width: `${Math.max(8, pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#322C27] bg-[#1C1917]">
            <h2 className="text-base font-semibold text-stone-100">Channel Benchmark</h2>
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#322C27] text-xs font-semibold text-stone-400 bg-[#1C1917]">
                <th className="py-2.5 px-6">Network</th>
                <th className="py-2.5 px-4 text-right">Followers</th>
                <th className="py-2.5 px-4 text-right">Eng. Rate</th>
                <th className="py-2.5 px-6 text-right">Queued Posts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#322C27] text-sm">
              {profiles.map((prof) => {
                const postCount = posts.filter((p) => p.platforms.includes(prof.platform)).length;
                const spec = PLATFORM_SPECS[prof.platform];
                return (
                  <tr key={prof.id} className="hover:bg-[#28231F]">
                    <td className={`py-3 px-6 font-semibold ${spec.accentText}`}>
                      {spec.label}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-stone-200">
                      {prof.followersCount.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-teal-300 font-medium">
                      {prof.engagementRate.toFixed(1)}%
                    </td>
                    <td className="py-3 px-6 text-right font-mono-tabular text-stone-100 font-semibold">
                      {postCount}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
};
