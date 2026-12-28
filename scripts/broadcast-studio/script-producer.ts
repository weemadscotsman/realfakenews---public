/**
 * RFN Broadcast Script Producer
 *
 * Converts an approved newsroom story snapshot into a strict 20-second JSON broadcast script
 * (42-52 spoken words, 3-5 scenes, multi-speaker cast lines, clearly labelled AD close)
 * and runs mandatory fail-closed safety review before any voice or video rendering starts.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  generateWithRole,
  extractJsonString,
  reviewForPublication,
} from '../../netlify/functions/lib/shared';

export interface BroadcastScene {
  startSec: number;
  endSec: number;
  visualPrompt: string;
  caption: string;
  assetKind: 'cast-art' | 'headline-card' | 'interrupt-card' | 'promo-card';
}

export interface BroadcastVoiceLine {
  speaker: string;
  text: string;
  startHintSec: number;
}

export interface BroadcastScript {
  clipId: string;
  editionId: string;
  storyId: string;
  fictionLabel: 'SATIRICAL FICTION — AI GENERATED';
  headline: string;
  durationTargetSec: 20;
  scenes: BroadcastScene[];
  voiceLines: BroadcastVoiceLine[];
  musicMood: 'urgent-news' | 'dry-comedy' | 'appliance-uprising';
  sourceLinks: string[];
  promotionId?: string;
  promotionName?: string;
  promotionPitch?: string;
  promotionUrl?: string;
  safetyReceiptId: string;
  version: '1.0';
  modelUsed: string;
}

export interface SourceStorySnapshot {
  id: string;
  slug: string;
  section: string;
  headline: string;
  excerpt: string;
  reporter: string;
  originalSource?: string;
  teaCircleComments?: Array<{ character: string; quote: string }>;
}

export interface PromoSnapshot {
  promoId: string;
  name: string;
  pitch: string;
  clickUrl: string;
}

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export async function produceBroadcastScript(
  story: SourceStorySnapshot,
  editionId: string,
  promo: PromoSnapshot | undefined,
  workDir: string
): Promise<{ script: BroadcastScript; safetyReceipt: Record<string, unknown> }> {
  const clipId = `rfn-${story.section}-${editionId}`.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 56);
  const anchor = story.reporter || 'Clive Pressington III';
  const interrupter = story.teaCircleComments?.[0]?.character || 'Unit 404';
  const promoName = promo?.name || 'PURP TV';
  const promoPitch =
    promo?.pitch || 'Sponsored break: Check out PURP TV for your big-screen entertainment hub.';

  const userPrompt = `Write a tight 20-second satirical TV news broadcast script based strictly on this fictional appliance/newsroom story.

STORY HEADLINE: "${story.headline}"
STORY EXCERPT: "${story.excerpt}"
PRIMARY ANCHOR: ${anchor}
INTERRUPTING CO-HOST: ${interrupter}
SPONSORED CLOSE (clearly an AD): ${promoName}

STRICT REQUIREMENTS:
- Total spoken words across ALL voiceLines MUST be between 42 and 55 English words so it fits comfortably in 18-22 seconds.
- Use ONLY fictional appliances, kitchen objects, and newsroom cast members. DO NOT mention real politicians, real criminal allegations, or real people's wrongdoing.
- Return 3 voiceLines:
  1) ${anchor}: Punchy breaking lead (18-22 words)
  2) ${interrupter}: Quick comedic interruption (13-17 words)
  3) ${anchor}: Quick sign-off explicitly naming this as an AD for ${promoName} (11-16 words)
- Return 4 scenes covering 0-5, 5-10, 10-15, and 15-20 seconds.

Return STRICT JSON only:
{
  "headline": "Short TV lower-third headline under 10 words",
  "musicMood": "urgent-news",
  "scenes": [
    { "startSec": 0, "endSec": 5, "visualPrompt": "description", "caption": "short text", "assetKind": "cast-art" },
    { "startSec": 5, "endSec": 10, "visualPrompt": "description", "caption": "short text", "assetKind": "headline-card" },
    { "startSec": 10, "endSec": 15, "visualPrompt": "description", "caption": "short text", "assetKind": "interrupt-card" },
    { "startSec": 15, "endSec": 20, "visualPrompt": "description", "caption": "AD: ${promoName}", "assetKind": "promo-card" }
  ],
  "voiceLines": [
    { "speaker": "${anchor}", "text": "...", "startHintSec": 0.3 },
    { "speaker": "${interrupter}", "text": "...", "startHintSec": 8.0 },
    { "speaker": "${anchor}", "text": "...", "startHintSec": 14.5 }
  ]
}`;

  const callProducer = async (extraFeedback = '') => {
    const res = await generateWithRole(
      'writer',
      [
        {
          role: 'system',
          content:
            'You are the Broadcast Script Producer for Real Fake News TV. Output strict JSON only, no markdown fences.',
        },
        { role: 'user', content: extraFeedback ? `${userPrompt}\n\n${extraFeedback}` : userPrompt },
      ],
      { temperature: 0.85, maxTokens: 700, jsonMode: true, timeoutMs: 20000 }
    );
    const parsed = JSON.parse(extractJsonString(res.text));
    const rawLines: BroadcastVoiceLine[] = Array.isArray(parsed.voiceLines)
      ? parsed.voiceLines.slice(0, 3).map((l: any, i: number) => ({
          speaker: String(l?.speaker || (i === 1 ? interrupter : anchor)).trim(),
          text: String(l?.text || '').replace(/\s+/g, ' ').trim(),
          startHintSec: Number.isFinite(Number(l?.startHintSec)) ? Number(l.startHintSec) : i * 6.5,
        }))
      : [];
    return { res, parsed, rawLines };
  };

  let { res, parsed, rawLines } = await callProducer();
  let totalWords = rawLines.reduce((sum, l) => sum + countWords(l.text), 0);

  if (rawLines.length === 0 || rawLines.some((l) => !l.text) || totalWords < 38) {
    console.warn(`[ScriptProducer] First draft too short (${totalWords} words); retrying for 42-55 words...`);
    const retry = await callProducer(
      `CORRECTION: Your previous draft only had ${totalWords} spoken words across all voiceLines. Expand the lines so the total spoken word count is strictly between 44 and 54 words (Line 1: 19-21 words, Line 2: 14-16 words, Line 3: 12-15 words).`
    );
    res = retry.res;
    parsed = retry.parsed;
    rawLines = retry.rawLines;
    totalWords = rawLines.reduce((sum, l) => sum + countWords(l.text), 0);
  }

  if (rawLines.length === 0 || rawLines.some((l) => !l.text)) {
    throw new Error('Broadcast script producer returned empty voiceLines');
  }
  const fullReviewText = [
    String(parsed.headline || story.headline),
    ...rawLines.map((l) => `${l.speaker}: ${l.text}`),
    promoPitch,
  ].join('\n');

  // Mandatory fail-closed safety review before synthesis or rendering
  const review = await reviewForPublication([{ id: clipId, text: fullReviewText }]);
  if (review.status !== 'reviewed' || review.flaggedIds.includes(clipId)) {
    throw new Error(
      `Broadcast script blocked by fail-closed safety review (status=${review.status}): ${review.notes.join('; ')}`
    );
  }

  const safetyReceiptId = `sr-${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`;
  const scenes: BroadcastScene[] =
    Array.isArray(parsed.scenes) && parsed.scenes.length >= 3
      ? parsed.scenes.slice(0, 5).map((s: any, idx: number) => ({
          startSec: Number.isFinite(Number(s?.startSec)) ? Number(s.startSec) : idx * 5,
          endSec: Number.isFinite(Number(s?.endSec)) ? Number(s.endSec) : (idx + 1) * 5,
          visualPrompt: String(s?.visualPrompt || 'Newsroom desk scene'),
          caption: String(s?.caption || ''),
          assetKind:
            s?.assetKind === 'headline-card' ||
            s?.assetKind === 'interrupt-card' ||
            s?.assetKind === 'promo-card'
              ? s.assetKind
              : 'cast-art',
        }))
      : [
          { startSec: 0, endSec: 5, visualPrompt: 'Anchor desk lead', caption: 'BREAKING', assetKind: 'cast-art' },
          { startSec: 5, endSec: 10, visualPrompt: 'Headline card', caption: story.headline.slice(0, 60), assetKind: 'headline-card' },
          { startSec: 10, endSec: 15, visualPrompt: 'Cast interrupt', caption: `${interrupter} interrupts`, assetKind: 'interrupt-card' },
          { startSec: 15, endSec: 20, visualPrompt: 'Sponsored AD close', caption: `AD: ${promoName}`, assetKind: 'promo-card' },
        ];

  const script: BroadcastScript = {
    clipId,
    editionId,
    storyId: story.id,
    fictionLabel: 'SATIRICAL FICTION — AI GENERATED',
    headline: String(parsed.headline || story.headline).trim().slice(0, 84),
    durationTargetSec: 20,
    scenes,
    voiceLines: rawLines,
    musicMood:
      parsed.musicMood === 'dry-comedy' || parsed.musicMood === 'appliance-uprising'
        ? parsed.musicMood
        : 'urgent-news',
    sourceLinks: [`https://realfakenewz.netlify.app/article/${story.slug}`],
    promotionId: promo?.promoId,
    promotionName: promoName,
    promotionPitch: promoPitch,
    promotionUrl: promo
      ? `https://realfakenewz.netlify.app${promo.clickUrl.startsWith('/') ? promo.clickUrl : `/${promo.clickUrl}`}`
      : 'https://realfakenewz.netlify.app',
    safetyReceiptId,
    version: '1.0',
    modelUsed: res.model,
  };

  const safetyReceipt = {
    receiptId: safetyReceiptId,
    clipId,
    status: review.status,
    flaggedIds: review.flaggedIds,
    model: review.model,
    notes: review.notes,
    spokenWordCount: totalWords,
    checkedAt: new Date().toISOString(),
  };

  await fs.mkdir(workDir, { recursive: true });
  await fs.writeFile(path.join(workDir, 'script.json'), JSON.stringify(script, null, 2), 'utf8');
  await fs.writeFile(
    path.join(workDir, 'safety-receipt.json'),
    JSON.stringify(safetyReceipt, null, 2),
    'utf8'
  );

  return { script, safetyReceipt };
}
