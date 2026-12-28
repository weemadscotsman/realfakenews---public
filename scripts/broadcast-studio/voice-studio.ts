/**
 * RFN Broadcast Voice Studio
 *
 * Synthesizes multi-speaker character narration using verified Microsoft Edge Neural voices
 * (edge-tts 7.2.7), measures exact MP3 durations with ffmpeg (no ffprobe dependency),
 * offsets real cue timings into unified captions.vtt / captions.srt / transcript.txt,
 * mixes a subtle synthetic newsroom intro sting + low bed, and normalizes to -16 LUFS.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { BroadcastScript } from './script-producer';
import { resolveVoice } from './voice-bible';

interface Cue {
  startSec: number;
  endSec: number;
  speaker: string;
  text: string;
}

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

function parseTimestamp(ts: string): number {
  const m = ts.trim().match(/^(\d+):(\d+):(\d+)[.,](\d+)$/);
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4].padEnd(3, '0').slice(0, 3)) / 1000;
}

function formatVttTime(sec: number): string {
  const s = Math.max(0, sec);
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = Math.floor(s % 60);
  const ms = Math.round((s - Math.floor(s)) * 1000) % 1000;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

function formatSrtTime(sec: number): string {
  return formatVttTime(sec).replace('.', ',');
}

function parseSubtitles(content: string): Array<{ startSec: number; endSec: number; text: string }> {
  const blocks = content.replace(/\r\n/g, '\n').split(/\n{2,}/);
  const cues: Array<{ startSec: number; endSec: number; text: string }> = [];
  for (const block of blocks) {
    const lines = block.trim().split('\n').filter(Boolean);
    const timeIdx = lines.findIndex((ln) => ln.includes('-->'));
    if (timeIdx === -1) continue;
    const [rawStart, rawEnd] = lines[timeIdx].split('-->').map((p) => p.trim().split(/\s+/)[0]);
    const text = lines.slice(timeIdx + 1).join(' ').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const startSec = parseTimestamp(rawStart);
    const endSec = Math.max(startSec + 0.35, parseTimestamp(rawEnd));
    cues.push({ startSec, endSec, text });
  }
  return cues;
}

export async function measureMediaDuration(filePath: string): Promise<number> {
  const { stderr } = await runCmd('ffmpeg', ['-hide_banner', '-i', filePath]);
  const m = stderr.match(/Duration:\s*(\d+):(\d+):(\d+)\.(\d+)/);
  if (!m) {
    throw new Error(`Could not measure duration for ${filePath}`);
  }
  const frac = Number(`0.${m[4]}`);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + frac;
}

function chunkCaptionText(text: string, maxWords = 8): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return [words.join(' ')];
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += maxWords) {
    chunks.push(words.slice(i, i + maxWords).join(' '));
  }
  return chunks;
}

export interface VoiceSynthesisResult {
  masterWavPath: string;
  radioMp3Path: string;
  vttPath: string;
  srtPath: string;
  transcriptPath: string;
  totalDurationSec: number;
  voiceEngineUsed: 'edge-tts-neural' | 'windows-sapi-fallback';
  lineTimings: Array<{ speaker: string; voiceId: string; startSec: number; endSec: number; durationSec: number }>;
}

const FEMALE_SPEAKERS = /zara|sheila|nonna|brenda|dory/i;

async function synthesizeWithWindowsSapi(
  text: string,
  speaker: string,
  outMp3Path: string,
  workDir: string,
  index: number
): Promise<string> {
  const voiceName = FEMALE_SPEAKERS.test(speaker) ? 'Microsoft Zira Desktop' : 'Microsoft David Desktop';
  const tempWav = path.join(workDir, `sapi-${index}.wav`);
  const safeText = text.replace(/'/g, "''");
  const safeWav = tempWav.replace(/'/g, "''");
  const psScript = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SelectVoice('${voiceName}'); $s.Rate = 0; $s.SetOutputToWaveFile('${safeWav}'); $s.Speak('${safeText}'); $s.Dispose()`;
  const psRes = await runCmd('powershell', ['-NoProfile', '-Command', psScript]);
  if (psRes.code !== 0) {
    throw new Error(`Windows SAPI failed for ${speaker}: ${psRes.stderr || psRes.stdout}`);
  }
  const convRes = await runCmd('ffmpeg', [
    '-y',
    '-hide_banner',
    '-i',
    tempWav,
    '-ar',
    '24000',
    '-ac',
    '1',
    '-b:a',
    '96k',
    outMp3Path,
  ]);
  if (convRes.code !== 0) {
    throw new Error(`FFmpeg SAPI wav->mp3 conversion failed: ${convRes.stderr}`);
  }
  return voiceName;
}

export async function synthesizeVoiceTrack(
  script: BroadcastScript,
  workDir: string
): Promise<VoiceSynthesisResult> {
  await fs.mkdir(workDir, { recursive: true });
  const leadInSec = 0.4;
  const pauseBetweenSec = 0.22;
  const tailOutSec = 0.65;

  const lineFiles: string[] = [];
  const lineTimings: VoiceSynthesisResult['lineTimings'] = [];
  const allCues: Cue[] = [];
  const transcriptLines: string[] = [
    `RFN BROADCAST TRANSCRIPT — ${script.clipId}`,
    `LABEL: ${script.fictionLabel}`,
    `HEADLINE: ${script.headline}`,
    '',
  ];

  let cursor = leadInSec;
  let usedSapiFallback = false;

  for (let i = 0; i < script.voiceLines.length; i++) {
    const line = script.voiceLines[i];
    const profile = resolveVoice(line.speaker);
    const mp3File = path.join(workDir, `line-${i}.mp3`);
    const subFile = path.join(workDir, `line-${i}.vtt`);
    let actualVoiceId = profile.voiceId;

    const ttsRes = await runCmd('edge-tts', [
      '--voice',
      profile.voiceId,
      `--rate=${profile.rate}`,
      `--pitch=${profile.pitch}`,
      '--text',
      line.text,
      '--write-media',
      mp3File,
      '--write-subtitles',
      subFile,
    ]);

    if (ttsRes.code !== 0) {
      console.warn(
        `[VoiceStudio] edge-tts failed for line ${i} (${profile.voiceId}); falling back to Windows SAPI.`
      );
      usedSapiFallback = true;
      actualVoiceId = await synthesizeWithWindowsSapi(line.text, line.speaker, mp3File, workDir, i);
    }

    const durationSec = await measureMediaDuration(mp3File);
    const lineStart = cursor;
    const lineEnd = cursor + durationSec;

    lineFiles.push(mp3File);
    lineTimings.push({
      speaker: line.speaker,
      voiceId: actualVoiceId,
      startSec: Number(lineStart.toFixed(2)),
      endSec: Number(lineEnd.toFixed(2)),
      durationSec: Number(durationSec.toFixed(2)),
    });
    transcriptLines.push(`[${lineStart.toFixed(1)}s - ${lineEnd.toFixed(1)}s] ${line.speaker} (${actualVoiceId}): ${line.text}`);

    // Build real audio-timed subtitle cues from measured edge-tts VTT (or chunk proportionally if VTT empty)
    let parsedCues: Array<{ startSec: number; endSec: number; text: string }> = [];
    try {
      const rawVtt = await fs.readFile(subFile, 'utf8');
      parsedCues = parseSubtitles(rawVtt);
    } catch {
      parsedCues = [];
    }

    if (parsedCues.length > 0) {
      for (const c of parsedCues) {
        const chunks = chunkCaptionText(c.text, 8);
        const span = Math.max(0.4, c.endSec - c.startSec);
        chunks.forEach((chunk, ci) => {
          allCues.push({
            startSec: lineStart + c.startSec + (span * ci) / chunks.length,
            endSec: Math.min(lineEnd + 0.08, lineStart + c.startSec + (span * (ci + 1)) / chunks.length),
            speaker: line.speaker,
            text: chunk,
          });
        });
      }
    } else {
      const chunks = chunkCaptionText(line.text, 8);
      chunks.forEach((chunk, ci) => {
        allCues.push({
          startSec: lineStart + (durationSec * ci) / chunks.length,
          endSec: lineStart + (durationSec * (ci + 1)) / chunks.length,
          speaker: line.speaker,
          text: chunk,
        });
      });
    }

    cursor = lineEnd + (i < script.voiceLines.length - 1 ? pauseBetweenSec : 0);
  }

  const totalDurationSec = Number((cursor + tailOutSec).toFixed(2));
  const masterWavPath = path.join(workDir, 'master-audio.wav');
  const radioMp3Path = path.join(workDir, 'radio-bulletin.mp3');

  // Build single FFmpeg filtergraph: concatenate voice lines with exact delays + intro news sting + subtle bed + loudnorm
  const inputArgs: string[] = [];
  for (const lf of lineFiles) {
    inputArgs.push('-i', lf);
  }

  const filterParts: string[] = [];
  const mixLabels: string[] = [];
  for (let i = 0; i < lineFiles.length; i++) {
    const delayMs = Math.round(lineTimings[i].startSec * 1000);
    filterParts.push(
      `[${i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs},volume=1.15[v${i}]`
    );
    mixLabels.push(`[v${i}]`);
  }

  // Synthesize crisp 3-note newsroom intro sting (440Hz, 554Hz, 659Hz) & subtle low pulse bed
  filterParts.push(
    `aevalsrc='0.14*(sin(2*PI*440*t)*between(t,0,0.14)*exp(-10*t)+sin(2*PI*554.37*t)*between(t,0.12,0.28)*exp(-9*(t-0.12))+sin(2*PI*659.25*t)*between(t,0.24,0.60)*exp(-5*(t-0.24)))':s=48000:d=${totalDurationSec},aformat=channel_layouts=stereo[sting]`
  );
  filterParts.push(
    `aevalsrc='0.018*sin(2*PI*110*t)*(0.6+0.4*sin(2*PI*2.5*t))':s=48000:d=${totalDurationSec},lowpass=f=240,aformat=channel_layouts=stereo[bed]`
  );

  const totalInputs = lineFiles.length + 2;
  filterParts.push(
    `${mixLabels.join('')}[sting][bed]amix=inputs=${totalInputs}:duration=longest:dropout_transition=0:normalize=0,atrim=0:${totalDurationSec},loudnorm=I=-16:TP=-1.5:LRA=11[aout]`
  );

  const wavRes = await runCmd('ffmpeg', [
    '-y',
    '-hide_banner',
    ...inputArgs,
    '-filter_complex',
    filterParts.join(';'),
    '-map',
    '[aout]',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'pcm_s16le',
    masterWavPath,
  ]);
  if (wavRes.code !== 0) {
    throw new Error(`FFmpeg audio mix failed: ${wavRes.stderr}`);
  }

  const mp3Res = await runCmd('ffmpeg', [
    '-y',
    '-hide_banner',
    '-i',
    masterWavPath,
    '-ar',
    '44100',
    '-ac',
    '2',
    '-b:a',
    '128k',
    '-c:a',
    'libmp3lame',
    radioMp3Path,
  ]);
  if (mp3Res.code !== 0) {
    throw new Error(`FFmpeg MP3 encode failed: ${mp3Res.stderr}`);
  }

  // Write VTT, SRT & plain transcript
  const vttPath = path.join(workDir, 'captions.vtt');
  const srtPath = path.join(workDir, 'captions.srt');
  const transcriptPath = path.join(workDir, 'transcript.txt');

  const vttLines = ['WEBVTT', ''];
  const srtLines: string[] = [];
  allCues.forEach((cue, idx) => {
    const startVtt = formatVttTime(cue.startSec);
    const endVtt = formatVttTime(Math.max(cue.startSec + 0.4, cue.endSec));
    vttLines.push(`${startVtt} --> ${endVtt}`);
    vttLines.push(`${cue.speaker}: ${cue.text}`);
    vttLines.push('');

    srtLines.push(String(idx + 1));
    srtLines.push(`${formatSrtTime(cue.startSec)} --> ${formatSrtTime(Math.max(cue.startSec + 0.4, cue.endSec))}`);
    srtLines.push(`${cue.text}`);
    srtLines.push('');
  });

  await fs.writeFile(vttPath, vttLines.join('\n'), 'utf8');
  await fs.writeFile(srtPath, srtLines.join('\n'), 'utf8');
  await fs.writeFile(transcriptPath, transcriptLines.join('\n'), 'utf8');

  return {
    masterWavPath,
    radioMp3Path,
    vttPath,
    srtPath,
    transcriptPath,
    totalDurationSec,
    voiceEngineUsed: usedSapiFallback ? 'windows-sapi-fallback' : 'edge-tts-neural',
    lineTimings,
  };
}
