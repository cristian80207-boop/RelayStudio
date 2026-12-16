import React, { useMemo, useState } from 'react';
import {
  Edit3,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import {
  CategoryColorToken,
  ContentCategory,
  ShareNextMode,
  SocialPost,
} from '../types/workspace';
import {
  CATEGORY_COLOR_BAR,
  CATEGORY_COLOR_TEXT,
  PLATFORM_SPECS,
  ResilientImage,
} from './PlatformMeta';

interface CategoriesViewProps {
  categories: ContentCategory[];
  posts: SocialPost[];
  onCreateCategory: (cat: Omit<ContentCategory, 'id' | 'ownerId'>) => Promise<void>;
  onToggleCategory: (
    categoryId: string,
    updates: Pick<ContentCategory, 'isEvergreen' | 'isPaused' | 'shareNextMode'>
  ) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onEditPost: (post: SocialPost) => void;
  onUpdatePostStatus: (post: SocialPost, status: SocialPost['status']) => Promise<void>;
  onRecycleWithAi: (post: SocialPost) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
  onNewPostInCategory: (categoryId: string) => void;
}

export const CategoriesView: React.FC<CategoriesViewProps> = ({
  categories,
  posts,
  onCreateCategory,
  onToggleCategory,
  onDeleteCategory,
  onEditPost,
  onUpdatePostStatus,
  onRecycleWithAi,
  onDeletePost,
  onNewPostInCategory,
}) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | SocialPost['status']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newColor, setNewColor] = useState<CategoryColorToken>('amber');
  const [newEvergreen, setNewEvergreen] = useState(true);
  const [newTarget, setNewTarget] = useState(3);
  const [creatingCat, setCreatingCat] = useState(false);
  const [recyclingPostId, setRecyclingPostId] = useState<string | null>(null);

  const categoryMap = useMemo(() => {
    const map: Record<string, ContentCategory> = {};
    for (const c of categories) map[c.id] = c;
    return map;
  }, [categories]);

  const postCountByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of posts) {
      counts[p.categoryId] = (counts[p.categoryId] || 0) + 1;
    }
    return counts;
  }, [posts]);

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (selectedCategoryId !== 'all' && p.categoryId !== selectedCategoryId) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.baseContent.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [posts, selectedCategoryId, statusFilter, searchQuery]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreatingCat(true);
    try {
      await onCreateCategory({
        name: newName.trim(),
        description: newDesc.trim(),
        colorToken: newColor,
        isEvergreen: newEvergreen,
        isPaused: false,
        shareNextMode: 'fifo',
        weeklyTarget: newTarget,
      });
      setNewName('');
      setNewDesc('');
      setShowNewCategory(false);
    } finally {
      setCreatingCat(false);
    }
  };

  const handleRecycle = async (post: SocialPost) => {
    setRecyclingPostId(post.id);
    try {
      await onRecycleWithAi(post);
    } finally {
      setRecyclingPostId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-100">
            Content Categories &amp; Evergreen Queues
          </h1>
          <p className="text-sm text-stone-400 mt-1">
            Organize posts by pillar, toggle evergreen recycling, and control queue release order.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewCategory((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-amber-500 text-stone-950 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {showNewCategory ? 'Close Form' : 'New Category'}
        </button>
      </div>

      {showNewCategory && (
        <form
          onSubmit={handleCreateCategory}
          className="bg-[#221E1B] border border-[#342E29] rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-stone-300 mb-1">Category Name</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={80}
              required
              placeholder="e.g., Customer Stories"
              className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-stone-300 mb-1">Description</label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              maxLength={300}
              placeholder="What belongs in this queue?"
              className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-stone-300 mb-1">Color</label>
            <select
              value={newColor}
              onChange={(e) => setNewColor(e.target.value as CategoryColorToken)}
              className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 focus:border-amber-500 focus:outline-none"
            >
              <option value="amber">Amber Gold</option>
              <option value="emerald">Botanical Teal</option>
              <option value="sky">Sky Blue</option>
              <option value="rose">Coral Rose</option>
              <option value="indigo">Cobalt Indigo</option>
              <option value="slate">Espresso Stone</option>
            </select>
          </div>
          <div className="md:col-span-1">
            <label className="block text-xs font-semibold text-stone-300 mb-1">Wk Goal</label>
            <input
              type="number"
              min={0}
              max={21}
              value={newTarget}
              onChange={(e) => setNewTarget(Number(e.target.value))}
              className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 font-mono-tabular focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="md:col-span-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setNewEvergreen((v) => !v)}
              className={`px-3 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap ${
                newEvergreen
                  ? 'bg-teal-950/60 border-teal-600/60 text-teal-200'
                  : 'bg-[#181512] border-[#38312B] text-stone-300'
              }`}
            >
              {newEvergreen ? 'Evergreen' : 'One-Time'}
            </button>
            <button
              type="submit"
              disabled={creatingCat}
              className="flex-1 px-4 py-2 text-xs font-semibold bg-teal-600 text-white rounded-lg hover:bg-teal-500 whitespace-nowrap"
            >
              {creatingCat ? 'Saving...' : 'Create'}
            </button>
          </div>
        </form>
      )}

      {categories.length === 0 ? (
        <div className="bg-[#221E1B] border border-[#342E29] rounded-xl p-10 text-center">
          <h3 className="text-base font-semibold text-stone-100">No content categories yet</h3>
          <p className="text-sm text-stone-400 mt-1 mb-4">
            Create your first evergreen content pillar or run the Autonomous Agent to generate a complete structure.
          </p>
          <button
            type="button"
            onClick={() => setShowNewCategory(true)}
            className="px-4 py-2 text-xs font-semibold bg-amber-500 text-stone-950 rounded-lg hover:bg-amber-400"
          >
            Create First Category
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => {
            const count = postCountByCategory[cat.id] || 0;
            const isSelected = selectedCategoryId === cat.id;
            return (
              <div
                key={cat.id}
                className={`bg-[#221E1B] border rounded-xl overflow-hidden flex flex-col justify-between transition-colors ${
                  isSelected ? 'border-amber-400 ring-2 ring-amber-500/30' : 'border-[#342E29]'
                }`}
              >
                <div className={`h-1.5 w-full ${CATEGORY_COLOR_BAR[cat.colorToken]}`} />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`text-xs font-medium ${CATEGORY_COLOR_TEXT[cat.colorToken]}`}>
                        {cat.isEvergreen ? 'Evergreen Queue' : 'One-Time Stream'} &middot;{' '}
                        {cat.isPaused ? 'Paused' : 'Active'}
                      </span>
                      <span className="text-xs font-mono-tabular font-semibold text-stone-300 shrink-0">
                        {count} posts
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCategoryId(isSelected ? 'all' : cat.id)
                      }
                      className="text-left w-full group"
                    >
                      <h3 className="text-base font-semibold text-stone-100 group-hover:underline">
                        {cat.name}
                      </h3>
                    </button>
                    <p className="text-xs text-stone-400 mt-1.5 leading-relaxed line-clamp-2">
                      {cat.description || 'No description provided.'}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-[#322C27] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onToggleCategory(cat.id, {
                            isEvergreen: cat.isEvergreen,
                            isPaused: !cat.isPaused,
                            shareNextMode: cat.shareNextMode,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-stone-200 bg-[#2C2622] hover:bg-[#38302B] rounded-md transition-colors whitespace-nowrap"
                      >
                        {cat.isPaused ? (
                          <>
                            <Play className="w-3 h-3" /> Resume
                          </>
                        ) : (
                          <>
                            <Pause className="w-3 h-3" /> Pause
                          </>
                        )}
                      </button>

                      <select
                        aria-label={`Queue order for ${cat.name}`}
                        value={cat.shareNextMode}
                        onChange={(e) =>
                          onToggleCategory(cat.id, {
                            isEvergreen: cat.isEvergreen,
                            isPaused: cat.isPaused,
                            shareNextMode: e.target.value as ShareNextMode,
                          })
                        }
                        className="text-xs font-medium text-stone-200 bg-[#2C2622] hover:bg-[#38302B] rounded-md px-2 py-1 border-0 focus:outline-none"
                      >
                        <option value="fifo">FIFO Order</option>
                        <option value="lifo">Newest First</option>
                        <option value="shuffle">Shuffle</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onNewPostInCategory(cat.id)}
                        className="px-2.5 py-1 text-xs font-semibold text-teal-300 hover:bg-teal-950/60 rounded-md transition-colors whitespace-nowrap"
                      >
                        + Post
                      </button>
                      {categories.length > 1 && count === 0 && (
                        <button
                          type="button"
                          onClick={() => onDeleteCategory(cat.id)}
                          aria-label={`Delete ${cat.name}`}
                          className="p-1.5 text-stone-500 hover:text-red-400 rounded-md transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Post Queue List */}
      <section className="bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#322C27] bg-[#1C1917] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#14110F] rounded-lg border border-[#2E2925]">
              {(['all', 'scheduled', 'queued', 'draft', 'published'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === status
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-stone-400 hover:text-stone-100'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
            {selectedCategoryId !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategoryId('all')}
                className="text-xs text-amber-400 hover:text-amber-300 font-semibold px-2 py-1"
              >
                Clear category filter
              </button>
            )}
          </div>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search posts..."
            className="w-full sm:w-64 rounded-lg border border-[#3B342E] bg-[#14110F] px-3 py-1.5 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-500 focus:outline-none"
          />
        </div>

        {filteredPosts.length === 0 ? (
          <div className="p-10 text-center text-sm text-stone-400">
            No posts match your current filters.
          </div>
        ) : (
          <div className="divide-y divide-[#322C27]">
            {filteredPosts.map((post) => {
              const cat = categoryMap[post.categoryId];
              const scheduledDate = post.scheduledAtIso
                ? new Date(post.scheduledAtIso).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Unscheduled';

              return (
                <article
                  key={post.id}
                  className="p-5 sm:p-6 flex flex-col lg:flex-row gap-5 justify-between hover:bg-[#28231F] transition-colors"
                >
                  <div className="flex gap-4 min-w-0 flex-1">
                    {post.mediaUrl && (
                      <ResilientImage
                        src={post.mediaUrl}
                        alt={post.title}
                        className="w-24 h-20 rounded-lg object-cover shrink-0 border border-[#3B342E]"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-stone-400 mb-1">
                        <span className={cat ? `font-semibold ${CATEGORY_COLOR_TEXT[cat.colorToken]}` : ''}>
                          {cat?.name || 'Uncategorized'}
                        </span>
                        <span aria-hidden="true">&middot;</span>
                        <span className="capitalize font-semibold text-stone-200">{post.status}</span>
                        <span aria-hidden="true">&middot;</span>
                        <span className="font-mono-tabular">{scheduledDate}</span>
                        <span aria-hidden="true">&middot;</span>
                        <span className="font-medium text-stone-300">
                          {post.platforms.map((p) => PLATFORM_SPECS[p].shortLabel).join(', ')}
                        </span>
                        {post.isEvergreen && (
                          <>
                            <span aria-hidden="true">&middot;</span>
                            <span className="text-teal-300 font-semibold">
                              Evergreen (Recycled {post.recycleCount}x)
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="text-base font-semibold text-stone-100 truncate">
                        {post.title}
                      </h3>
                      <p className="text-sm text-stone-300 mt-1 line-clamp-2 leading-relaxed">
                        {post.baseContent}
                      </p>
                      {post.aiRationale && (
                        <p className="text-xs text-amber-300/80 mt-2">
                          Agent note: {post.aiRationale}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap lg:flex-col items-start lg:items-end justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-1.5">
                      {post.isEvergreen && (
                        <button
                          type="button"
                          onClick={() => handleRecycle(post)}
                          disabled={recyclingPostId === post.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-amber-500/40 bg-[#2E251A] text-amber-200 hover:bg-[#3A2E20] rounded-lg transition-colors whitespace-nowrap"
                        >
                          {recyclingPostId === post.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                          )}
                          AI Hook Refresh
                        </button>
                      )}
                      {post.status !== 'published' && (
                        <button
                          type="button"
                          onClick={() => onUpdatePostStatus(post, 'published')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-teal-600 text-white hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Publish Now
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditPost(post)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-stone-300 hover:text-white px-2 py-1 rounded-md hover:bg-[#322C27]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePost(post.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-stone-400 hover:text-red-400 px-2 py-1 rounded-md hover:bg-red-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
