import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (rawMessage.includes('GEMINI_API_KEY')) {
    return { status: 500, message: rawMessage };
  }
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      status: 429,
      message:
        'Gemini API quota exceeded (429). Please wait a moment before retrying, or select a billing-enabled API key in Settings > Secrets.',
    };
  }
  return { status: 500, message: rawMessage || 'Unexpected error calling Gemini API.' };
}

function isNonRetryableGeminiError(msg: string): boolean {
  return (
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('429') ||
    msg.includes('403') ||
    msg.includes('400') ||
    msg.includes('404')
  );
}

function isPublicWebUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.example') ||
      host.endsWith('.local') ||
      host === 'example.com'
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function withRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (isNonRetryableGeminiError(msg) || i === retries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 750 * (i + 1)));
    }
  }
  throw lastError;
}

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'relay-agent' });
});

/**
 * Autonomous Social Media Agent Run
 * Researches brand context / URL (if provided), creates SocialBee-style content categories,
 * drafts multi-platform tailored posts, and schedules weekly recurring slots.
 */
app.post('/api/agent/autopilot', async (req: Request, res: Response) => {
  try {
    const {
      goal,
      brandProfile,
      existingCategories = [],
      connectedPlatforms = ['linkedin', 'x', 'instagram'],
      horizonDays = 7,
      useWebResearch = false,
    } = req.body ?? {};

    if (!goal || typeof goal !== 'string' || !goal.trim()) {
      res.status(400).json({ error: 'A campaign or autonomy goal is required.' });
      return;
    }

    const ai = getGeminiClient();
    const safePlatforms: string[] = Array.isArray(connectedPlatforms) && connectedPlatforms.length > 0
      ? connectedPlatforms.slice(0, 6)
      : ['linkedin', 'x', 'instagram'];

    let researchBrief = '';
    const groundingSources: { title: string; uri: string }[] = [];

    // Step 1: Optional live web & URL research via Gemini Search + URL Context (only when explicitly enabled)
    const websiteUrl = typeof brandProfile?.websiteUrl === 'string' ? brandProfile.websiteUrl.trim() : '';
    const hasPublicUrl = Boolean(websiteUrl && isPublicWebUrl(websiteUrl));
    if (useWebResearch === true) {
      const researchPrompt = [
        `Conduct concise social media intelligence research for this autonomous campaign.`,
        `Brand: ${brandProfile?.brandName || 'Modern Brand'} (${brandProfile?.brandIndustry || 'Technology & Services'})`,
        hasPublicUrl ? `Analyze website context from: ${websiteUrl}` : '',
        `Campaign Goal: ${goal}`,
        `Summarize: (1) key positioning hooks, (2) timely industry angles/trends, (3) audience pain points to address in social posts.`,
      ]
        .filter(Boolean)
        .join('\n');

      const tools: Array<{ googleSearch?: Record<string, never>; urlContext?: Record<string, never> }> = [
        { googleSearch: {} },
      ];
      if (hasPublicUrl) {
        tools.push({ urlContext: {} });
      }

      const researchRes = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: researchPrompt,
          config: {
            tools,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      researchBrief = (researchRes.text ?? '').trim();
      const chunks = researchRes.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (Array.isArray(chunks)) {
        for (const chunk of chunks) {
          if (chunk.web?.uri) {
            groundingSources.push({
              title: chunk.web.title || chunk.web.uri,
              uri: chunk.web.uri,
            });
          }
        }
      }
    }

    // Step 2: Autonomous SocialBee Strategy, Categories, Recurring Slots & Tailored Posts
    const systemInstruction = `You are Relay, an autonomous social media strategist and publishing agent modeled on SocialBee's category-based evergreen scheduling architecture.
Your mission: given a brand profile, goal, existing categories, and target platforms, autonomously build a balanced, ready-to-publish social media plan.

Rules:
- Create 2 to 3 distinct content categories if existingCategories don't cover the goal well (otherwise reuse existing category names where appropriate and only create missing pillars).
- Allowed colorToken values: "amber", "emerald", "sky", "rose", "slate", "indigo".
- Allowed shareNextMode values: "fifo", "lifo", "shuffle".
- Generate 5 to 6 high-craft posts across the ${horizonDays}-day horizon, distributed across categories and platforms (${safePlatforms.join(', ')}).
- Tailor platform variants cleanly:
  - linkedin: thoughtful hook, structured spacing, insightful CTA (up to 1200 chars).
  - x: punchy, high-signal, <= 260 chars.
  - instagram: visual storytelling hook + scannable lines + CTA (no clickable URLs in body).
  - facebook: conversational community prompt.
  - threads: crisp 1-2 sentence conversation starter (<= 400 chars).
  - tiktok: spoken-script hook + visual beat direction + caption.
- Provide concise hashtags (3-5 relevant tags without # prefix or with # prefix consistently — use #Tag format), an engaging firstComment where helpful, an aiRationale explaining why this topic and timing slot maximize reach, and a vivid mediaPrompt describing an editorial visual.
- Avoid fluff, buzzwords, or generic corporate clichés. Match the brandVoice strictly.`;

    const prompt = JSON.stringify({
      goal,
      brandProfile: {
        brandName: brandProfile?.brandName || 'Workspace Brand',
        brandIndustry: brandProfile?.brandIndustry || 'B2B & Creator Tools',
        brandVoice: brandProfile?.brandVoice || 'Clear, authoritative, warm, and practical',
        targetAudience: brandProfile?.targetAudience || 'Founders, marketers, and growth operators',
        websiteUrl,
      },
      existingCategories: Array.isArray(existingCategories)
        ? existingCategories.map((c: { name?: string; isEvergreen?: boolean }) => ({
            name: c.name,
            isEvergreen: c.isEvergreen,
          }))
        : [],
      targetPlatforms: safePlatforms,
      horizonDays,
      researchBrief: researchBrief || undefined,
    });

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strategySummary: {
                type: Type.STRING,
                description: 'Executive summary of the autonomous plan and content mix rationale.',
              },
              actionsLog: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '4 to 7 concise steps completed by the autonomous agent.',
              },
              categories: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    description: { type: Type.STRING },
                    colorToken: { type: Type.STRING },
                    isEvergreen: { type: Type.BOOLEAN },
                    shareNextMode: { type: Type.STRING },
                    weeklyTarget: { type: Type.INTEGER },
                  },
                  required: ['name', 'description', 'colorToken', 'isEvergreen', 'shareNextMode', 'weeklyTarget'],
                },
              },
              scheduleSlots: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    categoryName: { type: Type.STRING },
                    dayOfWeek: { type: Type.INTEGER },
                    timeSlot: { type: Type.STRING },
                    platforms: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ['categoryName', 'dayOfWeek', 'timeSlot', 'platforms'],
                },
              },
              posts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    categoryName: { type: Type.STRING },
                    title: { type: Type.STRING },
                    baseContent: { type: Type.STRING },
                    platforms: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    variants: {
                      type: Type.OBJECT,
                      properties: {
                        linkedin: { type: Type.STRING },
                        x: { type: Type.STRING },
                        instagram: { type: Type.STRING },
                        facebook: { type: Type.STRING },
                        threads: { type: Type.STRING },
                        tiktok: { type: Type.STRING },
                      },
                    },
                    hashtags: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    firstComment: { type: Type.STRING },
                    mediaPrompt: { type: Type.STRING },
                    isEvergreen: { type: Type.BOOLEAN },
                    aiRationale: { type: Type.STRING },
                    dayOffset: { type: Type.INTEGER },
                    timeSlot: { type: Type.STRING },
                  },
                  required: [
                    'categoryName',
                    'title',
                    'baseContent',
                    'platforms',
                    'variants',
                    'hashtags',
                    'firstComment',
                    'mediaPrompt',
                    'isEvergreen',
                    'aiRationale',
                    'dayOffset',
                    'timeSlot',
                  ],
                },
              },
            },
            required: ['strategySummary', 'actionsLog', 'categories', 'scheduleSlots', 'posts'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({
      ...parsed,
      researchBrief,
      groundingSources: groundingSources.slice(0, 5),
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

/**
 * AI Post Copilot & Multi-Platform Tailor
 * Generates or adapts a post for each selected social network simultaneously.
 */
app.post('/api/agent/compose', async (req: Request, res: Response) => {
  try {
    const {
      topic,
      categoryName = 'General',
      brandProfile,
      platforms = ['linkedin', 'x', 'instagram'],
      tone = 'Authoritative & Conversational',
      baseDraft = '',
    } = req.body ?? {};

    if ((!topic || typeof topic !== 'string' || !topic.trim()) && (!baseDraft || !baseDraft.trim())) {
      res.status(400).json({ error: 'Provide a topic prompt or existing draft to tailor.' });
      return;
    }

    const ai = getGeminiClient();
    const safePlatforms: string[] = Array.isArray(platforms) && platforms.length > 0
      ? platforms.slice(0, 6)
      : ['linkedin', 'x', 'instagram'];

    const systemInstruction = `You are Relay's AI Post Copilot. Given a topic or base draft, craft a primary post and native platform variations tailored for: ${safePlatforms.join(', ')}.
Match each network's native syntax:
- linkedin: Strong first-line hook, crisp spacing, insight-led body, discussion prompt at end.
- x: Under 270 characters, punchy single-take or hook, zero fluff.
- instagram: Scroll-stopping opener, visual narrative, save/share CTA.
- facebook: Community-oriented question and approachable narrative.
- threads: Casual, sharp 1-2 sentence take under 450 characters.
- tiktok: Video script hook + 3 quick beats + short caption.
Also suggest 3-5 clean hashtags, an optional firstComment (great for links or extra context), a concise title, an aiRationale, and a visual mediaPrompt.`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: JSON.stringify({
          topic: topic || 'Refine and adapt existing draft',
          baseDraft,
          categoryName,
          tone,
          brandProfile: {
            brandName: brandProfile?.brandName || 'Workspace Brand',
            brandVoice: brandProfile?.brandVoice || tone,
            targetAudience: brandProfile?.targetAudience || 'Professionals and founders',
          },
          platforms: safePlatforms,
        }),
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              baseContent: { type: Type.STRING },
              variants: {
                type: Type.OBJECT,
                properties: {
                  linkedin: { type: Type.STRING },
                  x: { type: Type.STRING },
                  instagram: { type: Type.STRING },
                  facebook: { type: Type.STRING },
                  threads: { type: Type.STRING },
                  tiktok: { type: Type.STRING },
                },
              },
              hashtags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              firstComment: { type: Type.STRING },
              mediaPrompt: { type: Type.STRING },
              aiRationale: { type: Type.STRING },
            },
            required: ['title', 'baseContent', 'variants', 'hashtags', 'firstComment', 'mediaPrompt', 'aiRationale'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

/**
 * Evergreen Queue Optimizer
 * Refreshes evergreen posts with new hooks and returns optimization recommendations.
 */
app.post('/api/agent/recycle-optimize', async (req: Request, res: Response) => {
  try {
    const { post, brandProfile } = req.body ?? {};
    if (!post || !post.baseContent) {
      res.status(400).json({ error: 'Post content is required to generate an evergreen variation.' });
      return;
    }

    const ai = getGeminiClient();
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: JSON.stringify({
          instruction: 'Rewrite this evergreen post with a fresh opening hook and updated angle while preserving the core takeaway and brand voice.',
          originalTitle: post.title,
          originalContent: post.baseContent,
          platforms: post.platforms || ['linkedin', 'x'],
          brandVoice: brandProfile?.brandVoice || 'Clear, insightful, practical',
        }),
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              baseContent: { type: Type.STRING },
              variants: {
                type: Type.OBJECT,
                properties: {
                  linkedin: { type: Type.STRING },
                  x: { type: Type.STRING },
                  instagram: { type: Type.STRING },
                  facebook: { type: Type.STRING },
                  threads: { type: Type.STRING },
                  tiktok: { type: Type.STRING },
                },
              },
              aiRationale: { type: Type.STRING },
            },
            required: ['title', 'baseContent', 'variants', 'aiRationale'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Relay server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
