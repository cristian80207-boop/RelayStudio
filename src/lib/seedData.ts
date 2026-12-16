import {
  AgentRun,
  ContentCategory,
  ScheduleSlot,
  SocialPost,
  SocialProfile,
  UserProfile,
} from '../types/workspace';

export const DEMO_OWNER_ID = 'demo_workspace_owner';

export const GENERATED_MEDIA_LIBRARY = [
  {
    id: 'media_product',
    label: 'Strategy Desk & Editorial Notebook',
    url: '/src/assets/images/post_visual_product_1797069680596.jpg',
    aspect: '4:3',
  },
  {
    id: 'media_strategy',
    label: 'Design Studio Collaboration',
    url: '/src/assets/images/post_visual_strategy_1797069681502.jpg',
    aspect: '4:3',
  },
  {
    id: 'media_launch',
    label: 'Product Launch Packaging',
    url: '/src/assets/images/post_visual_launch_1797069681839.jpg',
    aspect: '16:9',
  },
];

export const AVATAR_URL = '/src/assets/images/avatar_brand_director_1797069682358.jpg';

export function buildFutureIso(dayOffset: number, timeSlot: string): string {
  const now = new Date();
  const target = new Date(now);
  target.setDate(now.getDate() + dayOffset);
  const [hoursStr, minutesStr] = timeSlot.split(':');
  const hours = Number(hoursStr) || 9;
  const minutes = Number(minutesStr) || 0;
  target.setHours(hours, minutes, 0, 0);
  return target.toISOString();
}

export function createDemoBrandProfile(): UserProfile {
  return {
    uid: DEMO_OWNER_ID,
    email: 'claire@relaystudio.co',
    displayName: 'Claire Bennett',
    photoURL: AVATAR_URL,
    brandName: 'Relay Studio',
    brandIndustry: 'Minimalist Workspace Hardware',
    brandVoice: 'Architectural, calm, high-signal, practical without hype.',
    targetAudience: 'Design-led founders, industrial designers, and remote creative directors.',
    websiteUrl: '',
    autopilotEnabled: true,
    autopilotCadence: 'weekdays',
  };
}

export function createInitialCategories(ownerId: string): ContentCategory[] {
  return [
    {
      id: 'cat_evergreen_craft',
      ownerId,
      name: 'Evergreen Craft & Insights',
      description: 'Deep-dive essays on tactile industrial design, material longevity, and studio workflows.',
      colorToken: 'amber',
      isEvergreen: true,
      isPaused: false,
      shareNextMode: 'fifo',
      weeklyTarget: 3,
    },
    {
      id: 'cat_product_drops',
      ownerId,
      name: 'Product Spotlights',
      description: 'Focused hardware details, unboxing narratives, and engineering specs.',
      colorToken: 'emerald',
      isEvergreen: true,
      isPaused: false,
      shareNextMode: 'shuffle',
      weeklyTarget: 2,
    },
    {
      id: 'cat_studio_culture',
      ownerId,
      name: 'Behind the Studio',
      description: 'Day-in-the-life prototyping sessions, team critiques, and open studio notes.',
      colorToken: 'sky',
      isEvergreen: false,
      isPaused: false,
      shareNextMode: 'fifo',
      weeklyTarget: 2,
    },
  ];
}

export function createInitialSocialProfiles(ownerId: string): SocialProfile[] {
  return [
    {
      id: 'prof_linkedin',
      ownerId,
      platform: 'linkedin',
      handle: 'relay-studio',
      displayName: 'Relay Studio',
      followersCount: 18420,
      engagementRate: 4.8,
      isActive: true,
      postingWindow: '09:00 AM',
    },
    {
      id: 'prof_x',
      ownerId,
      platform: 'x',
      handle: '@relaystudio',
      displayName: 'Relay Studio',
      followersCount: 11250,
      engagementRate: 3.1,
      isActive: true,
      postingWindow: '12:30 PM',
    },
    {
      id: 'prof_instagram',
      ownerId,
      platform: 'instagram',
      handle: '@relay.studio',
      displayName: 'Relay Studio',
      followersCount: 24900,
      engagementRate: 5.4,
      isActive: true,
      postingWindow: '05:15 PM',
    },
    {
      id: 'prof_threads',
      ownerId,
      platform: 'threads',
      handle: '@relay.studio',
      displayName: 'Relay Studio',
      followersCount: 6410,
      engagementRate: 3.9,
      isActive: true,
      postingWindow: '02:00 PM',
    },
  ];
}

export function createInitialScheduleSlots(ownerId: string): ScheduleSlot[] {
  return [
    {
      id: 'slot_mon_craft',
      ownerId,
      categoryId: 'cat_evergreen_craft',
      dayOfWeek: 1,
      timeSlot: '09:00',
      platforms: ['linkedin', 'x'],
      isActive: true,
    },
    {
      id: 'slot_tue_product',
      ownerId,
      categoryId: 'cat_product_drops',
      dayOfWeek: 2,
      timeSlot: '12:30',
      platforms: ['instagram', 'threads', 'linkedin'],
      isActive: true,
    },
    {
      id: 'slot_wed_studio',
      ownerId,
      categoryId: 'cat_studio_culture',
      dayOfWeek: 3,
      timeSlot: '17:15',
      platforms: ['instagram', 'linkedin'],
      isActive: true,
    },
    {
      id: 'slot_thu_craft',
      ownerId,
      categoryId: 'cat_evergreen_craft',
      dayOfWeek: 4,
      timeSlot: '09:00',
      platforms: ['linkedin', 'x', 'threads'],
      isActive: true,
    },
    {
      id: 'slot_fri_product',
      ownerId,
      categoryId: 'cat_product_drops',
      dayOfWeek: 5,
      timeSlot: '14:00',
      platforms: ['x', 'instagram'],
      isActive: true,
    },
  ];
}

export function createInitialPosts(ownerId: string): SocialPost[] {
  return [
    {
      id: 'post_evergreen_1',
      ownerId,
      categoryId: 'cat_evergreen_craft',
      title: 'Why Tactile Desk Tools Reduce Cognitive Switching',
      baseContent:
        'Every digital notification asks for a micro-decision. Replacing software timers and loose sticky notes with physical, single-purpose desk instruments creates calm focus blocks that compound over an entire quarter.',
      platforms: ['linkedin', 'x', 'threads'],
      variants: {
        linkedin:
          'Every digital notification asks for a micro-decision.\n\nWhen we audited 40 design studios last quarter, the highest-output teams shared one quiet habit: they moved their daily planning off browser tabs and onto tactile, single-purpose desk tools.\n\nLess tab switching. Clearer morning rituals.\n\nWhat is the one analog tool on your desk you refuse to replace with an app?',
        x: 'Every notification asks for a micro-decision. Moving daily planning onto tactile, single-purpose desk tools cuts tab-switching before noon.',
        threads:
          'Hot take for creative teams: your best productivity upgrade this week is probably an analog notebook and zero browser tabs before 11am.',
      },
      hashtags: ['#IndustrialDesign', '#FocusWorkflow', '#WorkspaceCraft'],
      mediaUrl: '/src/assets/images/post_visual_product_1797069680596.jpg',
      mediaPrompt: 'Overhead limestone desk flatlay with aluminum laptop and linen strategy notebook',
      status: 'scheduled',
      isEvergreen: true,
      recycleCount: 2,
      scheduledAtIso: buildFutureIso(0, '09:00'),
      aiRationale: 'Morning LinkedIn & X focus window achieves 1.4x higher save rate for workflow essays.',
      firstComment: 'Full studio workspace field guide linked in our profile notes.',
    },
    {
      id: 'post_product_1',
      ownerId,
      categoryId: 'cat_product_drops',
      title: 'Relay Series 02 Matte Obsidian Edition',
      baseContent:
        'Machined from solid bead-blasted aluminum and paired with vegetable-tanned packaging. Built to age cleanly on travertine, oak, or steel desks.',
      platforms: ['instagram', 'linkedin', 'x'],
      variants: {
        instagram:
          'Precision without visual noise.\n\nMeet the Series 02 Matte Obsidian enclosure — machined aluminum, subtle amber accenting, and zero plastic inserts in the box.\n\nSave this post for your next studio desk refresh.',
        linkedin:
          'We spent seven months refining the surface finish on Series 02.\n\nOur goal was simple: hardware that disappears into natural daylight instead of fighting for attention on your desk.\n\nBead-blasted aluminum. Zero plastic packaging.',
        x: 'Series 02 Matte Obsidian: bead-blasted aluminum, subtle amber accent, zero plastic in the box.',
      },
      hashtags: ['#ProductDesign', '#MinimalistDesk', '#HardwareCraft'],
      mediaUrl: '/src/assets/images/post_visual_launch_1797069681839.jpg',
      mediaPrompt: 'Minimalist amber and obsidian packaging next to aluminum tablet on travertine',
      status: 'scheduled',
      isEvergreen: true,
      recycleCount: 1,
      scheduledAtIso: buildFutureIso(1, '12:30'),
      aiRationale: 'High-contrast product photography converts strongly during midday Instagram and LinkedIn breaks.',
      firstComment: 'Batch 04 reservations are open until Friday.',
    },
    {
      id: 'post_studio_1',
      ownerId,
      categoryId: 'cat_studio_culture',
      title: 'Inside Our Thursday Architecture Critique',
      baseContent:
        'Every Thursday afternoon we clear all screens from the oak table and review physical scale models in natural daylight before signing off on tooling.',
      platforms: ['instagram', 'linkedin'],
      variants: {
        instagram:
          'No slide decks on Thursdays.\n\nJust physical scale models, natural window light, and candid material critiques around the oak table.',
        linkedin:
          'Digital renders hide proportion mistakes that show up in 30 seconds on a physical table.\n\nEvery Thursday at 4pm, our studio puts laptops aside to review scale prototypes in natural light before committing to production tooling.',
      },
      hashtags: ['#StudioLife', '#Prototyping', '#DesignCritique'],
      mediaUrl: '/src/assets/images/post_visual_strategy_1797069681502.jpg',
      mediaPrompt: 'Sunlit architectural studio with oak table and physical scale models',
      status: 'queued',
      isEvergreen: false,
      recycleCount: 0,
      scheduledAtIso: buildFutureIso(2, '17:15'),
      aiRationale: 'Late-afternoon studio culture posts drive high comment velocity from peer designers.',
      firstComment: '',
    },
    {
      id: 'post_evergreen_2',
      ownerId,
      categoryId: 'cat_evergreen_craft',
      title: 'Three Material Rules for Calm Workspaces',
      baseContent:
        'Combine one matte mineral surface, one warm timber grain, and one anodized metal touchpoint. Limiting your desk palette to three honest materials prevents visual fatigue.',
      platforms: ['linkedin', 'x', 'instagram'],
      variants: {
        linkedin:
          'Most desks feel cluttered not because of too many objects, but because of too many competing finishes.\n\nA simple rule our industrial designers use:\n1. One matte mineral base (limestone or felt)\n2. One warm organic grain (oak or walnut)\n3. One anodized metal instrument\n\nThree finishes. Zero visual noise.',
        x: 'Desk clutter is often finish clutter. Stick to 3 honest materials: matte mineral, warm timber, and anodized metal.',
        instagram:
          'Three materials. Zero visual noise.\n\n1. Matte limestone or wool felt\n2. Warm oak timber\n3. Anodized aluminum\n\nWhich finish dominates your studio right now?',
      },
      hashtags: ['#WorkspaceDesign', '#Minimalism', '#CalmTech'],
      mediaUrl: '/src/assets/images/post_visual_product_1797069680596.jpg',
      mediaPrompt: 'Editorial desk setup featuring limestone, linen, and aluminum',
      status: 'published',
      isEvergreen: true,
      recycleCount: 4,
      scheduledAtIso: buildFutureIso(-1, '09:00'),
      aiRationale: 'Listicle-style evergreen pillar post performs reliably across LinkedIn and Instagram.',
      firstComment: '',
    },
  ];
}

export function createInitialAgentRuns(ownerId: string): AgentRun[] {
  return [
    {
      id: 'run_initial_bootstrap',
      ownerId,
      goal: 'Establish a weekly evergreen & product spotlight cadence across LinkedIn, X, Instagram, and Threads.',
      status: 'completed',
      summary:
        'Structured 3 content categories (2 evergreen recycling queues, 1 studio culture stream), mapped 5 recurring weekly posting slots, and tailored 4 multi-platform posts aligned with Relay Studio brand voice.',
      postsCreated: 4,
      categoriesCreated: 3,
      slotsCreated: 5,
      actionsLog: [
        'Analyzed brand voice & target audience personas',
        'Configured 2 evergreen recycling categories + 1 studio category',
        'Mapped 5 peak-engagement weekly recurring schedule slots',
        'Generated platform-native variants for LinkedIn, X, Instagram, and Threads',
      ],
      createdAtIso: new Date(Date.now() - 86400000).toISOString(),
    },
  ];
}
