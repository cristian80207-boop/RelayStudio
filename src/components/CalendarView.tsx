import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, Clock, Edit3, Plus, Trash2 } from 'lucide-react';
import {
  ContentCategory,
  ScheduleSlot,
  SocialPlatform,
  SocialPost,
} from '../types/workspace';
import {
  ALL_PLATFORMS,
  CATEGORY_COLOR_BAR,
  CATEGORY_COLOR_SURFACE,
  CATEGORY_COLOR_TEXT,
  DAY_NAMES,
  FULL_DAY_NAMES,
  PLATFORM_SPECS,
} from './PlatformMeta';

interface CalendarViewProps {
  categories: ContentCategory[];
  posts: SocialPost[];
  slots: ScheduleSlot[];
  onCreateSlot: (slot: Omit<ScheduleSlot, 'id' | 'ownerId'>) => Promise<void>;
  onToggleSlot: (slotId: string, isActive: boolean) => Promise<void>;
  onDeleteSlot: (slotId: string) => Promise<void>;
  onEditPost: (post: SocialPost) => void;
  onReschedulePost: (post: SocialPost, newIso: string) => Promise<void>;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  categories,
  posts,
  slots,
  onCreateSlot,
  onToggleSlot,
  onDeleteSlot,
  onEditPost,
  onReschedulePost,
}) => {
  const [subTab, setSubTab] = useState<'upcoming' | 'matrix'>('upcoming');
  const [showAddSlot, setShowAddSlot] = useState(false);

  const [slotCategoryId, setSlotCategoryId] = useState(categories[0]?.id || '');
  const [slotDay, setSlotDay] = useState(1);
  const [slotTime, setSlotTime] = useState('09:00');
  const [slotPlatforms, setSlotPlatforms] = useState<SocialPlatform[]>(['linkedin', 'x']);
  const [savingSlot, setSavingSlot] = useState(false);

  const categoryMap = useMemo(() => {
    const map: Record<string, ContentCategory> = {};
    for (const c of categories) map[c.id] = c;
    return map;
  }, [categories]);

  const upcomingDays = useMemo(() => {
    const days: { dateKey: string; label: string; subLabel: string; posts: SocialPost[] }[] = [];
    const base = new Date();
    base.setHours(0, 0, 0, 0);

    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const dateKey = d.toISOString().slice(0, 10);
      const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAY_NAMES[d.getDay()];
      const subLabel = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const dayPosts = posts
        .filter((p) => p.scheduledAtIso && p.scheduledAtIso.slice(0, 10) === dateKey)
        .sort((a, b) => a.scheduledAtIso.localeCompare(b.scheduledAtIso));
      days.push({ dateKey, label, subLabel, posts: dayPosts });
    }
    return days;
  }, [posts]);

  const unscheduledQueued = useMemo(
    () => posts.filter((p) => p.status === 'queued' || !p.scheduledAtIso),
    [posts]
  );

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    const catId = slotCategoryId || categories[0]?.id;
    if (!catId) return;
    setSavingSlot(true);
    try {
      await onCreateSlot({
        categoryId: catId,
        dayOfWeek: slotDay,
        timeSlot: slotTime,
        platforms: slotPlatforms.length > 0 ? slotPlatforms : ['linkedin'],
        isActive: true,
      });
      setShowAddSlot(false);
    } finally {
      setSavingSlot(false);
    }
  };

  const toggleSlotPlatform = (p: SocialPlatform) => {
    setSlotPlatforms((prev) =>
      prev.includes(p) ? (prev.length > 1 ? prev.filter((x) => x !== p) : prev) : [...prev, p]
    );
  };

  const orderedWeekDays = [1, 2, 3, 4, 5, 6, 0];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-100">
            Schedule &amp; Weekly Posting Matrix
          </h1>
          <p className="text-sm text-stone-400 mt-1">
            Review upcoming scheduled dates or configure recurring category time slots.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#1C1917] border border-[#2E2925] rounded-lg">
            <button
              type="button"
              onClick={() => setSubTab('upcoming')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'upcoming'
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-stone-400 hover:text-stone-100'
              }`}
            >
              7-Day Calendar
            </button>
            <button
              type="button"
              onClick={() => setSubTab('matrix')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'matrix'
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-stone-400 hover:text-stone-100'
              }`}
            >
              Recurring Slot Matrix
            </button>
          </div>

          {subTab === 'matrix' && (
            <button
              type="button"
              onClick={() => setShowAddSlot((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-amber-500 text-stone-950 rounded-lg hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Time Slot
            </button>
          )}
        </div>
      </div>

      {subTab === 'upcoming' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4">
            {upcomingDays.map((day, idx) => (
              <div
                key={day.dateKey}
                className={`bg-[#221E1B] border rounded-xl overflow-hidden flex flex-col min-h-[260px] ${
                  idx === 0 ? 'border-amber-500/70' : 'border-[#342E29]'
                }`}
              >
                <div
                  className={`px-4 py-3 border-b flex items-baseline justify-between ${
                    idx === 0
                      ? 'bg-[#2D2318] border-amber-500/30'
                      : 'bg-[#1C1917] border-[#322C27]'
                  }`}
                >
                  <span className="text-sm font-semibold text-stone-100">{day.label}</span>
                  <span className="text-xs font-mono-tabular text-stone-400">{day.subLabel}</span>
                </div>

                <div className="p-3.5 flex-1 flex flex-col">
                  {day.posts.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-center py-6">
                      <span className="text-xs text-stone-500">Open slot</span>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {day.posts.map((post) => {
                        const cat = categoryMap[post.categoryId];
                        const timeStr = new Date(post.scheduledAtIso).toLocaleTimeString(undefined, {
                          hour: '2-digit',
                          minute: '2-digit',
                        });

                        return (
                          <div
                            key={post.id}
                            className={`rounded-lg border overflow-hidden ${
                              cat
                                ? CATEGORY_COLOR_SURFACE[cat.colorToken]
                                : 'bg-[#181512] border-[#38312B]'
                            }`}
                          >
                            {cat && (
                              <div className={`h-1 w-full ${CATEGORY_COLOR_BAR[cat.colorToken]}`} />
                            )}
                            <div className="p-3">
                              <div className="flex items-center justify-between gap-1 text-[11px] font-mono-tabular text-stone-400 mb-1">
                                <span className="font-semibold text-stone-200">{timeStr}</span>
                                <span className="capitalize">{post.status}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => onEditPost(post)}
                                className="text-left text-xs font-semibold text-stone-100 hover:underline line-clamp-2"
                              >
                                {post.title}
                              </button>
                              <div className="mt-2 flex items-center justify-between text-[11px] text-stone-300">
                                <span className="truncate font-medium">
                                  {post.platforms.map((p) => PLATFORM_SPECS[p].shortLabel).join(' · ')}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onEditPost(post)}
                                  aria-label={`Edit ${post.title}`}
                                  className="text-stone-400 hover:text-white shrink-0"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {unscheduledQueued.length > 0 && (
            <section className="bg-[#221E1B] border border-[#342E29] rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold text-stone-100">
                    Queued Posts Awaiting Slot Assignment
                  </h2>
                  <p className="text-xs text-stone-400">
                    Assign a quick tomorrow slot or open in Post Studio.
                  </p>
                </div>
                <span className="text-xs font-mono-tabular font-semibold text-amber-400">
                  {unscheduledQueued.length} queued
                </span>
              </div>
              <div className="divide-y divide-[#322C27]">
                {unscheduledQueued.map((post) => (
                  <div
                    key={post.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-stone-100 truncate">{post.title}</p>
                      <p className="text-xs text-stone-400">
                        {categoryMap[post.categoryId]?.name || 'General'} &middot;{' '}
                        {post.platforms.map((p) => PLATFORM_SPECS[p].label).join(', ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const d = new Date();
                          d.setDate(d.getDate() + 1);
                          d.setHours(10, 0, 0, 0);
                          onReschedulePost(post, d.toISOString());
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-teal-600/50 bg-teal-950/60 text-teal-200 hover:bg-teal-900/60 rounded-lg whitespace-nowrap"
                      >
                        <CalendarIcon className="w-3.5 h-3.5" />
                        Schedule Tomorrow 10:00
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditPost(post)}
                        className="px-3 py-1.5 text-xs font-semibold text-stone-200 bg-[#2C2622] hover:bg-[#38302B] rounded-lg whitespace-nowrap"
                      >
                        Open Studio
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {showAddSlot && (
            <form
              onSubmit={handleAddSlot}
              className="bg-[#221E1B] border border-[#342E29] rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
            >
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-stone-300 mb-1">Category</label>
                <select
                  value={slotCategoryId || categories[0]?.id || ''}
                  onChange={(e) => setSlotCategoryId(e.target.value)}
                  className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-stone-300 mb-1">Day</label>
                <select
                  value={slotDay}
                  onChange={(e) => setSlotDay(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100"
                >
                  {FULL_DAY_NAMES.map((name, idx) => (
                    <option key={idx} value={idx}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-stone-300 mb-1">Time</label>
                <input
                  type="time"
                  value={slotTime}
                  onChange={(e) => setSlotTime(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 font-mono-tabular"
                />
              </div>
              <div className="md:col-span-3">
                <p className="block text-xs font-semibold text-stone-300 mb-1">Platforms</p>
                <div className="flex flex-wrap gap-1">
                  {ALL_PLATFORMS.map((p) => {
                    const spec = PLATFORM_SPECS[p];
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => toggleSlotPlatform(p)}
                        className={`px-2 py-1 text-[11px] font-semibold rounded border ${
                          slotPlatforms.includes(p)
                            ? `${spec.accentBg} ${spec.accentBorder} text-white`
                            : 'bg-[#181512] border-[#38312B] text-stone-300'
                        }`}
                      >
                        {spec.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={savingSlot || categories.length === 0}
                  className="w-full px-4 py-2 text-xs font-semibold bg-teal-600 text-white rounded-lg hover:bg-teal-500"
                >
                  {savingSlot ? 'Adding...' : 'Save Slot'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4">
            {orderedWeekDays.map((dayIndex) => {
              const daySlots = slots
                .filter((s) => s.dayOfWeek === dayIndex)
                .sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));

              return (
                <div
                  key={dayIndex}
                  className="bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden flex flex-col min-h-[240px]"
                >
                  <div className="px-4 py-3 bg-[#1C1917] border-b border-[#322C27] flex items-center justify-between">
                    <span className="text-sm font-semibold text-stone-100">
                      {FULL_DAY_NAMES[dayIndex]}
                    </span>
                    <span className="text-xs font-mono-tabular text-stone-400">
                      {daySlots.length}
                    </span>
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col">
                    {daySlots.length === 0 ? (
                      <div className="flex-1 flex items-center justify-center text-xs text-stone-500">
                        No recurring slots
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {daySlots.map((slot) => {
                          const cat = categoryMap[slot.categoryId];
                          return (
                            <div
                              key={slot.id}
                              className={`rounded-lg border overflow-hidden transition-opacity ${
                                slot.isActive ? 'opacity-100' : 'opacity-45'
                              } ${
                                cat
                                  ? CATEGORY_COLOR_SURFACE[cat.colorToken]
                                  : 'border-[#38312B] bg-[#181512]'
                              }`}
                            >
                              {cat && (
                                <div className={`h-1 w-full ${CATEGORY_COLOR_BAR[cat.colorToken]}`} />
                              )}
                              <div className="p-3">
                                <div className="flex items-center justify-between gap-1 mb-1">
                                  <span className="inline-flex items-center gap-1 text-xs font-mono-tabular font-semibold text-stone-100">
                                    <Clock className="w-3 h-3 text-stone-400" />
                                    {slot.timeSlot}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteSlot(slot.id)}
                                    aria-label="Remove slot"
                                    className="text-stone-400 hover:text-red-400"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                                <span
                                  className={`block text-xs font-semibold truncate ${
                                    cat ? CATEGORY_COLOR_TEXT[cat.colorToken] : 'text-stone-300'
                                  }`}
                                >
                                  {cat?.name || 'Category'}
                                </span>
                                <div className="mt-2 flex items-center justify-between text-[11px] text-stone-300">
                                  <span className="font-medium">
                                    {slot.platforms.map((p) => PLATFORM_SPECS[p].shortLabel).join(' · ')}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onToggleSlot(slot.id, !slot.isActive)}
                                    className="font-semibold text-stone-200 hover:text-white"
                                  >
                                    {slot.isActive ? 'Active' : 'Paused'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
