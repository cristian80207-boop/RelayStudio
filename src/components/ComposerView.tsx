import React, { useEffect, useState } from 'react';
import { Loader2, Save, Send, Wand2 } from 'lucide-react';
import {
  ContentCategory,
  PlatformVariants,
  SocialPlatform,
  SocialPost,
  UserProfile,
} from '../types/workspace';
import { ALL_PLATFORMS, PLATFORM_SPECS, ResilientImage } from './PlatformMeta';
import { AVATAR_URL, GENERATED_MEDIA_LIBRARY } from '../lib/seedData';

interface ComposerViewProps {
  categories: ContentCategory[];
  brandProfile: UserProfile;
  editingPost: SocialPost | null;
  initialCategoryId?: string;
  onSavePost: (
    postData: Omit<SocialPost, 'id' | 'ownerId'>,
    existingId?: string
  ) => Promise<void>;
  onCancelEdit: () => void;
}

export const ComposerView: React.FC<ComposerViewProps> = ({
  categories,
  brandProfile,
  editingPost,
  initialCategoryId,
  onSavePost,
  onCancelEdit,
}) => {
  const [categoryId, setCategoryId] = useState(
    editingPost?.categoryId || initialCategoryId || categories[0]?.id || ''
  );
  const [title, setTitle] = useState(editingPost?.title || '');
  const [baseContent, setBaseContent] = useState(editingPost?.baseContent || '');
  const [platforms, setPlatforms] = useState<SocialPlatform[]>(
    editingPost?.platforms || ['linkedin', 'x', 'instagram']
  );
  const [variants, setVariants] = useState<PlatformVariants>(editingPost?.variants || {});
  const [activeNetworkTab, setActiveNetworkTab] = useState<'master' | SocialPlatform>('master');
  const [hashtagsText, setHashtagsText] = useState(
    editingPost?.hashtags?.join(' ') || '#BrandCraft #Workflow'
  );
  const [firstComment, setFirstComment] = useState(editingPost?.firstComment || '');
  const [mediaUrl, setMediaUrl] = useState(
    editingPost?.mediaUrl || GENERATED_MEDIA_LIBRARY[0].url
  );
  const [mediaPrompt, setMediaPrompt] = useState(editingPost?.mediaPrompt || '');
  const [isEvergreen, setIsEvergreen] = useState(editingPost?.isEvergreen ?? true);
  const [aiRationale, setAiRationale] = useState(editingPost?.aiRationale || '');
  const [scheduledLocal, setScheduledLocal] = useState(() => {
    const iso = editingPost?.scheduledAtIso || new Date(Date.now() + 86400000).toISOString();
    return iso.slice(0, 16);
  });

  const [aiTopic, setAiTopic] = useState('');
  const [aiTone, setAiTone] = useState('Architectural & Practical');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingPost) {
      setCategoryId(editingPost.categoryId);
      setTitle(editingPost.title);
      setBaseContent(editingPost.baseContent);
      setPlatforms(editingPost.platforms);
      setVariants(editingPost.variants || {});
      setHashtagsText(editingPost.hashtags.join(' '));
      setFirstComment(editingPost.firstComment);
      setMediaUrl(editingPost.mediaUrl || '');
      setMediaPrompt(editingPost.mediaPrompt || '');
      setIsEvergreen(editingPost.isEvergreen);
      setAiRationale(editingPost.aiRationale || '');
      if (editingPost.scheduledAtIso) {
        setScheduledLocal(editingPost.scheduledAtIso.slice(0, 16));
      }
    }
  }, [editingPost]);

  const togglePlatform = (p: SocialPlatform) => {
    setPlatforms((prev) => {
      if (prev.includes(p)) {
        if (prev.length === 1) return prev;
        if (activeNetworkTab === p) setActiveNetworkTab('master');
        return prev.filter((x) => x !== p);
      }
      return [...prev, p];
    });
  };

  const handleAiCopilot = async () => {
    if (!aiTopic.trim() && !baseContent.trim()) {
      setAiError('Enter a topic prompt or write a rough draft first.');
      return;
    }
    setAiError(null);
    setIsGenerating(true);
    try {
      const catName = categories.find((c) => c.id === categoryId)?.name || 'General';
      const res = await fetch('/api/agent/compose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: aiTopic.trim(),
          baseDraft: baseContent.trim(),
          categoryName: catName,
          brandProfile,
          platforms,
          tone: aiTone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI Copilot request failed.');
      }

      if (data.title) setTitle(data.title);
      if (data.baseContent) setBaseContent(data.baseContent);
      if (data.variants) setVariants(data.variants);
      if (Array.isArray(data.hashtags)) setHashtagsText(data.hashtags.join(' '));
      if (typeof data.firstComment === 'string') setFirstComment(data.firstComment);
      if (typeof data.mediaPrompt === 'string') setMediaPrompt(data.mediaPrompt);
      if (typeof data.aiRationale === 'string') setAiRationale(data.aiRationale);
      if (platforms.length > 0) setActiveNetworkTab(platforms[0]);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI Copilot.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePersist = async (status: SocialPost['status']) => {
    if (!baseContent.trim() || categories.length === 0) return;
    setSaving(true);
    try {
      const parsedTags = hashtagsText
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => (t.startsWith('#') ? t : `#${t}`))
        .slice(0, 15);

      const scheduledAtIso = scheduledLocal
        ? new Date(scheduledLocal).toISOString()
        : new Date().toISOString();

      await onSavePost(
        {
          categoryId: categoryId || categories[0].id,
          title: title.trim() || baseContent.trim().slice(0, 60),
          baseContent: baseContent.trim(),
          platforms,
          variants,
          hashtags: parsedTags,
          mediaUrl,
          mediaPrompt,
          status,
          isEvergreen,
          recycleCount: editingPost?.recycleCount ?? 0,
          scheduledAtIso,
          aiRationale,
          firstComment: firstComment.trim(),
        },
        editingPost?.id
      );
    } finally {
      setSaving(false);
    }
  };

  const previewPlatform: SocialPlatform =
    activeNetworkTab === 'master' ? platforms[0] || 'linkedin' : activeNetworkTab;
  const activeText =
    activeNetworkTab === 'master'
      ? baseContent
      : variants[activeNetworkTab] ?? baseContent;
  const charLimit =
    activeNetworkTab === 'master' ? 3000 : PLATFORM_SPECS[activeNetworkTab].charLimit;

  const previewCopy = (variants[previewPlatform] || baseContent || 'Your post preview will appear here as you compose.').trim();
  const previewSpec = PLATFORM_SPECS[previewPlatform];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-100">
            {editingPost ? 'Edit Multi-Platform Post' : 'Post Studio & AI Copilot'}
          </h1>
          <p className="text-sm text-stone-400 mt-1">
            Craft once, tailor copy per network, and preview native feed rendering side by side.
          </p>
        </div>
        {editingPost && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="px-3.5 py-2 text-xs font-semibold text-stone-200 bg-[#2C2622] hover:bg-[#38302B] rounded-lg"
          >
            New Blank Post
          </button>
        )}
      </div>

      {/* Copilot Command Strip */}
      <section className="bg-gradient-to-r from-[#2A2016] via-[#241E19] to-[#142926] border border-amber-500/30 rounded-xl p-5 space-y-3">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-6">
            <label htmlFor="copilot-topic" className="block text-xs font-semibold text-amber-300 mb-1">
              AI Copilot Topic or Angle
            </label>
            <input
              id="copilot-topic"
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="e.g., Why intentional studio lighting improves afternoon deep work..."
              className="w-full rounded-lg border border-[#3B342E] bg-[#14110F] px-3.5 py-2 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="lg:col-span-3">
            <label htmlFor="copilot-tone" className="block text-xs font-semibold text-amber-300 mb-1">
              Tone Adaptation
            </label>
            <select
              id="copilot-tone"
              value={aiTone}
              onChange={(e) => setAiTone(e.target.value)}
              className="w-full rounded-lg border border-[#3B342E] bg-[#14110F] px-3 py-2 text-sm text-stone-100"
            >
              <option>Architectural &amp; Practical</option>
              <option>Contrarian &amp; High-Signal</option>
              <option>Warm Founder Story</option>
              <option>Educational Step-by-Step</option>
            </select>
          </div>
          <div className="lg:col-span-3">
            <button
              type="button"
              onClick={handleAiCopilot}
              disabled={isGenerating}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold bg-amber-500 text-stone-950 rounded-lg hover:bg-amber-400 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Tailoring Networks...
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  Generate &amp; Tailor
                </>
              )}
            </button>
          </div>
        </div>
        {aiError && <p className="text-xs text-red-300 font-medium">{aiError}</p>}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-[#221E1B] border border-[#342E29] rounded-xl p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1">
                Content Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1">
                Internal Post Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={140}
                placeholder="Short reference title"
                className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 placeholder:text-stone-500"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-stone-300 mb-2">Target Networks</p>
            <div className="flex flex-wrap gap-1.5">
              {ALL_PLATFORMS.map((p) => {
                const selected = platforms.includes(p);
                const spec = PLATFORM_SPECS[p];
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatform(p)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      selected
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

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1 p-1 bg-[#14110F] border border-[#2E2925] rounded-lg overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setActiveNetworkTab('master')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap ${
                    activeNetworkTab === 'master'
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-stone-400 hover:text-stone-100'
                  }`}
                >
                  Master Copy
                </button>
                {platforms.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setActiveNetworkTab(p)}
                    className={`px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap ${
                      activeNetworkTab === p
                        ? 'bg-amber-500 text-stone-950'
                        : 'text-stone-400 hover:text-stone-100'
                    }`}
                  >
                    {PLATFORM_SPECS[p].label}
                  </button>
                ))}
              </div>
              <span
                className={`text-xs font-mono-tabular ${
                  activeText.length > charLimit ? 'text-red-400 font-semibold' : 'text-stone-400'
                }`}
              >
                {activeText.length} / {charLimit}
              </span>
            </div>

            <textarea
              rows={7}
              value={activeText}
              onChange={(e) => {
                const val = e.target.value;
                if (activeNetworkTab === 'master') {
                  setBaseContent(val);
                } else {
                  setVariants((prev) => ({ ...prev, [activeNetworkTab]: val }));
                }
              }}
              placeholder={
                activeNetworkTab === 'master'
                  ? 'Write your core social post here...'
                  : `Tailor copy specifically for ${PLATFORM_SPECS[activeNetworkTab].label}...`
              }
              className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-4 py-3 text-sm text-stone-100 placeholder:text-stone-500 leading-relaxed focus:border-amber-500 focus:outline-none"
            />
            {activeNetworkTab !== 'master' && (
              <p className="text-xs text-teal-300 mt-1.5 font-medium">
                Tip: {PLATFORM_SPECS[activeNetworkTab].bestPractice}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1">Hashtags</label>
              <input
                type="text"
                value={hashtagsText}
                onChange={(e) => setHashtagsText(e.target.value)}
                placeholder="#Design #Craft #Productivity"
                className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 placeholder:text-stone-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1">
                First Comment (Links / Follow-up)
              </label>
              <input
                type="text"
                value={firstComment}
                onChange={(e) => setFirstComment(e.target.value)}
                maxLength={500}
                placeholder="Optional first comment..."
                className="w-full rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-2 text-sm text-stone-100 placeholder:text-stone-500"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-stone-300 mb-2">Studio Media Asset</p>
            <div className="grid grid-cols-4 gap-2.5">
              {GENERATED_MEDIA_LIBRARY.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMediaUrl(item.url)}
                  className={`rounded-lg overflow-hidden border text-left transition-all ${
                    mediaUrl === item.url
                      ? 'border-amber-400 ring-2 ring-amber-500/40'
                      : 'border-[#38312B] hover:border-stone-500'
                  }`}
                >
                  <ResilientImage
                    src={item.url}
                    alt={item.label}
                    className="w-full h-16 object-cover"
                  />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setMediaUrl('')}
                className={`rounded-lg border h-16 flex items-center justify-center text-xs font-semibold ${
                  mediaUrl === ''
                    ? 'border-amber-400 bg-[#2D2318] text-amber-200'
                    : 'border-[#38312B] bg-[#181512] text-stone-400 hover:bg-[#292420]'
                }`}
              >
                Text Only
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-[#322C27] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="datetime-local"
                value={scheduledLocal}
                onChange={(e) => setScheduledLocal(e.target.value)}
                className="rounded-lg border border-[#3B342E] bg-[#181512] px-3 py-1.5 text-xs font-mono-tabular text-stone-100"
              />
              <button
                type="button"
                onClick={() => setIsEvergreen((v) => !v)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                  isEvergreen
                    ? 'bg-teal-950/60 border-teal-600/60 text-teal-200'
                    : 'bg-[#181512] border-[#38312B] text-stone-400'
                }`}
              >
                {isEvergreen ? 'Evergreen Recycling On' : 'One-Time Post'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving || !baseContent.trim()}
                onClick={() => handlePersist('draft')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#3B342E] text-stone-200 hover:bg-[#2C2622] rounded-lg disabled:opacity-50 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                Save Draft
              </button>
              <button
                type="button"
                disabled={saving || !baseContent.trim()}
                onClick={() => handlePersist('scheduled')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-teal-600 text-white hover:bg-teal-500 rounded-lg disabled:opacity-50 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Schedule Post'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Live Network Preview */}
        <aside className="lg:col-span-5 bg-[#221E1B] border border-[#342E29] rounded-xl overflow-hidden">
          <div className={`h-1.5 w-full ${previewSpec.accentBg}`} />
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#322C27] pb-3">
              <span className="text-xs font-medium text-stone-400">Live Network Preview</span>
              <span className={`text-xs font-semibold ${previewSpec.accentText}`}>
                {previewSpec.label}
              </span>
            </div>

            <div className="rounded-xl border border-[#342E29] bg-[#181512] p-5 space-y-4">
              <div className="flex items-center gap-3">
                <ResilientImage
                  src={brandProfile.photoURL || AVATAR_URL}
                  alt={brandProfile.brandName}
                  className="w-10 h-10 rounded-full object-cover border border-amber-500/40"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-stone-100 truncate">
                    {brandProfile.brandName}
                  </p>
                  <p className="text-xs text-stone-400">
                    {previewSpec.label} &middot; Scheduled Preview
                  </p>
                </div>
              </div>

              <p className="text-sm text-stone-200 whitespace-pre-line leading-relaxed">
                {previewCopy}
              </p>

              {hashtagsText.trim() && (
                <p className="text-xs font-semibold text-teal-300">{hashtagsText}</p>
              )}

              {mediaUrl && (
                <ResilientImage
                  src={mediaUrl}
                  alt={title || 'Post visual preview'}
                  className="w-full h-52 object-cover rounded-lg border border-[#342E29]"
                />
              )}

              {firstComment.trim() && (
                <div className="pt-3 border-t border-[#2E2925] text-xs text-stone-300">
                  <span className="font-semibold text-stone-100">First Comment: </span>
                  {firstComment}
                </div>
              )}
            </div>

            {aiRationale && (
              <div className="rounded-lg bg-[#2A2218] border border-amber-500/30 p-4 text-xs text-amber-200 leading-relaxed">
                <span className="font-semibold text-amber-300">Agent Rationale: </span>
                {aiRationale}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
