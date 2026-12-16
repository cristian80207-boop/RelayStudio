export type SocialPlatform = 'linkedin' | 'x' | 'instagram' | 'facebook' | 'threads' | 'tiktok';

export type CategoryColorToken = 'amber' | 'emerald' | 'sky' | 'rose' | 'slate' | 'indigo';

export type ShareNextMode = 'fifo' | 'lifo' | 'shuffle';

export type PostStatus = 'draft' | 'queued' | 'scheduled' | 'published';

export type AutopilotCadence = 'daily' | 'three_per_week' | 'weekdays';

export type PlatformVariants = Partial<Record<SocialPlatform, string>>;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  brandName: string;
  brandIndustry?: string;
  brandVoice?: string;
  targetAudience?: string;
  websiteUrl?: string;
  autopilotEnabled: boolean;
  autopilotCadence: AutopilotCadence;
}

export interface ContentCategory {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  colorToken: CategoryColorToken;
  isEvergreen: boolean;
  isPaused: boolean;
  shareNextMode: ShareNextMode;
  weeklyTarget: number;
}

export interface SocialProfile {
  id: string;
  ownerId: string;
  platform: SocialPlatform;
  handle: string;
  displayName: string;
  followersCount: number;
  engagementRate: number;
  isActive: boolean;
  postingWindow: string;
}

export interface SocialPost {
  id: string;
  ownerId: string;
  categoryId: string;
  title: string;
  baseContent: string;
  platforms: SocialPlatform[];
  variants: PlatformVariants;
  hashtags: string[];
  mediaUrl: string;
  mediaPrompt: string;
  status: PostStatus;
  isEvergreen: boolean;
  recycleCount: number;
  scheduledAtIso: string;
  aiRationale: string;
  firstComment: string;
}

export interface ScheduleSlot {
  id: string;
  ownerId: string;
  categoryId: string;
  dayOfWeek: number;
  timeSlot: string;
  platforms: SocialPlatform[];
  isActive: boolean;
}

export interface AgentRun {
  id: string;
  ownerId: string;
  goal: string;
  status: 'running' | 'completed' | 'failed';
  summary: string;
  postsCreated: number;
  categoriesCreated: number;
  slotsCreated: number;
  actionsLog: string[];
  createdAtIso?: string;
}

export type WorkspaceTab =
  | 'autopilot'
  | 'categories'
  | 'calendar'
  | 'composer'
  | 'profiles'
  | 'analytics'
  | 'guide';
