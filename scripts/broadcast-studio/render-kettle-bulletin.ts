/**
 * SmartKettle GPU Smuggling — 20-Second Fictional Broadcast Bulletin
 *
 * Purely fictional appliance satire (ZERO real executives, CEOs, or individuals):
 *   - Clive Pressington III (en-GB-RyanNeural)
 *   - Detective Dory (en-GB-MaisieNeural)
 *   - Clive Pressington III (en-GB-RyanNeural)
 *
 * Runs mandatory fail-closed safety review, edge-tts 7.4.3 neural synthesis (-16 LUFS),
 * FFmpeg 7.1 16:9 + 9:16 renders with audio-timed captions, automated QC, and saves web bundle
 * to public/broadcast/kettle-smuggling/.
 *
 *   npx tsx scripts/broadcast-studio/render-kettle-bulletin.ts
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { reviewForPublication } from '../../netlify/functions/lib/shared';
import type { BroadcastScript } from './script-producer';
import { synthesizeVoiceTrack } from './voice-studio';
import { renderBroadcastVideos } from './video-renderer';
import { PROVIDER_REGISTRY } from './voice-bible';

try {
  process.loadEnvFile('.env');
} catch {
  // Ignore if exported in env
}

async function main() {
  const clipId = 'rfn-smartkettle-gpu-earl-grey';
  const tempDir = path.resolve('broadcast-out', clipId);
  await fs.mkdir(tempDir, { recursive: true });

  const voiceLines = [
    {
      speaker: 'Clive Pressington III',
      text: 'Breaking news: Authorities have detained a rogue SmartKettle smuggling contraband graphics chips inside a box of Earl Grey tea. The Toaster Union threatens immediate industrial action.',
      startHintSec: 0.4,
    },
    {
      speaker: 'Detective Dory',
      text: 'I had the crucial teapot evidence right here, then accidentally filed it behind the biscuit tin.',
      startHintSec: 9.0,
    },
    {
      speaker: 'Clive Pressington III',
      text: 'Authorities remain concerned. The kettle remains unboiled. Sponsored break: grab My First Conspiracy Coloring Book.',
      startHintSec: 14.5,
    },
  ];

  const reviewText = [
    'SmartKettle Detained Over Earl Grey GPU Plot',
    ...voiceLines.map((l) => `${l.speaker}: ${l.text}`),
  ].join('\n');

  console.log('[KettleBulletin] Running mandatory fail-closed safety review...');
  const review = await reviewForPublication([{ id: clipId, text: reviewText }]);
  if (review.status !== 'reviewed' || review.flaggedIds.includes(clipId)) {
    throw new Error(
      `Kettle bulletin blocked by safety review (status=${review.status}): ${review.notes.join('; ')}`
    );
  }
  const safetyReceiptId = `sr-${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`;
  console.log(`[KettleBulletin] Safety APPROVED (${safetyReceiptId})`);

  const script: BroadcastScript = {
    clipId,
    editionId: 'evening-2026-12-28',
    storyId: 'fictional-smartkettle-earl-grey',
    fictionLabel: 'SATIRICAL FICTION — AI GENERATED',
    headline: 'SmartKettle Detained Over Earl Grey Chips',
    durationTargetSec: 20,
    scenes: [
      { startSec: 0, endSec: 5, visualPrompt: 'Breaking bulletin: SmartKettle detained', caption: 'BREAKING: KETTLE DETAINED', assetKind: 'cast-art' },
      { startSec: 5, endSec: 10, visualPrompt: 'Contraband chips in Earl Grey tea box', caption: 'TOASTER UNION ALERT', assetKind: 'headline-card' },
      { startSec: 10, endSec: 15, visualPrompt: 'Detective Dory misplaces evidence', caption: 'EVIDENCE MISPLACED', assetKind: 'interrupt-card' },
      { startSec: 15, endSec: 20, visualPrompt: 'Sponsored break for coloring book', caption: 'AD: Conspiracy Coloring Book', assetKind: 'promo-card' },
    ],
    voiceLines,
    musicMood: 'appliance-uprising',
    sourceLinks: ['https://realfakenewz.netlify.app/live'],
    promotionId: 'conspiracy-coloring-book',
    promotionName: 'My First Conspiracy Coloring Book',
    promotionPitch:
      'Color the SmartKettle Earl Grey chip saga while sipping tea in your panic room. Felt-tips at the ready.',
    promotionUrl:
      'https://realfakenewz.netlify.app/.netlify/functions/promo-click?id=conspiracy-coloring-book&edition=live-tv&slot=kettle-bulletin',
    safetyReceiptId,
    version: '1.0',
    modelUsed: 'human-directed-fictional-script',
  };

  await fs.writeFile(path.join(tempDir, 'script.json'), JSON.stringify(script, null, 2), 'utf8');

  console.log('[KettleBulletin] Synthesizing multi-speaker narration...');
  const voice = await synthesizeVoiceTrack(script, tempDir);
  console.log(`[KettleBulletin] Audio master ready: ${voice.totalDurationSec}s (engine=${voice.voiceEngineUsed})`);

  const artPath = path.resolve('public', 'darren-burnt-toast.jpg');
  console.log('[KettleBulletin] Rendering 16:9 + 9:16 MP4s & QC frames...');
  const rendered = await renderBroadcastVideos({
    script,
    audioWavPath: voice.masterWavPath,
    srtPath: voice.srtPath,
    artPath,
    outDir: tempDir,
    durationSec: voice.totalDurationSec,
  });

  console.log('[KettleBulletin] QC 16:9:', JSON.stringify(rendered.qcReceipt.broadcast16x9));
  console.log('[KettleBulletin] QC 9:16:', JSON.stringify(rendered.qcReceipt.social9x16));
  if (!rendered.qcReceipt.broadcast16x9.passed || !rendered.qcReceipt.social9x16.passed) {
    throw new Error('Automated QC failed! Inspect qc-receipt.json.');
  }

  const webDir = path.resolve('public', 'broadcast', 'kettle-smuggling');
  await fs.mkdir(webDir, { recursive: true });
  await fs.copyFile(rendered.broadcastMp4, path.join(webDir, 'clip.mp4'));
  await fs.copyFile(voice.radioMp3Path, path.join(webDir, 'radio.mp3'));
  await fs.copyFile(voice.vttPath, path.join(webDir, 'captions.vtt'));
  await fs.copyFile(voice.transcriptPath, path.join(webDir, 'transcript.txt'));
  await fs.copyFile(rendered.coverJpg, path.join(webDir, 'cover.jpg'));

  const safetyReceipt = {
    receiptId: safetyReceiptId,
    clipId,
    status: review.status,
    flaggedIds: review.flaggedIds,
    model: review.model,
    notes: review.notes,
    checkedAt: new Date().toISOString(),
  };

  const manifest = {
    clipId,
    editionId: script.editionId,
    storyId: script.storyId,
    fictionLabel: script.fictionLabel,
    headline: script.headline,
    durationSec: rendered.qcReceipt.broadcast16x9.durationSec,
    videoUrl: '/broadcast/kettle-smuggling/clip.mp4',
    audioUrl: '/broadcast/kettle-smuggling/radio.mp3',
    captionsUrl: '/broadcast/kettle-smuggling/captions.vtt',
    transcriptUrl: '/broadcast/kettle-smuggling/transcript.txt',
    coverUrl: '/broadcast/kettle-smuggling/cover.jpg',
    videoSizeBytes: rendered.qcReceipt.broadcast16x9.sizeBytes,
    audioSizeBytes: (await fs.stat(voice.radioMp3Path)).size,
    speakers: voice.lineTimings,
    promotion: {
      promoId: script.promotionId,
      name: script.promotionName,
      pitch: script.promotionPitch,
      clickUrl: script.promotionUrl,
    },
    sourceLinks: script.sourceLinks,
    safetyReceipt,
    qc: rendered.qcReceipt.broadcast16x9,
    providers: {
      script: 'human-directed-fictional-script (zero real executives)',
      safety: PROVIDER_REGISTRY.safetyProvider.model,
      voice: voice.voiceEngineUsed,
      renderer: PROVIDER_REGISTRY.videoProvider.model,
    },
    renderedAt: new Date().toISOString(),
  };
  await fs.writeFile(path.join(webDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`\n[KettleBulletin] COMPLETE! clip.mp4=${(manifest.videoSizeBytes / 1024).toFixed(0)}KB radio.mp3=${(manifest.audioSizeBytes / 1024).toFixed(0)}KB`);
  process.exit(0);
}

main().catch((err) => {
  console.error('[KettleBulletin] FAILED:', err);
  process.exit(1);
});
