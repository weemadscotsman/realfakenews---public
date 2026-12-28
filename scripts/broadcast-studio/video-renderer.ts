/**
 * RFN Broadcast Video Renderer & Automated QC
 *
 * Baseline always-works MP4 renderer using FFmpeg 7.1 + original approved cast art:
 *   - Ken Burns smooth zoom/pan (NOT claimed as generative video)
 *   - Hard-burned "SATIRICAL FICTION — AI GENERATED" watermark
 *   - Lower-third headline + visible amber "AD · SPONSORED BREAK" banner on final beat
 *   - Real audio-timed captions from captions.srt (invoked with cwd=workDir to avoid Windows path escaping)
 *   - Exports both 16:9 (1280x720) broadcast-16x9.mp4 and 9:16 (1080x1920) social-9x16.mp4
 *   - Runs automated codec, duration, audio volume, and black-frame QC
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { BroadcastScript } from './script-producer';

function runCmd(cmd: string, args: string[], cwd?: string): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
  });
}

function escapeDrawtext(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/'/g, '\u2019')
    .replace(/:/g, '\\:')
    .replace(/%/g, '\\%')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, ' ')
    .trim();
}

export interface QcResult {
  passed: boolean;
  file: string;
  sizeBytes: number;
  durationSec: number;
  hasH264Video: boolean;
  hasAacAudio: boolean;
  resolution: string;
  meanVolumeDb: number | null;
  blackFramesCount: number;
  notes: string[];
}

export interface RenderResult {
  broadcastMp4: string;
  socialMp4: string;
  coverJpg: string;
  qcFrames: string[];
  qcReceipt: {
    clipId: string;
    renderer: string;
    checkedAt: string;
    broadcast16x9: QcResult;
    social9x16: QcResult;
  };
}

async function runQc(filePath: string, expectedRes: string): Promise<QcResult> {
  const stat = await fs.stat(filePath);
  const probe = await runCmd('ffmpeg', ['-hide_banner', '-i', filePath]);
  const info = probe.stderr;
  const durMatch = info.match(/Duration:\s*(\d+):(\d+):(\d+)\.(\d+)/);
  const durationSec = durMatch
    ? Number(durMatch[1]) * 3600 + Number(durMatch[2]) * 60 + Number(durMatch[3]) + Number(`0.${durMatch[4]}`)
    : 0;
  const hasH264Video = /Video:\s*h264/i.test(info);
  const hasAacAudio = /Audio:\s*aac/i.test(info);
  const resMatch = info.match(/Video:.*?(\d{3,4}x\d{3,4})/);
  const resolution = resMatch ? resMatch[1] : 'unknown';

  const volProbe = await runCmd('ffmpeg', [
    '-hide_banner',
    '-i',
    filePath,
    '-af',
    'volumedetect',
    '-f',
    'null',
    process.platform === 'win32' ? 'NUL' : '/dev/null',
  ]);
  const meanMatch = volProbe.stderr.match(/mean_volume:\s*(-?[\d.]+)\s*dB/);
  const meanVolumeDb = meanMatch ? Number(meanMatch[1]) : null;

  const blkProbe = await runCmd('ffmpeg', [
    '-hide_banner',
    '-i',
    filePath,
    '-vf',
    'blackdetect=d=1.0:pic_th=0.98',
    '-f',
    'null',
    process.platform === 'win32' ? 'NUL' : '/dev/null',
  ]);
  const blackFramesCount = (blkProbe.stderr.match(/black_start:/g) || []).length;

  const notes: string[] = [];
  if (!hasH264Video) notes.push('Missing H.264 video stream');
  if (!hasAacAudio) notes.push('Missing AAC audio stream');
  if (resolution !== expectedRes) notes.push(`Expected ${expectedRes}, got ${resolution}`);
  if (durationSec < 12 || durationSec > 32) notes.push(`Unexpected duration: ${durationSec.toFixed(2)}s`);
  if (meanVolumeDb === null || meanVolumeDb < -45) notes.push(`Audio too quiet/missing: ${meanVolumeDb} dB`);
  if (blackFramesCount > 0) notes.push(`Detected ${blackFramesCount} black segment(s)`);

  return {
    passed: notes.length === 0,
    file: path.basename(filePath),
    sizeBytes: stat.size,
    durationSec: Number(durationSec.toFixed(2)),
    hasH264Video,
    hasAacAudio,
    resolution,
    meanVolumeDb,
    blackFramesCount,
    notes,
  };
}

export async function renderBroadcastVideos(opts: {
  script: BroadcastScript;
  audioWavPath: string;
  srtPath: string;
  artPath: string;
  outDir: string;
  durationSec: number;
}): Promise<RenderResult> {
  const { script, audioWavPath, artPath, outDir, durationSec } = opts;
  await fs.mkdir(outDir, { recursive: true });

  const fontArg =
    process.platform === 'win32'
      ? "fontfile='C\\:/Windows/Fonts/arialbd.ttf'"
      : "font='Sans'";
  const fps = 30;
  const totalFrames = Math.ceil(durationSec * fps);
  const adStart = Math.max(0, durationSec - 5.2).toFixed(2);
  const headlineEsc = escapeDrawtext(script.headline.slice(0, 62));
  const promoEsc = escapeDrawtext(`AD: ${(script.promotionName || 'PURP TV').slice(0, 38)}`);
  const watermarkEsc = escapeDrawtext(script.fictionLabel);

  const broadcastMp4 = path.join(outDir, 'broadcast-16x9.mp4');
  const socialMp4 = path.join(outDir, 'social-9x16.mp4');
  const coverJpg = path.join(outDir, 'cover.jpg');

  // 16:9 Broadcast render (1280x720)
  const filter16x9 = [
    `scale=1600:-1:force_original_aspect_ratio=increase`,
    `zoompan=z='min(zoom+0.00055,1.22)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=1280x720:fps=${fps}`,
    `eq=contrast=1.08:brightness=-0.06:saturation=0.92`,
    `drawbox=x=0:y=0:w=1280:h=56:color=0x0b0b12@0.88:t=fill`,
    `drawbox=x=0:y=56:w=1280:h=4:color=0xdc2626@1.0:t=fill`,
    `drawbox=x=20:y=11:w=128:h=34:color=0xb91c1c@1.0:t=fill`,
    `drawtext=${fontArg}:text='RFN LIVE':fontcolor=white:fontsize=20:x=36:y=19`,
    `drawtext=${fontArg}:text='${watermarkEsc}':fontcolor=0xfbbf24:fontsize=16:x=w-tw-24:y=20`,
    `drawbox=x=0:y=566:w=1280:h=68:color=0x09090f@0.90:t=fill`,
    `drawbox=x=0:y=566:w=12:h=68:color=0xdc2626@1.0:t=fill`,
    `drawtext=${fontArg}:text='${headlineEsc}':fontcolor=white:fontsize=28:x=28:y=586`,
    `drawbox=x=20:y=78:w=620:h=44:color=0xd97706@0.96:t=fill:enable='gte(t\\,${adStart})'`,
    `drawtext=${fontArg}:text='${promoEsc}':fontcolor=black:fontsize=18:x=36:y=92:enable='gte(t\\,${adStart})'`,
    `subtitles=captions.srt:force_style='FontName=Arial,FontSize=13,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BackColour=&H99000000,BorderStyle=3,Outline=1,MarginV=70,Alignment=2'`,
  ].join(',');

  const res16x9 = await runCmd(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loop',
      '1',
      '-i',
      artPath,
      '-i',
      audioWavPath,
      '-vf',
      filter16x9,
      '-t',
      durationSec.toFixed(2),
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '27',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-ar',
      '48000',
      '-shortest',
      broadcastMp4,
    ],
    outDir
  );
  if (res16x9.code !== 0) {
    throw new Error(`FFmpeg 16:9 render failed: ${res16x9.stderr}`);
  }

  // 9:16 Social Shorts render (1080x1920)
  const headlineShort = escapeDrawtext(script.headline.slice(0, 42));
  const filter9x16 = [
    `scale=1920:-1:force_original_aspect_ratio=increase`,
    `zoompan=z='min(zoom+0.0005,1.18)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=1080x1920:fps=${fps}`,
    `eq=contrast=1.08:brightness=-0.06:saturation=0.94`,
    `drawbox=x=0:y=0:w=1080:h=168:color=0x0b0b12@0.88:t=fill`,
    `drawbox=x=0:y=168:w=1080:h=8:color=0xdc2626@1.0:t=fill`,
    `drawtext=${fontArg}:text='RFN SHORTS LIVE':fontcolor=white:fontsize=38:x=(w-tw)/2:y=46`,
    `drawtext=${fontArg}:text='${watermarkEsc}':fontcolor=0xfbbf24:fontsize=24:x=(w-tw)/2:y=108`,
    `drawbox=x=0:y=1420:w=1080:h=130:color=0x09090f@0.90:t=fill`,
    `drawtext=${fontArg}:text='${headlineShort}':fontcolor=white:fontsize=36:x=(w-tw)/2:y=1466`,
    `drawbox=x=60:y=206:w=960:h=72:color=0xd97706@0.96:t=fill:enable='gte(t\\,${adStart})'`,
    `drawtext=${fontArg}:text='${promoEsc}':fontcolor=black:fontsize=26:x=(w-tw)/2:y=228:enable='gte(t\\,${adStart})'`,
    `subtitles=captions.srt:force_style='FontName=Arial,FontSize=10,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BackColour=&HAA000000,BorderStyle=3,Outline=1,MarginV=84,Alignment=2'`,
  ].join(',');

  const res9x16 = await runCmd(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loop',
      '1',
      '-i',
      artPath,
      '-i',
      audioWavPath,
      '-vf',
      filter9x16,
      '-t',
      durationSec.toFixed(2),
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '27',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-ar',
      '48000',
      '-shortest',
      socialMp4,
    ],
    outDir
  );
  if (res9x16.code !== 0) {
    throw new Error(`FFmpeg 9:16 render failed: ${res9x16.stderr}`);
  }

  // Extract cover + 3 QC frames
  const frameTimes = [
    { name: 'cover.jpg', sec: Math.min(3, durationSec * 0.2) },
    { name: 'qc-02s.jpg', sec: Math.min(2, durationSec * 0.15) },
    { name: 'qc-10s.jpg', sec: Math.min(10, durationSec * 0.5) },
    { name: 'qc-17s.jpg', sec: Math.max(1, durationSec - 2.2) },
  ];
  const qcFrames: string[] = [];
  for (const ft of frameTimes) {
    const outFrame = path.join(outDir, ft.name);
    await runCmd('ffmpeg', [
      '-y',
      '-hide_banner',
      '-ss',
      ft.sec.toFixed(2),
      '-i',
      broadcastMp4,
      '-frames:v',
      '1',
      '-q:v',
      '3',
      outFrame,
    ]);
    if (ft.name.startsWith('qc-')) qcFrames.push(outFrame);
  }

  // Extract 1 vertical QC frame too
  const verticalQc = path.join(outDir, 'qc-vertical-10s.jpg');
  await runCmd('ffmpeg', [
    '-y',
    '-hide_banner',
    '-ss',
    Math.min(10, durationSec * 0.5).toFixed(2),
    '-i',
    socialMp4,
    '-frames:v',
    '1',
    '-q:v',
    '3',
    verticalQc,
  ]);
  qcFrames.push(verticalQc);

  const [qc16, qc9] = await Promise.all([
    runQc(broadcastMp4, '1280x720'),
    runQc(socialMp4, '1080x1920'),
  ]);

  const qcReceipt = {
    clipId: script.clipId,
    renderer: 'ffmpeg 7.1 Ken Burns baseline (NOT generative video)',
    checkedAt: new Date().toISOString(),
    broadcast16x9: qc16,
    social9x16: qc9,
  };
  await fs.writeFile(path.join(outDir, 'qc-receipt.json'), JSON.stringify(qcReceipt, null, 2), 'utf8');

  return { broadcastMp4, socialMp4, coverJpg, qcFrames, qcReceipt };
}
