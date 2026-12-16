import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { SocialPlatform, SocialProfile } from '../types/workspace';
import { ALL_PLATFORMS, PLATFORM_SPECS } from './PlatformMeta';

interface ProfilesViewProps {
  profiles: SocialProfile[];
  onCreateProfile: (profile: Omit<SocialProfile, 'id' | 'ownerId'>) => Promise<void>;
  onToggleProfile: (profileId: string, isActive: boolean, postingWindow: string) => Promise<void>;
  onDeleteProfile: (profileId: string) => Promise<void>;
}

export const ProfilesView: React.FC<ProfilesViewProps> = ({
  profiles,
  onCreateProfile,
  onToggleProfile,
  onDeleteProfile,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const [platform, setPlatform] = useState<SocialPlatform>('facebook');
  const [handle, setHandle] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [followersCount] = useState(4200);
  const [postingWindow, setPostingWindow] = useState('10:30 AM');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handle.trim() || !displayName.trim()) return;
    setSaving(true);
    try {
      await onCreateProfile({
        platform,
        handle: handle.trim(),
        displayName: displayName.trim(),
        followersCount: Math.max(0, followersCount),
        engagementRate: 3.8,
        isActive: true,
        postingWindow: postingWindow.trim() || '09:00 AM',
      });
      setHandle('');
      setDisplayName('');
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-100">
            Connected Social Profiles
          </h1>
          <p className="text-sm text-stone-400 mt-1">
            Manage publishing channels, preferred daily windows, and active autopilot destinations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-amber-500 text-stone-950 rounded-lg hover:bg-amber-400 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {showAdd ? 'Close' : 'Connect Channel'}
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#221E1B] border border-[#342E29] rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-stone-300 mb-1">Network</label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
              className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100"
            >
              {ALL_PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {PLATFORM_SPECS[p].label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-stone-300 mb-1">Account Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={100}
              required
              placeholder="Relay Studio"
              className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 placeholder:text-stone-500"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-stone-300 mb-1">Handle</label>
            <input
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              maxLength={100}
              required
              placeholder="@relaystudio"
              className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 placeholder:text-stone-500"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-stone-300 mb-1">Best Window</label>
            <input
              type="text"
              value={postingWindow}
              onChange={(e) => setPostingWindow(e.target.value)}
              maxLength={40}
              className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 font-mono-tabular"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full px-4 py-2 text-xs font-semibold bg-teal-600 text-white rounded-lg hover:bg-teal-500"
            >
              {saving ? 'Connecting...' : 'Add Profile'}
            </button>
          </div>
        </form>
      )}

      {profiles.length === 0 ? (
        <div className="bg-[#221E1B] border border-[#342E29] rounded-xl p-10 text-center text-sm text-stone-400">
          No social channels connected yet. Click Connect Channel above to add one.
        </div>
      ) : (
        <div className="bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#322C27] text-xs font-semibold text-stone-400 bg-[#1C1917]">
                  <th className="py-3 px-6">Channel</th>
                  <th className="py-3 px-4">Handle</th>
                  <th className="py-3 px-4 text-right">Audience</th>
                  <th className="py-3 px-4 text-right">Engagement</th>
                  <th className="py-3 px-4">Optimal Window</th>
                  <th className="py-3 px-4">Autopilot Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#322C27] text-sm">
                {profiles.map((prof) => {
                  const spec = PLATFORM_SPECS[prof.platform];
                  return (
                    <tr key={prof.id} className="hover:bg-[#28231F] transition-colors">
                      <td className="py-3.5 px-6 font-semibold text-stone-100">
                        <span className={spec.accentText}>{spec.label}</span>
                        <span className="block text-xs font-normal text-stone-400">
                          {prof.displayName}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-stone-300 font-mono-tabular text-xs">
                        {prof.handle}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular text-stone-100">
                        {prof.followersCount.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular text-teal-300 font-medium">
                        {prof.engagementRate.toFixed(1)}%
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular text-xs text-stone-300">
                        {prof.postingWindow}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleProfile(prof.id, !prof.isActive, prof.postingWindow)
                          }
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md border ${
                            prof.isActive
                              ? 'bg-teal-950/60 border-teal-600/50 text-teal-200'
                              : 'bg-[#181512] border-[#38312B] text-stone-400'
                          }`}
                        >
                          {prof.isActive ? 'Active' : 'Paused'}
                        </button>
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteProfile(prof.id)}
                          aria-label={`Remove ${prof.displayName}`}
                          className="p-1.5 text-stone-400 hover:text-red-400 rounded-md"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
