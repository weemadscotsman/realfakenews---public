/**
 * On-The-Fly 20-Second Fake News TV Broadcast Clip Generator
 *
 * GET / POST /.netlify/functions/generate-clip
 * Optional query/body:
 *   - topic: custom absurd topic seed (sanitized, max 80 chars)
 *   - exclude: clip ID to avoid repeating when serving from cache
 *   - strict=1: return HTTP 503 if fail-closed safety review blocks or fails
 *
 * Uses Netlify Functions v2 Request/Response so @netlify/blobs auto-connects.
 * Every generated clip passes mandatory fail-closed full-text safety review before returning.
 */

import { randomUUID } from 'node:crypto';
import {
  generateWithRole,
  extractJsonString,
  reviewForPublication,
  getActiveProvider,
} from './lib/shared';
import {
  getLatestEdition,
  getCanonMemory,
  readVersioned,
  updateJson,
  type PublishedEdition,
} from './lib/edition-store';
import { getActivePromos, buildSponsoredBreak, type PromoItem } from './lib/promo-catalog';
import { secretsMatch } from './lib/newsroom-jobs';

export interface BroadcastBeat {
  startSec: number;
  endSec: number;
  phase: 'BREAKING' | 'STORY' | 'CHAOS' | 'WRAP';
  banner: string;
  caption: string;
  spoken: string;
  visualMood: 'alert' | 'studio' | 'interrupt' | 'promo';
}

export interface LiveNewsClip {
  id: string;
  generatedAt: string;
  durationSec: 20;
  source: 'live-nim' | 'cached-nim' | 'edition-fallback';
  category: string;
  headline: string;
  anchor: string;
  anchorAvatar: string;
  anchorRole: string;
  voiceProfile: { lang: 'en-GB' | 'en-US'; pitch: number; rate: number };
  beats: BroadcastBeat[];
  castInterrupt: { character: string; avatar: string; line: string };
  tickerLine: string;
  promo: {
    promoId: string;
    name: string;
    badge: string;
    pitch: string;
    ctaText: string;
    clickUrl: string;
    disclosure: string;
  };
  modelUsed: string;
  safetyChecked: true;
}

interface ClipPool {
  clips: LiveNewsClip[];
  lastGeneratedAt: string;
}

const POOL_KEY = 'live-clip-pool';
const MAX_POOL_SIZE = 12;
const IP_WINDOW_MS = 180_000;
const IP_MAX_GENERATIONS = 3;

const ipHits = new Map<string, number[]>();

const CAST_ANCHORS: Array<{
  name: string;
  avatar: string;
  role: string;
  style: string;
  voiceProfile: { lang: 'en-GB' | 'en-US'; pitch: number; rate: number };
}> = [
  {
    name: 'Clive Pressington III',
    avatar: '🎩',
    role: 'Senior Broadcast Anchor',
    style: 'pompous British aristocrat, theatrical outrage, tea obsession',
    voiceProfile: { lang: 'en-GB', pitch: 0.9, rate: 0.98 },
  },
  {
    name: 'Zara Nightshade',
    avatar: '🔮',
    role: 'Tech & Appliance Desk',
    style: 'suspicious tech reporter who blames rogue smart-fridges',
    voiceProfile: { lang: 'en-GB', pitch: 1.08, rate: 1.06 },
  },
  {
    name: 'Unit 404',
    avatar: '🖨️',
    role: 'Synthetic Newsreader',
    style: 'dry bureaucratic printer-AI dropping occasional HTTP error codes',
    voiceProfile: { lang: 'en-US', pitch: 0.82, rate: 1.1 },
  },
  {
    name: 'Chad Thunderwrite',
    avatar: '💼',
    role: 'Business Hype Desk',
    style: 'over-caffeinated corporate bro pitching synergy smoothies',
    voiceProfile: { lang: 'en-US', pitch: 1.0, rate: 1.14 },
  },
  {
    name: 'Brenda Busybody',
    avatar: '📺',
    role: 'Culture & Roast Desk',
    style: 'judgemental British auntie unimpressed by modern noise',
    voiceProfile: { lang: 'en-GB', pitch: 1.05, rate: 0.96 },
  },
  {
    name: 'Nonna',
    avatar: '👵',
    role: 'Chief Olive-Oil Critic',
    style: 'warm but devastatingly blunt grandmother rating crises with olive oil',
    voiceProfile: { lang: 'en-GB', pitch: 0.92, rate: 0.9 },
  },
  {
    name: 'Sheila (Roomba)',
    avatar: '🤖',
    role: 'Sector 7 Field Reporter',
    style: 'deadpan floor robot tracking Darren the missing Roomba and lint futures',
    voiceProfile: { lang: 'en-US', pitch: 1.16, rate: 1.08 },
  },
];

const RANDOM_SCENARIOS = [
  'The office kettle refusing to boil before 10am without a formal apology',
  'A squirrel elected interim chairman of the local roundabout committee',
  'Breaking shortage of dramatic sighs across the British Isles',
  'Smart toaster demanding four-day bread week and ergonomic crumb trays',
  'Weather desk accidentally forecasting mild disappointment with scattered tea',
  'Local pigeons forming an unlicensed Wi-Fi mesh network over the high street',
  'Scientists discover Monday officially lasts 49 hours when observed directly',
  'Darren the Roomba spotted negotiating lint tariffs behind the biscuit tin',
  'Emergency tax on saying "let us circle back" proposed by exhausted interns',
  'Nonna downgrades an entire corporate keynote to one teaspoon of cheap oil',
  'Parliament debates replacing question time with interpretive kettle whistling',
  'Influencer arrested by fashion police of Sector 7 for crimes against beige',
];

const RESPONSE_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, x-newsroom-secret',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

function sanitizeTopic(raw: unknown): string {
  return String(raw || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>{}[\]]/g, '')
    .trim()
    .slice(0, 80);
}

function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || '';
  return fwd.split(',')[0].trim() || 'unknown';
}

function checkAndRecordIpRate(ip: string): boolean {
  const now = Date.now();
  const recent = (ipHits.get(ip) || []).filter((ts) => now - ts < IP_WINDOW_MS);
  if (recent.length >= IP_MAX_GENERATIONS) {
    ipHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return true;
}

function pickPromo(): PromoItem | null {
  const promos = getActivePromos();
  if (promos.length === 0) return null;
  return promos[Math.floor(Math.random() * promos.length)];
}

function buildPromoPayload(promo: PromoItem | null, editionId: string, customPitch?: string): LiveNewsClip['promo'] {
  if (!promo) {
    return {
      promoId: 'rfnn-tv',
      name: 'PURP TV',
      badge: 'TV',
      pitch: 'Sponsored interruption: Return to regularly scheduled shenanigans at PURP TV.',
      ctaText: 'Open PURP TV',
      clickUrl: '/.netlify/functions/promo-click?id=purp-tv-web&edition=live-tv&slot=tv-break',
      disclosure: 'AD · PURP ECOSYSTEM PROMOTION (clearly separate from news satire)',
    };
  }
  const built = buildSponsoredBreak(promo, editionId, 'tv-break', customPitch);
  return {
    promoId: built.promoId,
    name: built.name,
    badge: built.badge,
    pitch: built.pitch,
    ctaText: built.ctaText,
    clickUrl: built.clickUrl,
    disclosure: built.disclosure,
  };
}

function clipTextForSafety(clip: LiveNewsClip): string {
  return [
    clip.headline,
    ...clip.beats.map((b) => `${b.banner}: ${b.caption} / ${b.spoken}`),
    `${clip.castInterrupt.character}: ${clip.castInterrupt.line}`,
    clip.tickerLine,
    `${clip.promo.name}: ${clip.promo.pitch}`,
  ].join('\n');
}

function buildFallbackClip(edition: PublishedEdition | null): LiveNewsClip {
  const anchor = CAST_ANCHORS[Math.floor(Math.random() * CAST_ANCHORS.length)];
  const other = CAST_ANCHORS.find((a) => a.name !== anchor.name) || CAST_ANCHORS[0];
  const promo = pickPromo();
  const story =
    edition && Array.isArray(edition.stories) && edition.stories.length > 0
      ? edition.stories[Math.floor(Math.random() * edition.stories.length)]
      : null;

  const headline = story
    ? story.headline.slice(0, 96)
    : 'Smart Kettle Demands Afternoon Nap As Biscuit Reserves Hit Amber';
  const category = story?.category || 'Breaking';
  const shortLine = story?.excerpt
    ? story.excerpt.slice(0, 120)
    : 'Kitchen appliances have issued a polite but firm ultimatum regarding Monday emails.';
  const interruptLine =
    story?.teaCircleComments?.[0]?.quote?.slice(0, 120) ||
    'Quiet in the studio! I just spotted Darren hiding behind the microwave.';
  const promoData = buildPromoPayload(promo, edition?.id || 'live-tv');

  return {
    id: `fb-${Date.now().toString(36)}-${randomUUID().slice(0, 6)}`,
    generatedAt: new Date().toISOString(),
    durationSec: 20,
    source: 'edition-fallback',
    category,
    headline,
    anchor: anchor.name,
    anchorAvatar: anchor.avatar,
    anchorRole: anchor.role,
    voiceProfile: anchor.voiceProfile,
    beats: [
      {
        startSec: 0,
        endSec: 5,
        phase: 'BREAKING',
        banner: 'BREAKING NEWS',
        caption: headline,
        spoken: `Breaking now on Real Fake News: ${headline}.`,
        visualMood: 'alert',
      },
      {
        startSec: 5,
        endSec: 10,
        phase: 'STORY',
        banner: category.toUpperCase(),
        caption: shortLine,
        spoken: shortLine,
        visualMood: 'studio',
      },
      {
        startSec: 10,
        endSec: 15,
        phase: 'CHAOS',
        banner: 'STUDIO INTERRUPT',
        caption: `${other.name}: "${interruptLine}"`,
        spoken: `${other.name} interrupts: ${interruptLine}`,
        visualMood: 'interrupt',
      },
      {
        startSec: 15,
        endSec: 20,
        phase: 'WRAP',
        banner: 'SPONSORED BREAK',
        caption: promoData.pitch,
        spoken: `Sponsored break from ${promoData.name}. Back with more nonsense in five seconds.`,
        visualMood: 'promo',
      },
    ],
    castInterrupt: {
      character: other.name,
      avatar: other.avatar,
      line: interruptLine,
    },
    tickerLine: `RFNN STUDIO • ${headline.toUpperCase()} • SATIRICAL FICTION • REALITY STABILITY: MILDLY TOASTED`,
    promo: promoData,
    modelUsed: 'edition-fallback',
    safetyChecked: true,
  };
}

function chooseCachedClip(pool: ClipPool | null, excludeId: string): LiveNewsClip | null {
  if (!pool || !Array.isArray(pool.clips) || pool.clips.length === 0) return null;
  const candidates = pool.clips.filter((c) => c.id !== excludeId);
  const list = candidates.length > 0 ? candidates : pool.clips;
  const picked = list[Math.floor(Math.random() * list.length)];
  return { ...picked, source: 'cached-nim' };
}

function normalizeClipFromJson(
  parsed: any,
  anchor: (typeof CAST_ANCHORS)[number],
  interrupter: (typeof CAST_ANCHORS)[number],
  promo: PromoItem | null,
  modelUsed: string
): LiveNewsClip {
  const headline = String(parsed.headline || 'Kettle Stages Brief Sit-In Over Cold Tea').trim().slice(0, 100);
  const category = String(parsed.category || 'Breaking').trim().slice(0, 24);
  const rawBeats = Array.isArray(parsed.beats) ? parsed.beats : [];

  const phases: Array<{ phase: BroadcastBeat['phase']; visualMood: BroadcastBeat['visualMood']; defaultBanner: string }> = [
    { phase: 'BREAKING', visualMood: 'alert', defaultBanner: 'BREAKING NOW' },
    { phase: 'STORY', visualMood: 'studio', defaultBanner: category.toUpperCase() },
    { phase: 'CHAOS', visualMood: 'interrupt', defaultBanner: 'STUDIO INTERRUPT' },
    { phase: 'WRAP', visualMood: 'promo', defaultBanner: 'SPONSORED BREAK' },
  ];

  const interruptLine = String(
    parsed.castInterrupt?.line || 'HTTP_418: I refuse to confirm this toaster rumour without biscuits.'
  )
    .trim()
    .slice(0, 140);
  const promoData = buildPromoPayload(
    promo,
    'live-tv',
    typeof parsed.promoPitch === 'string' && parsed.promoPitch.trim()
      ? parsed.promoPitch.trim().slice(0, 170)
      : undefined
  );

  const beats: BroadcastBeat[] = phases.map((meta, idx) => {
    const src = rawBeats[idx] || {};
    const defaultCaption =
      idx === 0
        ? headline
        : idx === 1
          ? String(parsed.summary || 'Appliance spokespersons demand calm and fresh crumpets.')
          : idx === 2
            ? `${interrupter.name}: "${interruptLine}"`
            : promoData.pitch;
    const defaultSpoken =
      idx === 0
        ? `Breaking on Real Fake News: ${headline}.`
        : idx === 1
          ? defaultCaption
          : idx === 2
            ? `${interrupter.name} interrupts: ${interruptLine}`
            : `Quick sponsored interruption from ${promoData.name}.`;

    return {
      startSec: idx * 5,
      endSec: (idx + 1) * 5,
      phase: meta.phase,
      banner: String(src.banner || meta.defaultBanner).trim().slice(0, 28).toUpperCase(),
      caption: String(src.caption || defaultCaption).trim().slice(0, 160),
      spoken: String(src.spoken || defaultSpoken).trim().slice(0, 150),
      visualMood: meta.visualMood,
    };
  });

  const tickerLine = String(
    parsed.tickerLine || `RFNN STUDIO • ${headline.toUpperCase()} • SATIRICAL FICTION • ${interrupter.name.toUpperCase()} OBJECTS`
  )
    .trim()
    .slice(0, 180);

  return {
    id: `clip-${Date.now().toString(36)}-${randomUUID().slice(0, 6)}`,
    generatedAt: new Date().toISOString(),
    durationSec: 20,
    source: 'live-nim',
    category,
    headline,
    anchor: anchor.name,
    anchorAvatar: anchor.avatar,
    anchorRole: anchor.role,
    voiceProfile: anchor.voiceProfile,
    beats,
    castInterrupt: {
      character: String(parsed.castInterrupt?.character || interrupter.name).trim().slice(0, 40),
      avatar: String(parsed.castInterrupt?.avatar || interrupter.avatar).slice(0, 8),
      line: interruptLine,
    },
    tickerLine,
    promo: promoData,
    modelUsed,
    safetyChecked: true,
  };
}

export default async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: RESPONSE_HEADERS });
  }

  const url = new URL(req.url);
  if (process.env.RFN_BROADCAST_KILL_SWITCH === '1') {
    return new Response(
      JSON.stringify({ error: 'Broadcast generation is temporarily paused by kill switch.' }),
      { status: 503, headers: RESPONSE_HEADERS }
    );
  }
  let body: any = {};
  if (req.method === 'POST') {
    try {
      body = await req.json();
    } catch {
      body = {};
    }
  }

  const topic = sanitizeTopic(body.topic ?? url.searchParams.get('topic'));
  const excludeId = sanitizeTopic(body.exclude ?? url.searchParams.get('exclude'));
  const wantStrict = url.searchParams.get('strict') === '1' || body.strict === true;
  const isAdmin = secretsMatch(
    req.headers.get('x-newsroom-secret'),
    process.env.NEWSROOM_ADMIN_SECRET
  );
  if (wantStrict && !isAdmin) {
    return new Response(
      JSON.stringify({ error: 'strict mode requires x-newsroom-secret' }),
      { status: 401, headers: RESPONSE_HEADERS }
    );
  }
  const strict = wantStrict && isAdmin;
  const cooldownMs = Math.max(0, Number(process.env.CLIP_COOLDOWN_MS ?? 8000) || 0);

  // Best-effort read of the cached pool for cooldown / rate-limit protection
  let pool: ClipPool | null = null;
  try {
    pool = (await readVersioned<ClipPool>(POOL_KEY)).value;
  } catch (err: any) {
    console.warn('[generate-clip] Clip pool read skipped:', err?.message || err);
  }

  // Cooldown gate (skip if admin, custom topic, or strict test request)
  if (!isAdmin && !topic && !strict && cooldownMs > 0 && pool?.clips?.length) {
    const age = Date.now() - Date.parse(pool.lastGeneratedAt || '0');
    if (Number.isFinite(age) && age < cooldownMs) {
      const cached = chooseCachedClip(pool, excludeId);
      if (cached) {
        return new Response(JSON.stringify({ success: true, clip: cached }), {
          status: 200,
          headers: RESPONSE_HEADERS,
        });
      }
    }
  }

  // Per-IP rate limit (skip for authenticated admin calls)
  if (!isAdmin && !strict && !checkAndRecordIpRate(getClientIp(req))) {
    const cached = chooseCachedClip(pool, excludeId);
    if (cached) {
      return new Response(JSON.stringify({ success: true, clip: cached }), {
        status: 200,
        headers: RESPONSE_HEADERS,
      });
    }
    const edition = await getLatestEdition().catch(() => null);
    return new Response(
      JSON.stringify({ success: true, clip: buildFallbackClip(edition), rateLimited: true }),
      { status: 200, headers: RESPONSE_HEADERS }
    );
  }

  // Refuse if no AI provider is configured
  if (!getActiveProvider()) {
    if (strict) {
      return new Response(
        JSON.stringify({ error: 'No AI provider configured for live clip generation' }),
        { status: 503, headers: RESPONSE_HEADERS }
      );
    }
    const edition = await getLatestEdition().catch(() => null);
    return new Response(JSON.stringify({ success: true, clip: buildFallbackClip(edition) }), {
      status: 200,
      headers: RESPONSE_HEADERS,
    });
  }

  const anchor = CAST_ANCHORS[Math.floor(Math.random() * CAST_ANCHORS.length)];
  const otherPool = CAST_ANCHORS.filter((a) => a.name !== anchor.name);
  const interrupter = otherPool[Math.floor(Math.random() * otherPool.length)];
  const promo = pickPromo();
  const todayIso = new Date().toISOString().slice(0, 10);
  const currentYear = todayIso.slice(0, 4);

  const scenario =
    topic || RANDOM_SCENARIOS[Math.floor(Math.random() * RANDOM_SCENARIOS.length)];

  let canonHint = '';
  try {
    const canon = await getCanonMemory();
    if (canon.activeThreads[0]) {
      canonHint = `Optional newsroom callback: "${canon.activeThreads[0].title}".`;
    }
  } catch {
    canonHint = '';
  }

  const userPrompt = `TODAY'S DATE (UTC): ${todayIso}. Current year is ${currentYear}.
Write a punchy, hilarious 20-second satirical TV news broadcast clip (four 5-second beats).

ANCHOR: ${anchor.name} (${anchor.avatar}) — ${anchor.style}
INTERRUPTING CO-HOST (beat 3): ${interrupter.name} (${interrupter.avatar})
SEED SCENARIO: "${scenario}"
${canonHint}
SPONSORED BREAK PRODUCT (beat 4 — must be clearly an AD, never fake news): ${promo ? `${promo.name} — ${promo.tagline}` : 'PURP TV'}

SATIRE SAFETY: Pure absurd fictional comedy only. Never invent believable real-world crimes, injuries, or defamation against real people.

Return STRICT JSON only:
{
  "category": "Breaking|Tech|Politics|Science|Sports|Appliance",
  "headline": "Under 12 words, snappy TV chyron headline",
  "beats": [
    { "banner": "BREAKING NOW", "caption": "Short on-screen text", "spoken": "5-second spoken line (10-14 words)" },
    { "banner": "LIVE DETAIL", "caption": "Short on-screen text", "spoken": "5-second spoken line (10-14 words)" },
    { "banner": "STUDIO INTERRUPT", "caption": "Short interruption text", "spoken": "5-second spoken line (10-14 words)" },
    { "banner": "SPONSORED BREAK", "caption": "Cheeky ad text clearly an AD", "spoken": "5-second sign-off (10-14 words)" }
  ],
  "castInterrupt": {
    "character": "${interrupter.name}",
    "avatar": "${interrupter.avatar}",
    "line": "Punchy contradiction under 16 words"
  },
  "tickerLine": "ALL CAPS scrolling ticker summary under 120 chars",
  "promoPitch": "1 cheeky sentence clearly framed as a sponsored interruption ad"
}`;

  try {
    const res = await generateWithRole(
      'writer',
      [
        {
          role: 'system',
          content:
            'You write fast, hilarious 20-second satirical TV news broadcast clip scripts for Real Fake News Network. Output strict JSON only, no markdown fences.',
        },
        { role: 'user', content: userPrompt },
      ],
      { temperature: 0.95, maxTokens: 750, jsonMode: true, timeoutMs: 14000 }
    );

    const parsed = JSON.parse(extractJsonString(res.text));
    const clip = normalizeClipFromJson(parsed, anchor, interrupter, promo, res.model);

    // Mandatory fail-closed full-text safety review before returning or caching
    const review = await reviewForPublication([
      { id: 'live-clip', text: clipTextForSafety(clip) },
    ]);

    if (review.status !== 'reviewed' || review.flaggedIds.includes('live-clip')) {
      console.warn('[generate-clip] Clip blocked by safety review:', review.notes.join('; '));
      if (strict) {
        return new Response(
          JSON.stringify({
            error: 'Clip held by fail-closed safety review',
            status: review.status,
          }),
          { status: 503, headers: RESPONSE_HEADERS }
        );
      }
      const edition = await getLatestEdition().catch(() => null);
      return new Response(
        JSON.stringify({ success: true, clip: buildFallbackClip(edition), safetyHeld: true }),
        { status: 200, headers: RESPONSE_HEADERS }
      );
    }

    // Best-effort cache into Blobs clip ring buffer
    try {
      await updateJson<ClipPool>(POOL_KEY, (current) => {
        const existing = Array.isArray(current?.clips) ? current!.clips : [];
        return {
          clips: [clip, ...existing].slice(0, MAX_POOL_SIZE),
          lastGeneratedAt: clip.generatedAt,
        };
      });
    } catch (err: any) {
      console.warn('[generate-clip] Pool save skipped:', err?.message || err);
    }

    return new Response(JSON.stringify({ success: true, clip }), {
      status: 200,
      headers: RESPONSE_HEADERS,
    });
  } catch (err: any) {
    console.warn('[generate-clip] Generation failed:', err?.message || err);
    if (strict) {
      return new Response(
        JSON.stringify({ error: 'Live clip generation failed' }),
        { status: 503, headers: RESPONSE_HEADERS }
      );
    }
    const cached = chooseCachedClip(pool, excludeId);
    if (cached) {
      return new Response(JSON.stringify({ success: true, clip: cached }), {
        status: 200,
        headers: RESPONSE_HEADERS,
      });
    }
    const edition = await getLatestEdition().catch(() => null);
    return new Response(JSON.stringify({ success: true, clip: buildFallbackClip(edition) }), {
      status: 200,
      headers: RESPONSE_HEADERS,
    });
  }
};
