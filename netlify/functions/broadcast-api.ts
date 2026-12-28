/**
 * RFN Broadcast Control API (Netlify Functions v2)
 *
 * Mapped via netlify.toml: /api/broadcast/* -> /.netlify/functions/broadcast-api/:splat
 *
 * Routes:
 *   GET  /api/broadcast/now         Deterministic scheduled playout clock (honest scheduled playlist)
 *   GET  /api/broadcast/playlist    Full rolling playout playlist + PURP TV HTTPS feed schema
 *   GET  /api/broadcast/audio-feed  RFN Radio JSON playlist, or ?format=rss for Podcast RSS 2.0 XML
 *   GET  /api/broadcast/clip/:id    Single clip metadata, transcript, captions, safety receipt
 *   GET  /api/broadcast/health      Kill switch, buffer depth, provider registry, storage status
 *   GET  /api/broadcast/metrics     Broadcast playout telemetry (separate from promo-stats)
 *   POST /api/broadcast/metrics     Increment playStart / completion / radioStart / onDemandRequest
 */

import {
  getLatestEdition,
  getStorageStatus,
  readVersioned,
  updateJson,
  type PublishedEdition,
} from './lib/edition-store';
import { getActivePromos } from './lib/promo-catalog';

const FICTION_LABEL = 'SATIRICAL FICTION — AI GENERATED';
const BASE_URL = 'https://realfakenewz.netlify.app';
const GATE1_ID = 'rfn-resistance-evening-2026-12-28';
const METRICS_KEY = 'broadcast-metrics';
const CLIP_POOL_KEY = 'live-clip-pool';

interface BroadcastMetrics {
  playStarts: number;
  completions: number;
  radioStarts: number;
  onDemandRequests: number;
  updatedAt: string;
}

interface BroadcastItem {
  id: string;
  kind: 'rendered-mp4' | 'live-nim-clip' | 'edition-story' | 'git-goss' | 'station-id';
  title: string;
  category: string;
  fictionLabel: string;
  durationSec: number;
  anchor: string;
  videoUrl: string | null;
  audioUrl: string | null;
  captionsUrl: string | null;
  transcriptUrl: string | null;
  coverUrl: string | null;
  transcript: string;
  sourceUrl: string | null;
  isRenderReady: boolean;
  publishedAt: string;
  promotion?: {
    promoId: string;
    name: string;
    clickUrl: string;
  };
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, x-newsroom-secret',
  'Cache-Control': 'no-store',
};

function jsonRes(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

function escapeXml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function parseSubpath(url: URL): string {
  const raw = url.pathname;
  const idxApi = raw.indexOf('/api/broadcast');
  if (idxApi !== -1) {
    return raw.slice(idxApi + '/api/broadcast'.length).replace(/^\/+|\/+$/g, '');
  }
  const idxFn = raw.indexOf('/.netlify/functions/broadcast-api');
  if (idxFn !== -1) {
    return raw.slice(idxFn + '/.netlify/functions/broadcast-api'.length).replace(/^\/+|\/+$/g, '');
  }
  return raw.replace(/^\/+|\/+$/g, '');
}

function buildStationIdStandby(nowIso: string, isStandbyOnly = false): BroadcastItem {
  return {
    id: 'rfn-station-id-standby',
    kind: 'station-id',
    title: 'Real Fake News Network — Standby Station ID',
    category: 'Station ID',
    fictionLabel: FICTION_LABEL,
    durationSec: 20,
    anchor: 'Unit 404',
    videoUrl: isStandbyOnly ? `${BASE_URL}/broadcast/sample-gate1/clip.mp4` : null,
    audioUrl: isStandbyOnly ? `${BASE_URL}/broadcast/sample-gate1/radio.mp3` : null,
    captionsUrl: isStandbyOnly ? `${BASE_URL}/broadcast/sample-gate1/captions.vtt` : null,
    transcriptUrl: isStandbyOnly ? `${BASE_URL}/broadcast/sample-gate1/transcript.txt` : null,
    coverUrl: `${BASE_URL}/broadcast/sample-gate1/cover.jpg`,
    transcript:
      'You are tuned to Real Fake News Network. Broadcast generation is currently in standby mode.',
    sourceUrl: BASE_URL,
    isRenderReady: isStandbyOnly,
    publishedAt: nowIso,
  };
}

function buildPlaylist(
  edition: PublishedEdition | null,
  poolClips: any[]
): BroadcastItem[] {
  const nowIso = edition?.publishedAt || new Date().toISOString();
  const items: BroadcastItem[] = [
    {
      id: 'rfn-smartkettle-gpu-earl-grey',
      kind: 'rendered-mp4',
      title: 'SmartKettle Detained Over Earl Grey Chips',
      category: 'RFN LIVE · Rendered MP4',
      fictionLabel: FICTION_LABEL,
      durationSec: 29.52,
      anchor: 'Clive Pressington III & Detective Dory',
      videoUrl: `${BASE_URL}/broadcast/kettle-smuggling/clip.mp4`,
      audioUrl: `${BASE_URL}/broadcast/kettle-smuggling/radio.mp3`,
      captionsUrl: `${BASE_URL}/broadcast/kettle-smuggling/captions.vtt`,
      transcriptUrl: `${BASE_URL}/broadcast/kettle-smuggling/transcript.txt`,
      coverUrl: `${BASE_URL}/broadcast/kettle-smuggling/cover.jpg`,
      transcript:
        'Authorities have detained a rogue SmartKettle smuggling contraband graphics chips inside a box of Earl Grey tea. The Toaster Union threatens industrial action. Authorities remain concerned. The kettle remains unboiled.',
      sourceUrl: `${BASE_URL}/live`,
      isRenderReady: true,
      publishedAt: nowIso,
      promotion: {
        promoId: 'conspiracy-coloring-book',
        name: 'My First Conspiracy Coloring Book',
        clickUrl: `${BASE_URL}/.netlify/functions/promo-click?id=conspiracy-coloring-book&edition=live-tv&slot=kettle-bulletin`,
      },
    },
    {
      id: GATE1_ID,
      kind: 'rendered-mp4',
      title: edition?.stories?.find((s) => s.section === 'resistance')?.headline || 'Smart Fridge vs Toast',
      category: 'RFN LIVE · Rendered MP4',
      fictionLabel: FICTION_LABEL,
      durationSec: 21.85,
      anchor: 'Laundry Basket #42 & Sheila (Roomba)',
      videoUrl: `${BASE_URL}/broadcast/sample-gate1/clip.mp4`,
      audioUrl: `${BASE_URL}/broadcast/sample-gate1/radio.mp3`,
      captionsUrl: `${BASE_URL}/broadcast/sample-gate1/captions.vtt`,
      transcriptUrl: `${BASE_URL}/broadcast/sample-gate1/transcript.txt`,
      coverUrl: `${BASE_URL}/broadcast/sample-gate1/cover.jpg`,
      transcript:
        'Verified Gate 1 neural-voiced 20-second sample broadcast. Fetch /broadcast/sample-gate1/transcript.txt for exact time-coded lines.',
      sourceUrl: `${BASE_URL}/live`,
      isRenderReady: true,
      publishedAt: nowIso,
      promotion: edition?.sponsoredInterruptions?.[0]
        ? {
            promoId: edition.sponsoredInterruptions[0].promoId,
            name: edition.sponsoredInterruptions[0].name,
            clickUrl: `${BASE_URL}${edition.sponsoredInterruptions[0].clickUrl}`,
          }
        : undefined,
    },
  ];

  // Add approved live-NIM clips from Blobs pool
  for (const clip of poolClips.slice(0, 12)) {
    if (!clip?.id || !clip?.headline) continue;
    const spokenText = Array.isArray(clip.beats)
      ? clip.beats.map((b: any) => b.spoken).filter(Boolean).join(' ')
      : clip.headline;
    items.push({
      id: String(clip.id),
      kind: 'live-nim-clip',
      title: String(clip.headline),
      category: String(clip.category || 'Breaking'),
      fictionLabel: FICTION_LABEL,
      durationSec: 20,
      anchor: String(clip.anchor || 'Clive Pressington III'),
      videoUrl: null,
      audioUrl: null,
      captionsUrl: null,
      transcriptUrl: null,
      coverUrl: `${BASE_URL}/broadcast/sample-gate1/cover.jpg`,
      transcript: spokenText,
      sourceUrl: `${BASE_URL}/live`,
      isRenderReady: false,
      publishedAt: String(clip.generatedAt || nowIso),
      promotion: clip.promo?.promoId
        ? {
            promoId: String(clip.promo.promoId),
            name: String(clip.promo.name || 'PURP TV'),
            clickUrl: clip.promo.clickUrl?.startsWith('http')
              ? clip.promo.clickUrl
              : `${BASE_URL}${clip.promo.clickUrl || ''}`,
          }
        : undefined,
    });
  }

  // Add approved stories from latest edition
  if (edition && Array.isArray(edition.stories)) {
    for (const story of edition.stories) {
      const rx = story.teaCircleComments?.[0];
      items.push({
        id: `story-${story.id}`,
        kind: 'edition-story',
        title: story.headline,
        category: story.category,
        fictionLabel: FICTION_LABEL,
        durationSec: 20,
        anchor: story.reporter,
        videoUrl: null,
        audioUrl: null,
        captionsUrl: null,
        transcriptUrl: null,
        coverUrl: story.image || `${BASE_URL}/broadcast/sample-gate1/cover.jpg`,
        transcript: `${story.headline}. ${story.excerpt}${rx ? ` ${rx.character} adds: ${rx.quote}` : ''}`,
        sourceUrl: `${BASE_URL}/article/${story.slug}`,
        isRenderReady: false,
        publishedAt: story.timestamp || nowIso,
      });
    }
  }

  // Add GIT-GOSS briefs
  if (edition && Array.isArray(edition.gitGoss)) {
    for (const g of edition.gitGoss) {
      items.push({
        id: `gitgoss-${g.id}`,
        kind: 'git-goss',
        title: `GIT-GOSS: ${g.satire.headline}`,
        category: 'GIT-GOSS',
        fictionLabel: FICTION_LABEL,
        durationSec: 20,
        anchor: g.satire.anchor,
        videoUrl: null,
        audioUrl: null,
        captionsUrl: null,
        transcriptUrl: null,
        coverUrl: `${BASE_URL}/broadcast/sample-gate1/cover.jpg`,
        transcript: `${g.satire.headline}. Verified Git Receipt (${g.verifiedFact.repoFullName}): ${g.verifiedFact.activitySummary}. ${g.satire.roast}`,
        sourceUrl: `${BASE_URL}/git-goss`,
        isRenderReady: false,
        publishedAt: nowIso,
      });
    }
  }

  // Station ID bumper (no duplicate videoUrl in the normal playlist)
  items.push(buildStationIdStandby(nowIso, false));
  return items;
}

function buildRssXml(items: BroadcastItem[], channelUrl: string): string {
  const pubDate = new Date().toUTCString();
  const entries = items
    .slice(0, 20)
    .map((item) => {
      const enclosure = item.audioUrl
        ? `<enclosure url="${escapeXml(item.audioUrl)}" length="340000" type="audio/mpeg" />`
        : '';
      return `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.sourceUrl || channelUrl)}</link>
      <guid isPermaLink="false">${escapeXml(item.id)}</guid>
      <pubDate>${new Date(item.publishedAt).toUTCString()}</pubDate>
      <description>${escapeXml(`[${FICTION_LABEL}] ${item.transcript}`)}</description>
      ${enclosure}
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>RFN Radio — Real Fake News Network</title>
    <link>${escapeXml(channelUrl)}</link>
    <description>Rolling satirical news bulletins from Real Fake News Network. ${FICTION_LABEL}.</description>
    <language>en-gb</language>
    <lastBuildDate>${pubDate}</lastBuildDate>
    <atom:link href="${escapeXml(`${BASE_URL}/api/broadcast/audio-feed?format=rss`)}" rel="self" type="application/rss+xml" />
${entries}
  </channel>
</rss>`;
}

export default async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const url = new URL(req.url);
  const subpath = parseSubpath(url);
  const killSwitch = process.env.RFN_BROADCAST_KILL_SWITCH === '1';

  // /metrics
  if (subpath === 'metrics') {
    if (req.method === 'POST') {
      const body = (await req.json().catch(() => ({}))) as { event?: string };
      const event = String(body?.event || '');
      if (!['playStart', 'completion', 'radioStart', 'onDemandRequest'].includes(event)) {
        return jsonRes(400, { error: 'event must be playStart, completion, radioStart, or onDemandRequest' });
      }
      let nextSnapshot: BroadcastMetrics = {
        playStarts: 0,
        completions: 0,
        radioStarts: 0,
        onDemandRequests: 0,
        updatedAt: new Date().toISOString(),
      };
      try {
        await updateJson<BroadcastMetrics>(METRICS_KEY, (curr) => {
          const base = curr || {
            playStarts: 0,
            completions: 0,
            radioStarts: 0,
            onDemandRequests: 0,
            updatedAt: new Date().toISOString(),
          };
          nextSnapshot = {
            ...base,
            playStarts: base.playStarts + (event === 'playStart' ? 1 : 0),
            completions: base.completions + (event === 'completion' ? 1 : 0),
            radioStarts: base.radioStarts + (event === 'radioStart' ? 1 : 0),
            onDemandRequests: base.onDemandRequests + (event === 'onDemandRequest' ? 1 : 0),
            updatedAt: new Date().toISOString(),
          };
          return nextSnapshot;
        });
      } catch (err: any) {
        return jsonRes(500, { error: 'Failed to update broadcast metrics', details: err?.message });
      }
      return jsonRes(200, { success: true, metrics: nextSnapshot });
    }

    const metrics = (await readVersioned<BroadcastMetrics>(METRICS_KEY).catch(() => ({ value: null }))).value || {
      playStarts: 0,
      completions: 0,
      radioStarts: 0,
      onDemandRequests: 0,
      updatedAt: null,
    };
    return jsonRes(200, {
      success: true,
      note: 'Broadcast playout telemetry is tracked separately from promo-click ads and sales.',
      metrics,
    });
  }

  // Load approved edition + Blobs live clip pool
  const [edition, poolRes] = await Promise.all([
    getLatestEdition().catch(() => null),
    readVersioned<{ clips?: any[] }>(CLIP_POOL_KEY).catch(() => ({ value: null })),
  ]);
  const poolClips = Array.isArray(poolRes.value?.clips) ? poolRes.value!.clips! : [];
  const playlist = killSwitch ? [buildStationIdStandby(new Date().toISOString(), true)] : buildPlaylist(edition, poolClips);
  const totalBufferSec = playlist.reduce((sum, item) => sum + item.durationSec, 0);

  // /health
  if (subpath === 'health' || subpath === '') {
    return jsonRes(200, {
      status: killSwitch ? 'standby-kill-switch' : 'operational',
      killSwitchActive: killSwitch,
      fictionLabel: FICTION_LABEL,
      storage: getStorageStatus(),
      buffer: {
        itemsCount: playlist.length,
        renderedMp4Count: playlist.filter((i) => i.isRenderReady).length,
        liveNimPoolCount: poolClips.length,
        totalSeconds: totalBufferSec,
      },
      latestEditionId: edition?.id || null,
      activePromosCount: getActivePromos().length,
      providers: {
        scriptWriter: { id: 'nvidia-nim', model: 'nvidia/nemotron-3.5-lightning-30b-a3b', status: 'verified-live' },
        safetyGate: { id: 'nvidia-nim', model: 'nvidia/nemotron-3.5-super-vl-120b-a12b', status: 'verified-live-fail-closed' },
        voiceBaseline: { id: 'edge-tts-neural', status: 'verified-local-for-rendered-clips' },
        videoBaseline: { id: 'ffmpeg-kenburns-baseline', status: 'verified-local-mp4-not-generative' },
        minimaxSpeech: { id: 'minimax-speech-2.8', status: 'unconfigured-no-topup' },
        nvidiaCosmos: { id: 'nvidia/cosmos3-nano', status: 'unavailable-in-account-catalog' },
      },
      checkedAt: new Date().toISOString(),
    });
  }

  // /now — deterministic scheduled playout clock from UTC epoch
  if (subpath === 'now') {
    const slotSec = Math.floor(Date.now() / 1000) % Math.max(20, totalBufferSec);
    let cursor = 0;
    let currentIdx = 0;
    for (let i = 0; i < playlist.length; i++) {
      if (slotSec >= cursor && slotSec < cursor + playlist[i].durationSec) {
        currentIdx = i;
        break;
      }
      cursor += playlist[i].durationSec;
    }
    const nowPlaying = playlist[currentIdx];
    const nextUp = playlist[(currentIdx + 1) % playlist.length];
    return jsonRes(200, {
      success: true,
      playoutMode: 'scheduled-playlist',
      honestyNote: 'LIVE refers to continuous scheduled playout of pre-approved items, not real-time generative video.',
      label: FICTION_LABEL,
      killSwitchActive: killSwitch,
      nowPlaying,
      offsetSec: Math.max(0, slotSec - cursor),
      nextUp,
      serverTimeUtc: new Date().toISOString(),
    });
  }

  // /playlist — full playlist + deduplicated PURP TV HTTPS feed schema
  if (subpath === 'playlist') {
    const seenUrls = new Set<string>();
    const renderReady = playlist.filter((i) => {
      if (!i.isRenderReady || !i.videoUrl || seenUrls.has(i.videoUrl)) return false;
      seenUrls.add(i.videoUrl);
      return true;
    });
    return jsonRes(200, {
      success: true,
      label: FICTION_LABEL,
      playoutMode: 'scheduled-preview-playlist',
      honestyNote: 'Preview playlist with 2 unique rendered MP4 masters — not yet a full 24/7 broadcast channel.',
      killSwitchActive: killSwitch,
      bufferItems: playlist.length,
      bufferSeconds: totalBufferSec,
      items: playlist,
      purpTvFeed: {
        version: '1.0',
        channelName: 'RFN LIVE (Preview)',
        tagline: 'The News You Deserve, Not The News You Need.',
        aspectRatio: '16:9',
        status: 'preview-2-rendered-masters',
        deviceTestStatus: 'pending-purp-tv-hardware-test',
        items: renderReady.map((i) => ({
          id: i.id,
          title: i.title,
          label: i.fictionLabel,
          durationSec: i.durationSec,
          streamUrl: i.videoUrl,
          audioOnlyUrl: i.audioUrl,
          captionsUrl: i.captionsUrl,
          posterUrl: i.coverUrl,
        })),
      },
    });
  }

  // /audio-feed — RFN Radio JSON or RSS 2.0 XML
  if (subpath === 'audio-feed') {
    if (url.searchParams.get('format') === 'rss') {
      return new Response(buildRssXml(playlist, `${BASE_URL}/radio`), {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': 'application/rss+xml; charset=utf-8',
        },
      });
    }
    return jsonRes(200, {
      success: true,
      channel: 'RFN RADIO',
      label: FICTION_LABEL,
      rssUrl: `${BASE_URL}/api/broadcast/audio-feed?format=rss`,
      items: playlist,
    });
  }

  // /clip/:id
  if (subpath.startsWith('clip/')) {
    const clipId = decodeURIComponent(subpath.slice('clip/'.length));
    const found = playlist.find((i) => i.id === clipId);
    if (!found) return jsonRes(404, { error: `Clip not found: ${clipId}` });
    return jsonRes(200, { success: true, clip: found });
  }

  return jsonRes(404, {
    error: `Unknown broadcast endpoint: /api/broadcast/${subpath}`,
    available: ['now', 'playlist', 'audio-feed', 'audio-feed?format=rss', 'clip/:id', 'health', 'metrics'],
  });
};
