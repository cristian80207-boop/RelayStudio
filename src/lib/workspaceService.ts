import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AgentRun,
  ContentCategory,
  PlatformVariants,
  ScheduleSlot,
  SocialPlatform,
  SocialPost,
  SocialProfile,
  UserProfile,
} from '../types/workspace';
import {
  createInitialAgentRuns,
  createInitialCategories,
  createInitialPosts,
  createInitialScheduleSlots,
  createInitialSocialProfiles,
} from './seedData';

const VALID_PLATFORMS: SocialPlatform[] = [
  'linkedin',
  'x',
  'instagram',
  'facebook',
  'threads',
  'tiktok',
];

const VALID_COLORS = ['amber', 'emerald', 'sky', 'rose', 'slate', 'indigo'] as const;

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function sanitizePlatforms(platforms: unknown): SocialPlatform[] {
  if (!Array.isArray(platforms)) return ['linkedin'];
  const filtered = platforms.filter((p): p is SocialPlatform =>
    VALID_PLATFORMS.includes(p as SocialPlatform)
  );
  return filtered.length > 0 ? Array.from(new Set(filtered)).slice(0, 6) : ['linkedin'];
}

function sanitizeVariants(variants: unknown): PlatformVariants {
  if (!variants || typeof variants !== 'object') return {};
  const input = variants as Record<string, unknown>;
  const out: PlatformVariants = {};
  if (typeof input.linkedin === 'string' && input.linkedin.trim()) {
    out.linkedin = input.linkedin.trim().slice(0, 3000);
  }
  if (typeof input.x === 'string' && input.x.trim()) {
    out.x = input.x.trim().slice(0, 600);
  }
  if (typeof input.instagram === 'string' && input.instagram.trim()) {
    out.instagram = input.instagram.trim().slice(0, 2200);
  }
  if (typeof input.facebook === 'string' && input.facebook.trim()) {
    out.facebook = input.facebook.trim().slice(0, 3000);
  }
  if (typeof input.threads === 'string' && input.threads.trim()) {
    out.threads = input.threads.trim().slice(0, 600);
  }
  if (typeof input.tiktok === 'string' && input.tiktok.trim()) {
    out.tiktok = input.tiktok.trim().slice(0, 2200);
  }
  return out;
}

function sanitizeHashtags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];
  return tags
    .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
    .map((t) => {
      const clean = t.trim().slice(0, 64);
      return clean.startsWith('#') ? clean : `#${clean}`;
    })
    .slice(0, 15);
}

export async function ensureUserWorkspaceSeeded(authUser: {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}): Promise<void> {
  const userRef = doc(db, 'users', authUser.uid);
  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${authUser.uid}`);
  }

  if (snap && snap.exists()) {
    const existingData = snap.data();
    if (existingData?.brandName === 'Aethel Hardware & Craft') {
      try {
        await updateDoc(userRef, {
          brandName: 'Relay Studio',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${authUser.uid}`);
      }
    }
    return;
  }

  const profilePayload = {
    uid: authUser.uid,
    email: clampStr(authUser.email || `${authUser.uid}@relay.app`, 200),
    displayName: clampStr(authUser.displayName || 'Workspace Owner', 100),
    photoURL: clampStr(authUser.photoURL || '', 500),
    brandName: 'Relay Studio',
    brandIndustry: 'Minimalist Workspace Hardware',
    brandVoice: 'Architectural, calm, high-signal, practical without hype.',
    targetAudience: 'Design-led founders, industrial designers, and remote creative directors.',
    websiteUrl: '',
    autopilotEnabled: true,
    autopilotCadence: 'weekdays',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userRef, profilePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${authUser.uid}`);
  }

  // Commit categories FIRST so posts and scheduleSlots pass ownsCategory() rules
  const categories = createInitialCategories(authUser.uid).map((c) => ({
    ...c,
    id: makeSafeId(`cat_${c.id}`),
  }));
  const categoryIdMap: Record<string, string> = {
    cat_evergreen_craft: categories[0].id,
    cat_product_drops: categories[1].id,
    cat_studio_culture: categories[2].id,
  };

  const catBatch = writeBatch(db);
  for (const cat of categories) {
    catBatch.set(doc(db, 'categories', cat.id), {
      ownerId: authUser.uid,
      name: clampStr(cat.name, 80, 'General'),
      description: clampStr(cat.description, 300),
      colorToken: cat.colorToken,
      isEvergreen: cat.isEvergreen,
      isPaused: cat.isPaused,
      shareNextMode: cat.shareNextMode,
      weeklyTarget: cat.weeklyTarget,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const prof of createInitialSocialProfiles(authUser.uid)) {
    const profId = makeSafeId(`prof_${prof.platform}`);
    catBatch.set(doc(db, 'socialProfiles', profId), {
      ownerId: authUser.uid,
      platform: prof.platform,
      handle: clampStr(prof.handle, 100),
      displayName: clampStr(prof.displayName, 100),
      followersCount: Math.max(0, Math.round(prof.followersCount)),
      engagementRate: Number(prof.engagementRate),
      isActive: prof.isActive,
      postingWindow: clampStr(prof.postingWindow, 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const run of createInitialAgentRuns(authUser.uid)) {
    const runId = makeSafeId('run_init');
    catBatch.set(doc(db, 'agentRuns', runId), {
      ownerId: authUser.uid,
      goal: clampStr(run.goal, 500),
      status: run.status,
      summary: clampStr(run.summary, 2000),
      postsCreated: run.postsCreated,
      categoriesCreated: run.categoriesCreated,
      slotsCreated: run.slotsCreated,
      actionsLog: run.actionsLog.slice(0, 20).map((a) => clampStr(a, 300)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await catBatch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'categories/seed');
  }

  const childBatch = writeBatch(db);
  for (const slot of createInitialScheduleSlots(authUser.uid)) {
    const slotId = makeSafeId('slot');
    childBatch.set(doc(db, 'scheduleSlots', slotId), {
      ownerId: authUser.uid,
      categoryId: categoryIdMap[slot.categoryId] || categories[0].id,
      dayOfWeek: slot.dayOfWeek,
      timeSlot: clampStr(slot.timeSlot, 10, '09:00'),
      platforms: sanitizePlatforms(slot.platforms),
      isActive: slot.isActive,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const post of createInitialPosts(authUser.uid)) {
    const postId = makeSafeId('post');
    childBatch.set(doc(db, 'posts', postId), {
      ownerId: authUser.uid,
      categoryId: categoryIdMap[post.categoryId] || categories[0].id,
      title: clampStr(post.title, 140, 'Untitled Post'),
      baseContent: clampStr(post.baseContent, 3000, 'Draft post'),
      platforms: sanitizePlatforms(post.platforms),
      variants: sanitizeVariants(post.variants),
      hashtags: sanitizeHashtags(post.hashtags),
      mediaUrl: clampStr(post.mediaUrl, 500),
      mediaPrompt: clampStr(post.mediaPrompt, 500),
      status: post.status,
      isEvergreen: post.isEvergreen,
      recycleCount: post.recycleCount,
      scheduledAtIso: clampStr(post.scheduledAtIso, 40),
      aiRationale: clampStr(post.aiRationale, 400),
      firstComment: clampStr(post.firstComment, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await childBatch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'posts/seed');
  }
}

export async function updateBrandSettings(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      'displayName' | 'photoURL' | 'brandName' | 'brandIndustry' | 'brandVoice' | 'targetAudience' | 'websiteUrl'
    >
  >
): Promise<void> {
  const ref = doc(db, 'users', uid);
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) payload.displayName = clampStr(updates.displayName, 100, 'Owner');
    if (updates.photoURL !== undefined) payload.photoURL = clampStr(updates.photoURL, 500);
    if (updates.brandName !== undefined) payload.brandName = clampStr(updates.brandName, 120, 'My Brand');
    if (updates.brandIndustry !== undefined) payload.brandIndustry = clampStr(updates.brandIndustry, 120);
    if (updates.brandVoice !== undefined) payload.brandVoice = clampStr(updates.brandVoice, 600);
    if (updates.targetAudience !== undefined) payload.targetAudience = clampStr(updates.targetAudience, 600);
    if (updates.websiteUrl !== undefined) payload.websiteUrl = clampStr(updates.websiteUrl, 300);
    await updateDoc(ref, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateAutopilotSettings(
  uid: string,
  autopilotEnabled: boolean,
  autopilotCadence: UserProfile['autopilotCadence']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      autopilotEnabled,
      autopilotCadence,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function createCategoryDoc(
  ownerId: string,
  cat: Omit<ContentCategory, 'id' | 'ownerId'>
): Promise<string> {
  const id = makeSafeId('cat');
  const color = VALID_COLORS.includes(cat.colorToken) ? cat.colorToken : 'amber';
  try {
    await setDoc(doc(db, 'categories', id), {
      ownerId,
      name: clampStr(cat.name, 80, 'Untitled Category'),
      description: clampStr(cat.description, 300),
      colorToken: color,
      isEvergreen: Boolean(cat.isEvergreen),
      isPaused: Boolean(cat.isPaused),
      shareNextMode: cat.shareNextMode || 'fifo',
      weeklyTarget: Math.min(21, Math.max(0, Math.round(cat.weeklyTarget || 2))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `categories/${id}`);
  }
}

export async function toggleCategoryStateDoc(
  categoryId: string,
  updates: Pick<ContentCategory, 'isEvergreen' | 'isPaused' | 'shareNextMode'>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'categories', categoryId), {
      isEvergreen: updates.isEvergreen,
      isPaused: updates.isPaused,
      shareNextMode: updates.shareNextMode,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `categories/${categoryId}`);
  }
}

export async function deleteCategoryDoc(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function createPostDoc(
  ownerId: string,
  post: Omit<SocialPost, 'id' | 'ownerId'>
): Promise<string> {
  const id = makeSafeId('post');
  try {
    await setDoc(doc(db, 'posts', id), {
      ownerId,
      categoryId: post.categoryId,
      title: clampStr(post.title, 140, 'Untitled Post'),
      baseContent: clampStr(post.baseContent, 3000, 'Draft'),
      platforms: sanitizePlatforms(post.platforms),
      variants: sanitizeVariants(post.variants),
      hashtags: sanitizeHashtags(post.hashtags),
      mediaUrl: clampStr(post.mediaUrl, 500),
      mediaPrompt: clampStr(post.mediaPrompt, 500),
      status: post.status,
      isEvergreen: Boolean(post.isEvergreen),
      recycleCount: Math.max(0, Math.round(post.recycleCount || 0)),
      scheduledAtIso: clampStr(post.scheduledAtIso, 40),
      aiRationale: clampStr(post.aiRationale, 400),
      firstComment: clampStr(post.firstComment, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `posts/${id}`);
  }
}

export async function updatePostContentDoc(
  postId: string,
  post: Pick<
    SocialPost,
    | 'title'
    | 'baseContent'
    | 'platforms'
    | 'variants'
    | 'hashtags'
    | 'mediaUrl'
    | 'mediaPrompt'
    | 'firstComment'
    | 'isEvergreen'
  >
): Promise<void> {
  try {
    await updateDoc(doc(db, 'posts', postId), {
      title: clampStr(post.title, 140, 'Untitled Post'),
      baseContent: clampStr(post.baseContent, 3000, 'Draft'),
      platforms: sanitizePlatforms(post.platforms),
      variants: sanitizeVariants(post.variants),
      hashtags: sanitizeHashtags(post.hashtags),
      mediaUrl: clampStr(post.mediaUrl, 500),
      mediaPrompt: clampStr(post.mediaPrompt, 500),
      firstComment: clampStr(post.firstComment, 500),
      isEvergreen: Boolean(post.isEvergreen),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function updatePostStatusDoc(
  postId: string,
  status: SocialPost['status'],
  scheduledAtIso: string,
  recycleCount: number
): Promise<void> {
  try {
    await updateDoc(doc(db, 'posts', postId), {
      status,
      scheduledAtIso: clampStr(scheduledAtIso, 40),
      recycleCount: Math.max(0, Math.round(recycleCount)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function deletePostDoc(postId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `posts/${postId}`);
  }
}

export async function createScheduleSlotDoc(
  ownerId: string,
  slot: Omit<ScheduleSlot, 'id' | 'ownerId'>
): Promise<string> {
  const id = makeSafeId('slot');
  try {
    await setDoc(doc(db, 'scheduleSlots', id), {
      ownerId,
      categoryId: slot.categoryId,
      dayOfWeek: Math.min(6, Math.max(0, Math.round(slot.dayOfWeek))),
      timeSlot: clampStr(slot.timeSlot, 10, '09:00'),
      platforms: sanitizePlatforms(slot.platforms),
      isActive: Boolean(slot.isActive),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `scheduleSlots/${id}`);
  }
}

export async function toggleScheduleSlotDoc(slotId: string, isActive: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'scheduleSlots', slotId), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `scheduleSlots/${slotId}`);
  }
}

export async function deleteScheduleSlotDoc(slotId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'scheduleSlots', slotId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `scheduleSlots/${slotId}`);
  }
}

export async function createSocialProfileDoc(
  ownerId: string,
  profile: Omit<SocialProfile, 'id' | 'ownerId'>
): Promise<string> {
  const id = makeSafeId(`prof_${profile.platform}`);
  try {
    await setDoc(doc(db, 'socialProfiles', id), {
      ownerId,
      platform: profile.platform,
      handle: clampStr(profile.handle, 100, '@brand'),
      displayName: clampStr(profile.displayName, 100, 'Brand Channel'),
      followersCount: Math.max(0, Math.round(profile.followersCount || 0)),
      engagementRate: Number(profile.engagementRate || 0),
      isActive: Boolean(profile.isActive),
      postingWindow: clampStr(profile.postingWindow, 40, '09:00 AM'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `socialProfiles/${id}`);
  }
}

export async function toggleSocialProfileDoc(
  profileId: string,
  isActive: boolean,
  postingWindow: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'socialProfiles', profileId), {
      isActive,
      postingWindow: clampStr(postingWindow, 40, '09:00 AM'),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `socialProfiles/${profileId}`);
  }
}

export async function deleteSocialProfileDoc(profileId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'socialProfiles', profileId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `socialProfiles/${profileId}`);
  }
}

export async function createAgentRunDoc(
  ownerId: string,
  run: Omit<AgentRun, 'id' | 'ownerId' | 'createdAtIso'>
): Promise<string> {
  const id = makeSafeId('run');
  try {
    await setDoc(doc(db, 'agentRuns', id), {
      ownerId,
      goal: clampStr(run.goal, 500, 'Autonomous social plan'),
      status: run.status,
      summary: clampStr(run.summary, 2000),
      postsCreated: Math.max(0, Math.round(run.postsCreated)),
      categoriesCreated: Math.max(0, Math.round(run.categoriesCreated)),
      slotsCreated: Math.max(0, Math.round(run.slotsCreated)),
      actionsLog: run.actionsLog.slice(0, 20).map((a) => clampStr(a, 300)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `agentRuns/${id}`);
  }
}

export async function completeAgentRunDoc(
  runId: string,
  updates: Pick<AgentRun, 'status' | 'summary' | 'postsCreated' | 'categoriesCreated' | 'slotsCreated' | 'actionsLog'>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'agentRuns', runId), {
      status: updates.status,
      summary: clampStr(updates.summary, 2000),
      postsCreated: Math.max(0, Math.round(updates.postsCreated)),
      categoriesCreated: Math.max(0, Math.round(updates.categoriesCreated)),
      slotsCreated: Math.max(0, Math.round(updates.slotsCreated)),
      actionsLog: updates.actionsLog.slice(0, 20).map((a) => clampStr(a, 300)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `agentRuns/${runId}`);
  }
}
