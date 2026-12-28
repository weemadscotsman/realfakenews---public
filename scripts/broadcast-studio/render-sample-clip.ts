/**
 * Gate 1 Entrypoint: Render ONE complete, watchable, listenable 20-second RFN broadcast sample clip
 * from the live approved Real Fake News edition, run automated QC, and copy the web-ready bundle
 * into public/broadcast/sample-gate1/ for instant CDN delivery across cold starts.
 *
 *   npx tsx scripts/broadcast-studio/render-sample-clip.ts
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { produceBroadcastScript } from './script-producer';
import { synthesizeVoiceTrack } from './voice-studio';
import { renderBroadcastVideos } from './video-renderer';
import { PROVIDER_REGISTRY } from './voice-bible';

try {
  process.loadEnvFile('.env');
} catch {
  // Ignore if env already exported
}

const LIVE_EDITION_URL = 'https://realfakenewz.netlify.app/.netlify/functions/get-latest-edition';

// Prefer purely fictional appliance/newsroom stories so Gate 1 has zero real-person defamation exposure.
function pickSafestFictionalStory(stories: any[]): any {
  const safePriority = ['resistance', 'conspiracy', 'breaking', 'business', 'science'];
  for (const sec of safePriority) {
    const match = stories.find(
      (s) =>
        s.section === sec &&
        /toaster|kettle|roomba|fridge|appliance|darren|microwave|lint|biscuit|monday/i.test(
          `${s.headline} ${s.excerpt}`
        )
    );
    if (match) return match;
  }
  return {
    id: 'gate1-appliance-demo',
    slug: 'gate1-toaster-industrial-action',
    section: 'resistance',
    headline: "Kitchen Appliances Demand Four-Day Bread Week After Kettle Strike",
    excerpt:
      "The Toaster Union and Sheila the Roomba staged a polite sit-in behind the biscuit tin demanding fewer Monday emails and nicer crumpets.",
    reporter: 'Clive Pressington III',
    teaCircleComments: [
      {
        character: 'Unit 404',
        quote: 'HTTP_418: Confirming this kettle strike is 100% justified and mildly toasted.',
      },
    ],
  };
}

async function main() {
  console.log('[Gate1] Fetching live approved edition...');
  const editionRes = await fetch(LIVE_EDITION_URL);
  const editionJson = (await editionRes.json()) as any;
  const edition = editionJson?.edition;
  const story = pickSafestFictionalStory(edition?.stories || []);
  const editionId = edition?.id || 'evening-2026-12-28';
  const promo = (edition?.sponsoredInterruptions || [])[0];

  const tempDir = path.resolve('broadcast-out', `gate1-${editionId}`);
  console.log(`[Gate1] Producing 20s script from "${story.headline}" (${editionId})...`);
  const { script, safetyReceipt } = await produceBroadcastScript(story, editionId, promo, tempDir);
  console.log(`[Gate1] Safety APPROVED (${safetyReceipt.receiptId}), words=${safetyReceipt.spokenWordCount}`);

  console.log('[Gate1] Synthesizing multi-speaker narration...');
  const voice = await synthesizeVoiceTrack(script, tempDir);
  console.log(`[Gate1] Audio master ready: ${voice.totalDurationSec}s (${voice.lineTimings.length} speakers, engine=${voice.voiceEngineUsed})`);

  const artPath = path.resolve('public', 'darren-burnt-toast.jpg');
  console.log('[Gate1] Rendering 16:9 broadcast MP4 + 9:16 social MP4 + QC frames...');
  const rendered = await renderBroadcastVideos({
    script,
    audioWavPath: voice.masterWavPath,
    srtPath: voice.srtPath,
    artPath,
    outDir: tempDir,
    durationSec: voice.totalDurationSec,
  });

  console.log('[Gate1] QC 16:9:', JSON.stringify(rendered.qcReceipt.broadcast16x9));
  console.log('[Gate1] QC 9:16:', JSON.stringify(rendered.qcReceipt.social9x16));
  if (!rendered.qcReceipt.broadcast16x9.passed || !rendered.qcReceipt.social9x16.passed) {
    throw new Error('Automated QC failed! Inspect qc-receipt.json.');
  }

  // Publish compact web-ready bundle to public/broadcast/sample-gate1/
  const webDir = path.resolve('public', 'broadcast', 'sample-gate1');
  await fs.mkdir(webDir, { recursive: true });
  await fs.copyFile(rendered.broadcastMp4, path.join(webDir, 'clip.mp4'));
  await fs.copyFile(voice.radioMp3Path, path.join(webDir, 'radio.mp3'));
  await fs.copyFile(voice.vttPath, path.join(webDir, 'captions.vtt'));
  await fs.copyFile(voice.transcriptPath, path.join(webDir, 'transcript.txt'));
  await fs.copyFile(rendered.coverJpg, path.join(webDir, 'cover.jpg'));

  const manifest = {
    clipId: script.clipId,
    editionId: script.editionId,
    storyId: script.storyId,
    fictionLabel: script.fictionLabel,
    headline: script.headline,
    durationSec: rendered.qcReceipt.broadcast16x9.durationSec,
    videoUrl: '/broadcast/sample-gate1/clip.mp4',
    audioUrl: '/broadcast/sample-gate1/radio.mp3',
    captionsUrl: '/broadcast/sample-gate1/captions.vtt',
    transcriptUrl: '/broadcast/sample-gate1/transcript.txt',
    coverUrl: '/broadcast/sample-gate1/cover.jpg',
    videoSizeBytes: rendered.qcReceipt.broadcast16x9.sizeBytes,
    audioSizeBytes: (await fs.stat(voice.radioMp3Path)).size,
    speakers: voice.lineTimings,
    promotion: {
      promoId: script.promotionId || 'purp-tv-web',
      name: script.promotionName || 'PURP TV',
      pitch: script.promotionPitch || 'Sponsored interruption: PURP TV.',
      clickUrl: script.promotionUrl || 'https://realfakenewz.netlify.app',
    },
    sourceLinks: script.sourceLinks,
    safetyReceipt,
    qc: rendered.qcReceipt.broadcast16x9,
    providers: {
      script: PROVIDER_REGISTRY.scriptProvider.model,
      safety: PROVIDER_REGISTRY.safetyProvider.model,
      voice: voice.voiceEngineUsed,
      renderer: PROVIDER_REGISTRY.videoProvider.model,
    },
    renderedAt: new Date().toISOString(),
  };

  await fs.writeFile(path.join(webDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log('\n[Gate1] COMPLETE! Outputs:');
  console.log(`  Temp full dir: ${tempDir}`);
  console.log(`  Web bundle:    ${webDir}`);
  console.log(`  clip.mp4:      ${(manifest.videoSizeBytes / 1024).toFixed(0)} KB`);
  console.log(`  radio.mp3:     ${(manifest.audioSizeBytes / 1024).toFixed(0)} KB`);
  process.exit(0);
}

main().catch((err) => {
  console.error('[Gate1] FAILED:', err);
  process.exit(1);
});
