import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  FolderKanban,
  LogIn,
  LogOut,
  Menu,
  PenSquare,
  Share2,
  X,
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  AVATAR_URL,
  buildFutureIso,
  createDemoBrandProfile,
  createInitialAgentRuns,
  createInitialCategories,
  createInitialPosts,
  createInitialScheduleSlots,
  createInitialSocialProfiles,
  DEMO_OWNER_ID,
  GENERATED_MEDIA_LIBRARY,
} from './lib/seedData';
import {
  completeAgentRunDoc,
  createAgentRunDoc,
  createCategoryDoc,
  createPostDoc,
  createScheduleSlotDoc,
  createSocialProfileDoc,
  deleteCategoryDoc,
  deletePostDoc,
  deleteScheduleSlotDoc,
  deleteSocialProfileDoc,
  ensureUserWorkspaceSeeded,
  makeSafeId,
  toggleCategoryStateDoc,
  toggleScheduleSlotDoc,
  toggleSocialProfileDoc,
  updateAutopilotSettings,
  updateBrandSettings,
  updatePostContentDoc,
  updatePostStatusDoc,
} from './lib/workspaceService';
import {
  AgentRun,
  AutopilotCadence,
  CategoryColorToken,
  ContentCategory,
  ScheduleSlot,
  ShareNextMode,
  SocialPlatform,
  SocialPost,
  SocialProfile,
  UserProfile,
  WorkspaceTab,
} from './types/workspace';
import { AutopilotView } from './components/AutopilotView';
import { CategoriesView } from './components/CategoriesView';
import { CalendarView } from './components/CalendarView';
import { ComposerView } from './components/ComposerView';
import { ProfilesView } from './components/ProfilesView';
import { AnalyticsView } from './components/AnalyticsView';
import { GuideView } from './components/GuideView';
import { ResilientImage } from './components/PlatformMeta';

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'autopilot', label: 'Autonomous Agent', icon: Bot },
  { id: 'categories', label: 'Categories & Queues', icon: FolderKanban },
  { id: 'calendar', label: 'Schedule & Calendar', icon: CalendarDays },
  { id: 'composer', label: 'Post Studio', icon: PenSquare },
  { id: 'profiles', label: 'Social Profiles', icon: Share2 },
  { id: 'analytics', label: 'Performance', icon: BarChart3 },
  { id: 'guide', label: 'How It Works', icon: BookOpen },
];

const VALID_COLORS: CategoryColorToken[] = ['amber', 'emerald', 'sky', 'rose', 'slate', 'indigo'];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('autopilot');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [brandProfile, setBrandProfile] = useState<UserProfile>(() => createDemoBrandProfile());
  const [categories, setCategories] = useState<ContentCategory[]>(() =>
    createInitialCategories(DEMO_OWNER_ID)
  );
  const [profiles, setProfiles] = useState<SocialProfile[]>(() =>
    createInitialSocialProfiles(DEMO_OWNER_ID)
  );
  const [posts, setPosts] = useState<SocialPost[]>(() => createInitialPosts(DEMO_OWNER_ID));
  const [slots, setSlots] = useState<ScheduleSlot[]>(() =>
    createInitialScheduleSlots(DEMO_OWNER_ID)
  );
  const [agentRuns, setAgentRuns] = useState<AgentRun[]>(() =>
    createInitialAgentRuns(DEMO_OWNER_ID)
  );

  const [editingPost, setEditingPost] = useState<SocialPost | null>(null);
  const [composerCategoryId, setComposerCategoryId] = useState<string | undefined>(undefined);
  const [isRunningAgent, setIsRunningAgent] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        try {
          await ensureUserWorkspaceSeeded({
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
          });
        } catch (err) {
          console.error('Workspace bootstrap error:', err);
        }
      } else {
        setBrandProfile(createDemoBrandProfile());
        setCategories(createInitialCategories(DEMO_OWNER_ID));
        setProfiles(createInitialSocialProfiles(DEMO_OWNER_ID));
        setPosts(createInitialPosts(DEMO_OWNER_ID));
        setSlots(createInitialScheduleSlots(DEMO_OWNER_ID));
        setAgentRuns(createInitialAgentRuns(DEMO_OWNER_ID));
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !authUser) return;
    const uid = authUser.uid;

    const unsubUser = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setBrandProfile({
            uid: d.uid || uid,
            email: d.email || authUser.email || '',
            displayName: d.displayName || authUser.displayName || 'Workspace Owner',
            photoURL: d.photoURL || authUser.photoURL || AVATAR_URL,
            brandName:
              !d.brandName || d.brandName === 'Aethel Hardware & Craft'
                ? 'Relay Studio'
                : d.brandName,
            brandIndustry: d.brandIndustry || '',
            brandVoice: d.brandVoice || '',
            targetAudience: d.targetAudience || '',
            websiteUrl: d.websiteUrl || '',
            autopilotEnabled: Boolean(d.autopilotEnabled),
            autopilotCadence: d.autopilotCadence || 'weekdays',
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const unsubCategories = onSnapshot(
      query(collection(db, 'categories'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setCategories(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ContentCategory, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'categories')
    );

    const unsubProfiles = onSnapshot(
      query(collection(db, 'socialProfiles'), where('ownerId', '==', uid), limit(25)),
      (snap) => {
        setProfiles(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SocialProfile, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'socialProfiles')
    );

    const unsubPosts = onSnapshot(
      query(collection(db, 'posts'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setPosts(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SocialPost, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'posts')
    );

    const unsubSlots = onSnapshot(
      query(collection(db, 'scheduleSlots'), where('ownerId', '==', uid), limit(80)),
      (snap) => {
        setSlots(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ScheduleSlot, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'scheduleSlots')
    );

    const unsubRuns = onSnapshot(
      query(collection(db, 'agentRuns'), where('ownerId', '==', uid), limit(20)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            goal: data.goal,
            status: data.status,
            summary: data.summary,
            postsCreated: data.postsCreated,
            categoriesCreated: data.categoriesCreated,
            slotsCreated: data.slotsCreated,
            actionsLog: data.actionsLog || [],
            createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : undefined,
          } as AgentRun;
        });
        list.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
        setAgentRuns(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'agentRuns')
    );

    return () => {
      unsubUser();
      unsubCategories();
      unsubProfiles();
      unsubPosts();
      unsubSlots();
      unsubRuns();
    };
  }, [authReady, authUser]);

  const activePlatforms = useMemo(
    () => profiles.filter((p) => p.isActive).map((p) => p.platform),
    [profiles]
  );

  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      showToast('Signed in. Workspace synced to cloud.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sign-in cancelled.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutUser();
      showToast('Signed out. Viewing local preview workspace.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRunAutopilot = async (params: {
    goal: string;
    horizonDays: number;
    useWebResearch: boolean;
    targetPlatforms: SocialPlatform[];
  }) => {
    setAgentError(null);
    setIsRunningAgent(true);
    const uid = authUser?.uid;
    let activeRunId: string | null = null;

    try {
      if (uid) {
        activeRunId = await createAgentRunDoc(uid, {
          goal: params.goal,
          status: 'running',
          summary: 'Autonomous agent executing strategy and drafting content...',
          postsCreated: 0,
          categoriesCreated: 0,
          slotsCreated: 0,
          actionsLog: ['Initialized autonomous social campaign cycle'],
        });
      }

      const res = await fetch('/api/agent/autopilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: params.goal,
          brandProfile,
          existingCategories: categories,
          connectedPlatforms: params.targetPlatforms,
          horizonDays: params.horizonDays,
          useWebResearch: params.useWebResearch,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Autonomous agent run failed.');
      }

      const nameToCategoryId: Record<string, string> = {};
      for (const existing of categories) {
        nameToCategoryId[existing.name.toLowerCase()] = existing.id;
      }

      const newCategoriesList: ContentCategory[] = [];
      let categoriesCreated = 0;

      if (Array.isArray(data.categories)) {
        for (const catSpec of data.categories.slice(0, 4)) {
          const normName = String(catSpec.name || '').trim();
          if (!normName) continue;
          const existingMatch = nameToCategoryId[normName.toLowerCase()];
          if (existingMatch) continue;

          const colorToken: CategoryColorToken = VALID_COLORS.includes(catSpec.colorToken)
            ? catSpec.colorToken
            : 'amber';
          const catPayload: Omit<ContentCategory, 'id' | 'ownerId'> = {
            name: normName.slice(0, 80),
            description: String(catSpec.description || '').slice(0, 300),
            colorToken,
            isEvergreen: Boolean(catSpec.isEvergreen ?? true),
            isPaused: false,
            shareNextMode: (['fifo', 'lifo', 'shuffle'].includes(catSpec.shareNextMode)
              ? catSpec.shareNextMode
              : 'fifo') as ShareNextMode,
            weeklyTarget: Math.min(21, Math.max(1, Number(catSpec.weeklyTarget) || 3)),
          };

          if (uid) {
            const newId = await createCategoryDoc(uid, catPayload);
            nameToCategoryId[normName.toLowerCase()] = newId;
          } else {
            const localId = makeSafeId('cat');
            nameToCategoryId[normName.toLowerCase()] = localId;
            newCategoriesList.push({ id: localId, ownerId: DEMO_OWNER_ID, ...catPayload });
          }
          categoriesCreated++;
        }
      }

      const fallbackCategoryId =
        Object.values(nameToCategoryId)[0] || categories[0]?.id || newCategoriesList[0]?.id;

      const newSlotsList: ScheduleSlot[] = [];
      let slotsCreated = 0;
      if (Array.isArray(data.scheduleSlots) && fallbackCategoryId) {
        for (const slotSpec of data.scheduleSlots.slice(0, 8)) {
          const catKey = String(slotSpec.categoryName || '').toLowerCase();
          const catId = nameToCategoryId[catKey] || fallbackCategoryId;
          const slotPayload: Omit<ScheduleSlot, 'id' | 'ownerId'> = {
            categoryId: catId,
            dayOfWeek: Math.min(6, Math.max(0, Number(slotSpec.dayOfWeek) || 1)),
            timeSlot: String(slotSpec.timeSlot || '09:00').slice(0, 10),
            platforms:
              Array.isArray(slotSpec.platforms) && slotSpec.platforms.length > 0
                ? slotSpec.platforms
                : params.targetPlatforms,
            isActive: true,
          };

          if (uid) {
            await createScheduleSlotDoc(uid, slotPayload);
          } else {
            newSlotsList.push({ id: makeSafeId('slot'), ownerId: DEMO_OWNER_ID, ...slotPayload });
          }
          slotsCreated++;
        }
      }

      const newPostsList: SocialPost[] = [];
      let postsCreated = 0;
      if (Array.isArray(data.posts) && fallbackCategoryId) {
        for (let idx = 0; idx < data.posts.slice(0, 8).length; idx++) {
          const pSpec = data.posts[idx];
          const catKey = String(pSpec.categoryName || '').toLowerCase();
          const catId = nameToCategoryId[catKey] || fallbackCategoryId;
          const mediaChoice = GENERATED_MEDIA_LIBRARY[idx % GENERATED_MEDIA_LIBRARY.length];

          const postPayload: Omit<SocialPost, 'id' | 'ownerId'> = {
            categoryId: catId,
            title: String(pSpec.title || 'Autonomous Post').slice(0, 140),
            baseContent: String(pSpec.baseContent || '').slice(0, 3000),
            platforms:
              Array.isArray(pSpec.platforms) && pSpec.platforms.length > 0
                ? pSpec.platforms
                : params.targetPlatforms,
            variants: pSpec.variants || {},
            hashtags: Array.isArray(pSpec.hashtags) ? pSpec.hashtags.slice(0, 15) : [],
            mediaUrl: mediaChoice.url,
            mediaPrompt: String(pSpec.mediaPrompt || '').slice(0, 500),
            status: brandProfile.autopilotEnabled ? 'scheduled' : 'queued',
            isEvergreen: Boolean(pSpec.isEvergreen ?? true),
            recycleCount: 0,
            scheduledAtIso: buildFutureIso(
              Math.max(0, Number(pSpec.dayOffset) || idx),
              String(pSpec.timeSlot || '09:30')
            ),
            aiRationale: String(pSpec.aiRationale || '').slice(0, 400),
            firstComment: String(pSpec.firstComment || '').slice(0, 500),
          };

          if (uid) {
            await createPostDoc(uid, postPayload);
          } else {
            newPostsList.push({ id: makeSafeId('post'), ownerId: DEMO_OWNER_ID, ...postPayload });
          }
          postsCreated++;
        }
      }

      const actionsLog: string[] = Array.isArray(data.actionsLog)
        ? data.actionsLog.slice(0, 20)
        : ['Generated multi-platform strategy and scheduled posts'];

      if (uid && activeRunId) {
        await completeAgentRunDoc(activeRunId, {
          status: 'completed',
          summary: String(data.strategySummary || 'Autonomous plan completed.'),
          postsCreated,
          categoriesCreated,
          slotsCreated,
          actionsLog,
        });
      } else {
        if (newCategoriesList.length > 0) setCategories((prev) => [...prev, ...newCategoriesList]);
        if (newSlotsList.length > 0) setSlots((prev) => [...prev, ...newSlotsList]);
        if (newPostsList.length > 0) setPosts((prev) => [...newPostsList, ...prev]);
        setAgentRuns((prev) => [
          {
            id: makeSafeId('run'),
            ownerId: DEMO_OWNER_ID,
            goal: params.goal,
            status: 'completed',
            summary: String(data.strategySummary || 'Autonomous plan completed.'),
            postsCreated,
            categoriesCreated,
            slotsCreated,
            actionsLog,
            createdAtIso: new Date().toISOString(),
          },
          ...prev,
        ]);
      }

      showToast(
        `Autonomous Agent created ${postsCreated} posts across ${params.targetPlatforms.length} networks.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Autonomous agent encountered an error.';
      setAgentError(msg);
      if (uid && activeRunId) {
        await completeAgentRunDoc(activeRunId, {
          status: 'failed',
          summary: msg,
          postsCreated: 0,
          categoriesCreated: 0,
          slotsCreated: 0,
          actionsLog: ['Run aborted due to error'],
        });
      }
    } finally {
      setIsRunningAgent(false);
    }
  };

  const handleSaveBrandProfile = async (updates: Partial<UserProfile>) => {
    if (authUser) {
      await updateBrandSettings(authUser.uid, updates);
    } else {
      setBrandProfile((prev) => ({ ...prev, ...updates }));
    }
    showToast('Brand Brain updated.');
  };

  const handleToggleAutopilotSetting = async (enabled: boolean, cadence: AutopilotCadence) => {
    if (authUser) {
      await updateAutopilotSettings(authUser.uid, enabled, cadence);
    } else {
      setBrandProfile((prev) => ({
        ...prev,
        autopilotEnabled: enabled,
        autopilotCadence: cadence,
      }));
    }
    showToast(enabled ? 'Autopilot mode enabled.' : 'Switched to manual review mode.');
  };

  const handleCreateCategory = async (cat: Omit<ContentCategory, 'id' | 'ownerId'>) => {
    if (authUser) {
      await createCategoryDoc(authUser.uid, cat);
    } else {
      setCategories((prev) => [...prev, { id: makeSafeId('cat'), ownerId: DEMO_OWNER_ID, ...cat }]);
    }
    showToast(`Created category "${cat.name}".`);
  };

  const handleToggleCategory = async (
    categoryId: string,
    updates: Pick<ContentCategory, 'isEvergreen' | 'isPaused' | 'shareNextMode'>
  ) => {
    if (authUser) {
      await toggleCategoryStateDoc(categoryId, updates);
    } else {
      setCategories((prev) =>
        prev.map((c) => (c.id === categoryId ? { ...c, ...updates } : c))
      );
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (authUser) {
      await deleteCategoryDoc(categoryId);
    } else {
      setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    }
    showToast('Category deleted.');
  };

  const handleSavePost = async (
    postData: Omit<SocialPost, 'id' | 'ownerId'>,
    existingId?: string
  ) => {
    if (authUser) {
      if (existingId) {
        await updatePostContentDoc(existingId, postData);
        await updatePostStatusDoc(
          existingId,
          postData.status,
          postData.scheduledAtIso,
          postData.recycleCount
        );
      } else {
        await createPostDoc(authUser.uid, postData);
      }
    } else {
      if (existingId) {
        setPosts((prev) =>
          prev.map((p) => (p.id === existingId ? { ...p, ...postData } : p))
        );
      } else {
        setPosts((prev) => [{ id: makeSafeId('post'), ownerId: DEMO_OWNER_ID, ...postData }, ...prev]);
      }
    }
    setEditingPost(null);
    setActiveTab('categories');
    showToast(existingId ? 'Post updated.' : 'Post saved to queue.');
  };

  const handleUpdatePostStatus = async (post: SocialPost, status: SocialPost['status']) => {
    const nextRecycle =
      status === 'published' && post.isEvergreen ? post.recycleCount + 1 : post.recycleCount;
    if (authUser) {
      await updatePostStatusDoc(post.id, status, post.scheduledAtIso, nextRecycle);
    } else {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, status, recycleCount: nextRecycle } : p
        )
      );
    }
    showToast(
      status === 'published' ? 'Post published to connected channels.' : 'Post status updated.'
    );
  };

  const handleReschedulePost = async (post: SocialPost, newIso: string) => {
    if (authUser) {
      await updatePostStatusDoc(post.id, 'scheduled', newIso, post.recycleCount);
    } else {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, status: 'scheduled', scheduledAtIso: newIso } : p
        )
      );
    }
    showToast('Post scheduled onto calendar.');
  };

  const handleRecycleWithAi = async (post: SocialPost) => {
    try {
      const res = await fetch('/api/agent/recycle-optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ post, brandProfile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not refresh evergreen hook.');

      const refreshed: SocialPost = {
        ...post,
        title: data.title || post.title,
        baseContent: data.baseContent || post.baseContent,
        variants: data.variants || post.variants,
        aiRationale: data.aiRationale || post.aiRationale,
        recycleCount: post.recycleCount + 1,
        status: 'scheduled',
      };

      if (authUser) {
        await updatePostContentDoc(post.id, refreshed);
        await updatePostStatusDoc(
          post.id,
          'scheduled',
          post.scheduledAtIso,
          refreshed.recycleCount
        );
      } else {
        setPosts((prev) => prev.map((p) => (p.id === post.id ? refreshed : p)));
      }
      showToast('Evergreen hook refreshed with AI.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to refresh post.');
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (authUser) {
      await deletePostDoc(postId);
    } else {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    }
    showToast('Post removed.');
  };

  const handleCreateSlot = async (slot: Omit<ScheduleSlot, 'id' | 'ownerId'>) => {
    if (authUser) {
      await createScheduleSlotDoc(authUser.uid, slot);
    } else {
      setSlots((prev) => [...prev, { id: makeSafeId('slot'), ownerId: DEMO_OWNER_ID, ...slot }]);
    }
    showToast('Weekly schedule slot added.');
  };

  const handleToggleSlot = async (slotId: string, isActive: boolean) => {
    if (authUser) {
      await toggleScheduleSlotDoc(slotId, isActive);
    } else {
      setSlots((prev) => prev.map((s) => (s.id === slotId ? { ...s, isActive } : s)));
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    if (authUser) {
      await deleteScheduleSlotDoc(slotId);
    } else {
      setSlots((prev) => prev.filter((s) => s.id !== slotId));
    }
  };

  const handleCreateProfile = async (prof: Omit<SocialProfile, 'id' | 'ownerId'>) => {
    if (authUser) {
      await createSocialProfileDoc(authUser.uid, prof);
    } else {
      setProfiles((prev) => [...prev, { id: makeSafeId('prof'), ownerId: DEMO_OWNER_ID, ...prof }]);
    }
    showToast(`Connected ${prof.displayName}.`);
  };

  const handleToggleProfile = async (
    profileId: string,
    isActive: boolean,
    postingWindow: string
  ) => {
    if (authUser) {
      await toggleSocialProfileDoc(profileId, isActive, postingWindow);
    } else {
      setProfiles((prev) =>
        prev.map((p) => (p.id === profileId ? { ...p, isActive, postingWindow } : p))
      );
    }
  };

  const handleDeleteProfile = async (profileId: string) => {
    if (authUser) {
      await deleteSocialProfileDoc(profileId);
    } else {
      setProfiles((prev) => prev.filter((p) => p.id !== profileId));
    }
    showToast('Channel disconnected.');
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Workspace';

  return (
    <div className="min-h-screen bg-[#14110F] text-stone-100 flex">
      {/* Mobile Drawer Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Rich Espresso Charcoal Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-[#1C1917] text-stone-100 border-r border-[#2E2925] flex flex-col justify-between transition-transform duration-150 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Wordmark */}
          <div className="h-16 px-6 border-b border-[#2E2925] flex items-center justify-between">
            <button
              type="button"
              onClick={() => setActiveTab('autopilot')}
              className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
            >
              <span className="w-8 h-8 rounded-lg bg-amber-500 text-stone-950 flex items-center justify-center shrink-0">
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 8h9l-3-3" />
                  <path d="M20 16h-9l3 3" />
                  <circle cx="18" cy="8" r="2" fill="currentColor" stroke="none" />
                  <circle cx="6" cy="16" r="2" fill="currentColor" stroke="none" />
                </svg>
              </span>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                Relay
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1 text-stone-400 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav className="p-3 space-y-1" aria-label="Workspace navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-amber-500 text-stone-950 font-semibold'
                      : 'text-stone-300 hover:text-white hover:bg-[#292420]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-stone-950' : 'text-amber-400/80'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account & Cloud Sync Footer */}
        <div className="p-4 border-t border-[#2E2925] space-y-3 bg-[#171412]">
          <div className="flex items-center gap-3">
            <ResilientImage
              src={brandProfile.photoURL || AVATAR_URL}
              alt={brandProfile.displayName}
              className="w-9 h-9 rounded-full object-cover border border-amber-500/40 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {brandProfile.displayName}
              </p>
              <p className="text-[11px] text-amber-300/90 truncate">
                {authUser ? 'Cloud Sync Active' : 'Local Preview Mode'}
              </p>
            </div>
          </div>

          {authUser ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={handleSignOut}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium border border-[#38312B] text-stone-200 hover:bg-[#292420] rounded-lg transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={handleSignIn}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold bg-amber-500 text-stone-950 hover:bg-amber-400 rounded-lg transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              {authBusy ? 'Connecting...' : 'Sign in with Google'}
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#14110F]">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-[#1C1917]/95 backdrop-blur border-b border-[#2E2925] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-stone-300 hover:text-white"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-amber-400 font-medium hidden sm:inline">
                {brandProfile.brandName}
              </span>
              <span className="text-stone-600 hidden sm:inline">/</span>
              <span className="font-semibold text-stone-100 truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'guide'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-[#221E1B] border-[#342E29] text-stone-300 hover:text-white hover:bg-[#292420]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Guide
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingPost(null);
                setComposerCategoryId(categories[0]?.id);
                setActiveTab('composer');
              }}
              className="px-4 py-2 text-xs font-semibold bg-teal-600 text-white rounded-lg hover:bg-teal-500 transition-colors whitespace-nowrap shrink-0"
            >
              Compose Post
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-8 max-w-[1280px] w-full mx-auto">
          {activeTab === 'autopilot' && (
            <AutopilotView
              brandProfile={brandProfile}
              categories={categories}
              agentRuns={agentRuns}
              activePlatforms={activePlatforms}
              isRunningAgent={isRunningAgent}
              agentError={agentError}
              onRunAutopilot={handleRunAutopilot}
              onSaveBrandProfile={handleSaveBrandProfile}
              onToggleAutopilotSetting={handleToggleAutopilotSetting}
              onNavigateTab={(t) => setActiveTab(t)}
            />
          )}

          {activeTab === 'categories' && (
            <CategoriesView
              categories={categories}
              posts={posts}
              onCreateCategory={handleCreateCategory}
              onToggleCategory={handleToggleCategory}
              onDeleteCategory={handleDeleteCategory}
              onEditPost={(post) => {
                setEditingPost(post);
                setActiveTab('composer');
              }}
              onUpdatePostStatus={handleUpdatePostStatus}
              onRecycleWithAi={handleRecycleWithAi}
              onDeletePost={handleDeletePost}
              onNewPostInCategory={(catId) => {
                setEditingPost(null);
                setComposerCategoryId(catId);
                setActiveTab('composer');
              }}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              categories={categories}
              posts={posts}
              slots={slots}
              onCreateSlot={handleCreateSlot}
              onToggleSlot={handleToggleSlot}
              onDeleteSlot={handleDeleteSlot}
              onEditPost={(post) => {
                setEditingPost(post);
                setActiveTab('composer');
              }}
              onReschedulePost={handleReschedulePost}
            />
          )}

          {activeTab === 'composer' && (
            <ComposerView
              categories={categories}
              brandProfile={brandProfile}
              editingPost={editingPost}
              initialCategoryId={composerCategoryId}
              onSavePost={handleSavePost}
              onCancelEdit={() => setEditingPost(null)}
            />
          )}

          {activeTab === 'profiles' && (
            <ProfilesView
              profiles={profiles}
              onCreateProfile={handleCreateProfile}
              onToggleProfile={handleToggleProfile}
              onDeleteProfile={handleDeleteProfile}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              categories={categories}
              posts={posts}
              profiles={profiles}
              slots={slots}
              agentRuns={agentRuns}
            />
          )}

          {activeTab === 'guide' && (
            <GuideView
              isSignedIn={Boolean(authUser)}
              categoriesCount={categories.length}
              postsCount={posts.length}
              slotsCount={slots.length}
              activeProfilesCount={activePlatforms.length}
              onNavigateTab={(t) => setActiveTab(t)}
            />
          )}
        </main>
      </div>

      {/* Transient Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#1C1917] text-amber-100 text-xs font-medium px-4 py-3 rounded-lg shadow-lg border border-amber-500/40"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
