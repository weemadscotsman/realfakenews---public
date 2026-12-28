import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  Video,
  Tv,
  Radio,
  Film,
  ExternalLink,
  Loader2,
  Maximize2,
  FileText,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNewsroom } from '@/context/NewsroomContext';
import type { BroadcastBeat, LiveNewsClip, PublishedEdition } from '@/types/newsroom';

const CANVAS_W = 1280;
const CANVAS_H = 720;
const CLIP_SECONDS = 20;

interface LiveNewsBroadcastProps {
  standalone?: boolean;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 4): string[] {
  const words = (text || '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  const usedWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
  const remainder = words.slice(usedWords).join(' ');
  if (remainder) {
    let finalLine = remainder;
    while (ctx.measureText(finalLine).width > maxWidth && finalLine.length > 4) {
      finalLine = `${finalLine.slice(0, -4).trim()}...`;
    }
    lines.push(finalLine);
  }
  return lines.slice(0, maxLines);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function buildClipsFromEdition(edition: PublishedEdition | null): LiveNewsClip[] {
  if (!edition) return [];
  const promoPool = edition.sponsoredInterruptions || [];
  const fallbackPromo = {
    promoId: 'purp-tv-web',
    name: 'PURP TV',
    badge: 'TV',
    pitch: 'Sponsored interruption: Your entertainment universe on the big screen.',
    ctaText: 'Open PURP TV',
    clickUrl: '/.netlify/functions/promo-click?id=purp-tv-web&edition=live-tv&slot=tv-break',
    disclosure: 'AD · PURP ECOSYSTEM PROMOTION (clearly separate from news satire)',
  };

  const clips: LiveNewsClip[] = (edition.stories || []).map((story, idx) => {
    const p = promoPool[idx % Math.max(1, promoPool.length)];
    const promo = p
      ? {
          promoId: p.promoId,
          name: p.name,
          badge: p.badge,
          pitch: p.pitch,
          ctaText: p.ctaText,
          clickUrl: p.clickUrl,
          disclosure: p.disclosure,
        }
      : fallbackPromo;
    const rx = story.teaCircleComments?.[0] || {
      character: 'Unit 404',
      avatar: '🖨️',
      quote: 'HTTP_418: Confirming this broadcast is mildly toasted.',
    };
    const headline = story.headline.slice(0, 96);
    const detail = (story.excerpt || story.subheadline || headline).slice(0, 150);

    const beats: BroadcastBeat[] = [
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
        banner: (story.category || 'LIVE DESK').toUpperCase(),
        caption: detail,
        spoken: detail,
        visualMood: 'studio',
      },
      {
        startSec: 10,
        endSec: 15,
        phase: 'CHAOS',
        banner: 'STUDIO INTERRUPT',
        caption: `${rx.character}: "${rx.quote}"`,
        spoken: `${rx.character} interrupts: ${rx.quote}`,
        visualMood: 'interrupt',
      },
      {
        startSec: 15,
        endSec: 20,
        phase: 'WRAP',
        banner: 'SPONSORED BREAK',
        caption: promo.pitch,
        spoken: `Sponsored interruption from ${promo.name}.`,
        visualMood: 'promo',
      },
    ];

    return {
      id: `ed-${story.id}`,
      generatedAt: story.timestamp || edition.publishedAt,
      durationSec: 20,
      source: 'edition-fallback',
      category: story.category || 'Breaking',
      headline,
      anchor: story.reporter || 'Clive Pressington III',
      anchorAvatar: story.reporterAvatar || '🎩',
      anchorRole: story.reporterRole || 'Newsroom Correspondent',
      voiceProfile: { lang: 'en-GB', pitch: 0.94 + (idx % 3) * 0.08, rate: 0.98 + (idx % 2) * 0.06 },
      beats,
      castInterrupt: {
        character: rx.character,
        avatar: rx.avatar,
        line: rx.quote,
      },
      tickerLine: `RFNN STUDIO • ${headline.toUpperCase()} • SATIRICAL FICTION • ${edition.headlineTheme.toUpperCase()}`,
      promo,
      modelUsed: story.modelUsed || 'edition-replay',
      safetyChecked: true,
    };
  });

  if (Array.isArray(edition.gitGoss)) {
    for (const g of edition.gitGoss.slice(0, 2)) {
      const rx = g.satire.castReactions[0] || {
        character: 'Unit 404',
        avatar: '🖨️',
        line: 'git blame confirms nothing.',
      };
      clips.push({
        id: `gg-${g.id}`,
        generatedAt: edition.publishedAt,
        durationSec: 20,
        source: 'edition-fallback',
        category: 'GIT-GOSS',
        headline: g.satire.headline,
        anchor: g.satire.anchor,
        anchorAvatar: g.satire.anchorAvatar,
        anchorRole: 'GIT-GOSS™ Tech Desk',
        voiceProfile: { lang: 'en-GB', pitch: 1.02, rate: 1.05 },
        beats: [
          {
            startSec: 0,
            endSec: 5,
            phase: 'BREAKING',
            banner: 'GIT-GOSS™ ALERT',
            caption: g.satire.headline,
            spoken: `Git Goss alert: ${g.satire.headline}.`,
            visualMood: 'alert',
          },
          {
            startSec: 5,
            endSec: 10,
            phase: 'STORY',
            banner: g.verifiedFact.isVerifiedRelease ? 'VERIFIED RELEASE' : 'UNRELEASED COMMIT',
            caption: `${g.verifiedFact.repoFullName}: ${g.verifiedFact.activitySummary}`,
            spoken: g.satire.roast.slice(0, 120),
            visualMood: 'studio',
          },
          {
            startSec: 10,
            endSec: 15,
            phase: 'CHAOS',
            banner: 'CAST REACTION',
            caption: `${rx.character}: "${rx.line}"`,
            spoken: `${rx.character} says: ${rx.line}`,
            visualMood: 'interrupt',
          },
          {
            startSec: 15,
            endSec: 20,
            phase: 'WRAP',
            banner: 'SPONSORED BREAK',
            caption: fallbackPromo.pitch,
            spoken: 'Sponsored interruption from PURP TV. Back with more commits in five seconds.',
            visualMood: 'promo',
          },
        ],
        castInterrupt: { character: rx.character, avatar: rx.avatar, line: rx.line },
        tickerLine: `GIT-GOSS™ • ${g.verifiedFact.repoFullName.toUpperCase()} • ${g.satire.headline.toUpperCase()} • REAL FACTS / FAKE BANTER`,
        promo: fallbackPromo,
        modelUsed: 'git-goss',
        safetyChecked: true,
      });
    }
  }

  return clips;
}

function playNewsSting() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.08 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.08);
      osc.stop(ctx.currentTime + i * 0.08 + 0.28);
    });
    setTimeout(() => ctx.close().catch(() => {}), 700);
  } catch {
    // Ignore autoplay errors
  }
}

export function LiveNewsBroadcast({ standalone = false }: LiveNewsBroadcastProps) {
  const { edition } = useNewsroom();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const elapsedRef = useRef<number>(0);
  const lastBeatIndexRef = useRef<number>(-1);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const fetchingRef = useRef<boolean>(false);

  const [queue, setQueue] = useState<LiveNewsClip[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [voiceOn, setVoiceOn] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [recording, setRecording] = useState(false);
  const [topicInput, setTopicInput] = useState('');
  const [statusNote, setStatusNote] = useState<string>('Scheduled Playout · On-Demand Studio');
  const [displaySec, setDisplaySec] = useState(0);
  const [studioMode, setStudioMode] = useState<'canvas' | 'master-mp4'>('canvas');
  const [selectedMaster, setSelectedMaster] = useState<'kettle' | 'fridge'>('kettle');

  const RENDERED_MASTERS = {
    kettle: {
      id: 'kettle',
      label: 'SmartKettle GPU Bust',
      videoUrl: '/broadcast/kettle-smuggling/clip.mp4',
      audioUrl: '/broadcast/kettle-smuggling/radio.mp3',
      captionsUrl: '/broadcast/kettle-smuggling/captions.vtt',
      transcriptUrl: '/broadcast/kettle-smuggling/transcript.txt',
      coverUrl: '/broadcast/kettle-smuggling/cover.jpg',
    },
    fridge: {
      id: 'fridge',
      label: 'Smart Fridge vs Toast',
      videoUrl: '/broadcast/sample-gate1/clip.mp4',
      audioUrl: '/broadcast/sample-gate1/radio.mp3',
      captionsUrl: '/broadcast/sample-gate1/captions.vtt',
      transcriptUrl: '/broadcast/sample-gate1/transcript.txt',
      coverUrl: '/broadcast/sample-gate1/cover.jpg',
    },
  };
  const activeMaster = RENDERED_MASTERS[selectedMaster];

  const editionClips = useMemo(() => buildClipsFromEdition(edition), [edition]);

  // Seed initial playlist from published edition immediately (zero blank frame)
  useEffect(() => {
    if (queue.length === 0 && editionClips.length > 0) {
      setQueue(editionClips);
      setActiveIndex(0);
    }
  }, [editionClips, queue.length]);

  const activeClip = queue[activeIndex] || editionClips[0] || null;
  const activeClipRef = useRef<LiveNewsClip | null>(activeClip);
  activeClipRef.current = activeClip;

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const recordingRef = useRef(recording);
  recordingRef.current = recording;

  const voiceOnRef = useRef(voiceOn);
  voiceOnRef.current = voiceOn;

  const speakBeat = useCallback((clip: LiveNewsClip, beatIdx: number) => {
    if (!voiceOnRef.current || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    const beat = clip.beats[beatIdx];
    if (!beat) return;
    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(beat.spoken);
      const voices = window.speechSynthesis.getVoices();
      const match =
        voices.find((v) => v.lang.startsWith(clip.voiceProfile.lang)) ||
        voices.find((v) => v.lang.startsWith('en'));
      if (match) utt.voice = match;
      utt.pitch = clip.voiceProfile.pitch;
      utt.rate = clip.voiceProfile.rate;
      window.speechSynthesis.speak(utt);
    } catch {
      // Ignore speech synth errors
    }
  }, []);

  const fetchRandomClip = useCallback(
    async (customTopic?: string, jumpToNew = false) => {
      if (fetchingRef.current) return;
      fetchingRef.current = true;
      setGenerating(true);
      setStatusNote(
        customTopic ? `Generating 20s clip about "${customTopic}"...` : 'Generating fresh 20s AI nonsense clip...'
      );
      try {
        const res = await fetch('/.netlify/functions/generate-clip', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: customTopic || '',
            exclude: activeClipRef.current?.id || '',
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const clip: LiveNewsClip | undefined = data?.clip;
        if (!clip || !Array.isArray(clip.beats)) throw new Error('Malformed clip');

        setQueue((prev) => {
          const next = [...prev, clip];
          if (jumpToNew) {
            setActiveIndex(next.length - 1);
            elapsedRef.current = 0;
            lastBeatIndexRef.current = -1;
            setDisplaySec(0);
            setIsPlaying(true);
            if (voiceOnRef.current) playNewsSting();
          }
          return next.slice(-24);
        });
        setStatusNote(
          clip.source === 'live-nim'
            ? `LIVE AI clip ready (${clip.modelUsed})`
            : clip.source === 'cached-nim'
              ? 'Queued cached live-NIM clip'
              : 'Queued edition replay clip'
        );
      } catch (err: any) {
        setStatusNote(`Auto-filled from edition (${err?.message || 'offline'})`);
      } finally {
        fetchingRef.current = false;
        setGenerating(false);
      }
    },
    []
  );

  const advanceClip = useCallback(() => {
    elapsedRef.current = 0;
    lastBeatIndexRef.current = -1;
    setDisplaySec(0);
    if (voiceOnRef.current) {
      playNewsSting();
    }
    setActiveIndex((prev) => {
      const len = Math.max(1, queue.length);
      const next = (prev + 1) % len;
      // Keep the 24/7 queue topped up with fresh on-the-fly AI clips
      if (next % 2 === 1 && !fetchingRef.current) {
        void fetchRandomClip(undefined, false);
      }
      return next;
    });
  }, [fetchRandomClip, queue.length]);

  const stopRecording = useCallback(() => {
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== 'inactive') {
      mr.stop();
    }
    setRecording(false);
  }, []);

  const startRecording = useCallback(() => {
    const canvas = canvasRef.current;
    const clip = activeClipRef.current;
    if (!canvas || !clip) return;
    if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
      setStatusNote('WebM recording is not supported in this browser.');
      return;
    }

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `rfnn-20s-${clip.id}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        setStatusNote(`Saved rfnn-20s-${clip.id}.webm`);
        setRecording(false);
      };
      mediaRecorderRef.current = recorder;
      elapsedRef.current = 0;
      lastBeatIndexRef.current = -1;
      setDisplaySec(0);
      setIsPlaying(true);
      setRecording(true);
      recorder.start(250);
      setStatusNote('Recording 20-second WebM clip...');
    } catch (err: any) {
      setStatusNote(`Recording error: ${err?.message || 'unsupported'}`);
      setRecording(false);
    }
  }, []);

  // Main 1280×720 procedural broadcast canvas loop (100% CORS-safe)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    lastFrameRef.current = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      const clip = activeClipRef.current;
      if (clip && isPlayingRef.current) {
        elapsedRef.current += dt;
        const beatIdx = Math.min(3, Math.floor(elapsedRef.current / 5));
        if (beatIdx !== lastBeatIndexRef.current) {
          lastBeatIndexRef.current = beatIdx;
          speakBeat(clip, beatIdx);
        }
        if (elapsedRef.current >= CLIP_SECONDS) {
          if (recordingRef.current) {
            elapsedRef.current = CLIP_SECONDS;
            stopRecording();
          } else {
            advanceClip();
          }
        }
        setDisplaySec(Math.min(CLIP_SECONDS, elapsedRef.current));
      }

      const t = elapsedRef.current;
      const beatIdx = Math.min(3, Math.floor(t / 5));
      const beatLocal = t - beatIdx * 5;
      const beatAlpha = Math.min(1, beatLocal / 0.35);

      // BACKGROUND STUDIO GRADIENT
      const bg = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
      if (beatIdx === 0) {
        bg.addColorStop(0, '#20060a');
        bg.addColorStop(0.55, '#120816');
        bg.addColorStop(1, '#090910');
      } else if (beatIdx === 2) {
        bg.addColorStop(0, '#1f0b2e');
        bg.addColorStop(0.55, '#18061a');
        bg.addColorStop(1, '#090b16');
      } else if (beatIdx === 3) {
        bg.addColorStop(0, '#1c1205');
        bg.addColorStop(0.55, '#130b14');
        bg.addColorStop(1, '#090910');
      } else {
        bg.addColorStop(0, '#071429');
        bg.addColorStop(0.55, '#0d1022');
        bg.addColorStop(1, '#07090f');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // DRIFTING PERSPECTIVE NEWSROOM GRID
      ctx.save();
      ctx.strokeStyle =
        beatIdx === 0
          ? 'rgba(239,68,68,0.14)'
          : beatIdx === 3
            ? 'rgba(245,158,11,0.14)'
            : 'rgba(56,189,248,0.12)';
      ctx.lineWidth = 1;
      const offset = (now * 0.03) % 64;
      for (let x = -64 + offset; x < CANVAS_W + 64; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 80);
        ctx.lineTo(x + (x - CANVAS_W / 2) * 0.25, CANVAS_H - 120);
        ctx.stroke();
      }
      for (let y = 100; y < CANVAS_H - 120; y += 52) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_W, y);
        ctx.stroke();
      }
      ctx.restore();

      // SUBTLE BROADCAST RADAR ARCS
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 2;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(240, 340, 140 + i * 75 + Math.sin(now * 0.002 + i) * 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // TOP HUD BAR
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(0, 0, CANVAS_W, 68);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 68, CANVAS_W, 3);

      // Pulsing LIVE 24/7 bug
      const pulse = 0.55 + 0.45 * Math.sin(now * 0.008);
      roundRect(ctx, 28, 16, 152, 36, 6);
      ctx.fillStyle = '#b91c1c';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(50, 34, 6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${pulse})`;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('PREVIEW', 66, 40);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('RFNN TV', 202, 41);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('SATIRICAL FICTION', 298, 40);

      // Clip origin badge + countdown clock
      const originLabel =
        clip?.source === 'live-nim'
          ? 'LIVE AI CLIP'
          : clip?.category === 'GIT-GOSS'
            ? 'GIT-GOSS™'
            : clip?.source === 'cached-nim'
              ? 'LIVE AI POOL'
              : 'EDITION REPLAY';
      roundRect(ctx, CANVAS_W - 318, 18, 156, 32, 6);
      ctx.fillStyle = clip?.source === 'live-nim' ? 'rgba(22,163,74,0.85)' : 'rgba(55,65,81,0.9)';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(originLabel, CANVAS_W - 240, 39);

      const rem = Math.max(0, Math.ceil(CLIP_SECONDS - t));
      roundRect(ctx, CANVAS_W - 146, 16, 118, 36, 6);
      ctx.fillStyle = '#111827';
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(`00:${String(rem).padStart(2, '0')}`, CANVAS_W - 87, 41);
      ctx.textAlign = 'left';

      // 4-SEGMENT BEAT PROGRESS BAR
      const barY = 82;
      const segGap = 8;
      const segW = (CANVAS_W - 56 - segGap * 3) / 4;
      for (let i = 0; i < 4; i++) {
        const sx = 28 + i * (segW + segGap);
        roundRect(ctx, sx, barY, segW, 8, 4);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fill();
        const fillRatio = i < beatIdx ? 1 : i === beatIdx ? Math.min(1, beatLocal / 5) : 0;
        if (fillRatio > 0) {
          roundRect(ctx, sx, barY, segW * fillRatio, 8, 4);
          ctx.fillStyle = i === 3 ? '#f59e0b' : i === 2 ? '#a855f7' : '#ef4444';
          ctx.fill();
        }
      }

      if (clip) {
        const beat = clip.beats[beatIdx] || clip.beats[0];

        // LEFT ANCHOR STUDIO BOX
        roundRect(ctx, 36, 116, 364, 444, 16);
        ctx.fillStyle = 'rgba(15,23,42,0.86)';
        ctx.fill();
        ctx.strokeStyle = beatIdx === 0 ? '#ef4444' : beatIdx === 3 ? '#f59e0b' : '#38bdf8';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Pulsing halo behind anchor avatar
        ctx.beginPath();
        ctx.arc(218, 286, 86 + (isPlayingRef.current ? Math.sin(now * 0.008) * 6 : 0), 0, Math.PI * 2);
        const halo = ctx.createRadialGradient(218, 286, 18, 218, 286, 98);
        halo.addColorStop(0, beatIdx === 2 ? 'rgba(168,85,247,0.45)' : 'rgba(239,68,68,0.38)');
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.fill();

        // Anchor emoji
        ctx.font = '120px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(clip.anchorAvatar || '🎩', 218, 286);
        ctx.textBaseline = 'alphabetic';

        // 14-bar animated audio waveform
        const bars = 14;
        const waveStartX = 96;
        for (let i = 0; i < bars; i++) {
          const amp = isPlayingRef.current
            ? 10 + Math.abs(Math.sin(now * 0.012 + i * 0.7)) * 34
            : 6;
          roundRect(ctx, waveStartX + i * 18, 434 - amp, 11, amp, 3);
          ctx.fillStyle = beatIdx === 3 ? '#fbbf24' : '#38bdf8';
          ctx.fill();
        }

        // Anchor nameplate
        roundRect(ctx, 56, 456, 324, 82, 10);
        ctx.fillStyle = 'rgba(0,0,0,0.76)';
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText(clip.anchor.slice(0, 26), 218, 491);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '15px monospace';
        ctx.fillText(clip.anchorRole.slice(0, 30), 218, 520);
        ctx.textAlign = 'left';

        // RIGHT DYNAMIC STAGE
        ctx.save();
        ctx.globalAlpha = beatAlpha;
        const slideY = (1 - beatAlpha) * 20;
        ctx.translate(0, slideY);

        roundRect(ctx, 432, 116, 812, 444, 16);
        ctx.fillStyle =
          beatIdx === 3
            ? 'rgba(42,26,6,0.9)'
            : beatIdx === 2
              ? 'rgba(38,14,56,0.9)'
              : 'rgba(15,23,42,0.88)';
        ctx.fill();
        ctx.strokeStyle =
          beatIdx === 0
            ? 'rgba(239,68,68,0.85)'
            : beatIdx === 2
              ? 'rgba(192,132,252,0.85)'
              : beatIdx === 3
                ? 'rgba(251,191,36,0.9)'
                : 'rgba(56,189,248,0.65)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Phase pill
        roundRect(ctx, 464, 148, 286, 38, 8);
        ctx.fillStyle =
          beatIdx === 0
            ? '#dc2626'
            : beatIdx === 2
              ? '#7e22ce'
              : beatIdx === 3
                ? '#d97706'
                : '#0284c7';
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px monospace';
        ctx.fillText(beat.banner.slice(0, 24), 482, 174);

        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 15px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`BEAT ${beatIdx + 1}/4 · ${clip.category.toUpperCase()}`, 1212, 174);
        ctx.textAlign = 'left';

        if (beatIdx === 0) {
          // BREAKING HEADLINE
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 46px sans-serif';
          const lines = wrapLines(ctx, clip.headline, 744, 4);
          lines.forEach((ln, idx) => ctx.fillText(ln, 464, 256 + idx * 58));

          ctx.fillStyle = '#fca5a5';
          ctx.font = 'bold 20px monospace';
          ctx.fillText('Developing nonsense — stay tuned for live fallout', 464, 514);
        } else if (beatIdx === 1) {
          // STORY + TELEMETRY BARS
          ctx.fillStyle = '#f8fafc';
          ctx.font = 'bold 31px sans-serif';
          const lines = wrapLines(ctx, beat.caption, 744, 4);
          lines.forEach((ln, idx) => ctx.fillText(ln, 464, 248 + idx * 42));

          // Telemetry meters
          ctx.fillStyle = '#94a3b8';
          ctx.font = 'bold 14px monospace';
          ctx.fillText('ABSURDITY INDEX', 464, 444);
          roundRect(ctx, 464, 454, 340, 18, 9);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fill();
          roundRect(ctx, 464, 454, 340 * (0.78 + 0.14 * Math.sin(now * 0.004)), 18, 9);
          ctx.fillStyle = '#ef4444';
          ctx.fill();

          ctx.fillStyle = '#94a3b8';
          ctx.fillText('REALITY STABILITY', 852, 444);
          roundRect(ctx, 852, 454, 340, 18, 9);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fill();
          roundRect(ctx, 852, 454, 340 * (0.34 + 0.08 * Math.cos(now * 0.003)), 18, 9);
          ctx.fillStyle = '#f59e0b';
          ctx.fill();
        } else if (beatIdx === 2) {
          // LIVE STUDIO INTERRUPT
          ctx.font = '86px sans-serif';
          ctx.fillText(clip.castInterrupt.avatar || '🤖', 464, 294);
          ctx.fillStyle = '#e9d5ff';
          ctx.font = '900 32px sans-serif';
          ctx.fillText(`${clip.castInterrupt.character} INTERRUPTS!`, 572, 266);
          ctx.fillStyle = '#c084fc';
          ctx.font = 'bold 16px monospace';
          ctx.fillText('UNSCHEDULED TEA CIRCLE INTERVENTION', 572, 298);

          roundRect(ctx, 464, 332, 744, 174, 12);
          ctx.fillStyle = 'rgba(0,0,0,0.48)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(192,132,252,0.5)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = 'italic bold 28px sans-serif';
          const qLines = wrapLines(ctx, `“${clip.castInterrupt.line}”`, 690, 4);
          qLines.forEach((ln, idx) => ctx.fillText(ln, 492, 386 + idx * 38));
        } else {
          // SPONSORED BREAK
          ctx.fillStyle = '#fcd34d';
          ctx.font = 'bold 16px monospace';
          ctx.fillText('AD · SPONSORED INTERRUPTION (CLEARLY SEPARATE FROM SATIRE)', 464, 224);
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 42px sans-serif';
          ctx.fillText(clip.promo.name.slice(0, 28), 464, 282);

          ctx.fillStyle = '#fef3c7';
          ctx.font = '26px sans-serif';
          const pLines = wrapLines(ctx, clip.promo.pitch, 744, 4);
          pLines.forEach((ln, idx) => ctx.fillText(ln, 464, 342 + idx * 38));

          roundRect(ctx, 464, 480, 310, 46, 10);
          ctx.fillStyle = '#f59e0b';
          ctx.fill();
          ctx.fillStyle = '#111827';
          ctx.font = 'bold 20px sans-serif';
          ctx.fillText(`${clip.promo.ctaText.slice(0, 24)} ↓`, 488, 510);
        }
        ctx.restore();

        // LOWER-THIRD CHYRON
        ctx.fillStyle = 'rgba(12,12,18,0.95)';
        ctx.fillRect(0, 588, CANVAS_W, 74);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(0, 588, 198, 74);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 22px monospace';
        ctx.fillText(beat.phase, 28, 633);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 28px sans-serif';
        const chyronText =
          clip.headline.length > 62 ? `${clip.headline.slice(0, 59)}...` : clip.headline;
        ctx.fillText(chyronText, 222, 635);

        // BOTTOM SCROLLING TICKER
        ctx.fillStyle = '#facc15';
        ctx.fillRect(0, 662, CANVAS_W, 58);
        ctx.fillStyle = '#09090b';
        ctx.font = '900 22px monospace';
        const tickerFull = `${clip.tickerLine}   ✦   ${clip.tickerLine}   ✦   `;
        const tw = ctx.measureText(tickerFull).width / 2;
        const scrollX = -((now * 0.14) % Math.max(1, tw));
        ctx.fillText(tickerFull, scrollX, 699);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 36px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Warming up Real Fake News Broadcast Studio...', CANVAS_W / 2, CANVAS_H / 2);
        ctx.textAlign = 'left';
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [advanceClip, speakBeat, stopRecording]);

  const handleGenerateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    const t = topicInput.trim();
    void fetchRandomClip(t || undefined, true);
    setTopicInput('');
  };

  return (
    <section
      className={
        standalone
          ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6'
          : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'
      }
    >
      <div className="bg-gray-950 rounded-2xl border-2 border-red-700/70 overflow-hidden shadow-2xl">
        {/* Studio Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-red-950/90 via-gray-950 to-purple-950/80 border-b border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-600 text-white text-xs font-mono font-black uppercase">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              RFN LIVE · 20s Clips
            </span>
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <Tv className="w-5 h-5 text-red-400" />
              RFNN Broadcast Studio
            </h2>
            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-600/40 text-[10px] font-mono font-bold uppercase">
              SATIRICAL FICTION — AI GENERATED
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-gray-300">
            <Link
              to="/radio"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-900/50 hover:bg-amber-800/60 text-amber-200 border border-amber-700/50 font-bold transition-colors"
            >
              <Radio className="w-3.5 h-3.5" /> RFN Radio
            </Link>
            <a
              href="/api/broadcast/playlist"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-purple-900/50 hover:bg-purple-800/60 text-purple-200 border border-purple-700/50 font-bold transition-colors"
            >
              PURP TV Feed
            </a>
            {!standalone && (
              <Link
                to="/live"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-bold transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" /> Full Studio
              </Link>
            )}
          </div>
        </div>

        {/* Mode Switcher Bar */}
        <div className="px-5 py-2 bg-gray-900/90 border-b border-gray-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setStudioMode('canvas')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-bold transition-colors ${
                studioMode === 'canvas'
                  ? 'bg-red-600 text-white'
                  : 'bg-black/50 text-gray-300 hover:bg-gray-800'
              }`}
            >
              <Tv className="w-3.5 h-3.5" /> Rolling Canvas Preview
            </button>
            <button
              onClick={() => {
                setStudioMode('master-mp4');
                setIsPlaying(false);
                void fetch('/api/broadcast/metrics', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ event: 'playStart' }),
                }).catch(() => {});
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-bold transition-colors ${
                studioMode === 'master-mp4'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-black/50 text-gray-300 hover:bg-gray-800'
              }`}
            >
              <Film className="w-3.5 h-3.5" /> Rendered Masters (MP4 + Neural Voice)
            </button>
          </div>
          <span className="text-gray-400">{statusNote}</span>
        </div>

        {/* 16:9 Live Broadcast Stage */}
        <div className="relative bg-black aspect-video w-full overflow-hidden">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className={`w-full h-full ${studioMode === 'canvas' ? 'block' : 'hidden'}`}
          />
          {studioMode === 'master-mp4' && (
            <video
              key={activeMaster.id}
              controls
              playsInline
              poster={activeMaster.coverUrl}
              className="w-full h-full bg-black object-contain"
              onEnded={() => {
                void fetch('/api/broadcast/metrics', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ event: 'completion' }),
                }).catch(() => {});
              }}
            >
              <source src={activeMaster.videoUrl} type="video/mp4" />
              <track
                kind="captions"
                src={activeMaster.captionsUrl}
                srcLang="en"
                label="English"
                default
              />
            </video>
          )}
          {studioMode === 'canvas' && recording && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-red-600/95 text-white text-xs font-mono font-bold flex items-center gap-2 shadow-lg">
              <span className="w-2 h-2 rounded-full bg-white animate-ping" />
              RECORDING WEBM ({Math.floor(displaySec)}s / 20s)
            </div>
          )}
        </div>

        {studioMode === 'master-mp4' && (
          <div className="px-5 py-2.5 bg-emerald-950/30 border-t border-emerald-800/50 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-emerald-200">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setSelectedMaster('kettle')}
                className={`px-2.5 py-1 rounded font-bold transition-colors ${
                  selectedMaster === 'kettle'
                    ? 'bg-amber-500 text-black'
                    : 'bg-black/40 text-emerald-200 border border-emerald-700/60 hover:bg-emerald-900/50'
                }`}
              >
                1. SmartKettle GPU Bust
              </button>
              <button
                onClick={() => setSelectedMaster('fridge')}
                className={`px-2.5 py-1 rounded font-bold transition-colors ${
                  selectedMaster === 'fridge'
                    ? 'bg-amber-500 text-black'
                    : 'bg-black/40 text-emerald-200 border border-emerald-700/60 hover:bg-emerald-900/50'
                }`}
              >
                2. Smart Fridge vs Toast
              </button>
            </div>
            <div className="flex items-center gap-3">
              <a
                href={activeMaster.audioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-white inline-flex items-center gap-1"
              >
                <Radio className="w-3.5 h-3.5" /> MP3 Audio
              </a>
              <a
                href={activeMaster.transcriptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-white inline-flex items-center gap-1"
              >
                <FileText className="w-3.5 h-3.5" /> Transcript
              </a>
            </div>
          </div>
        )}

        {/* Controls Bar */}
        <div className="p-4 bg-gray-900 border-t border-gray-800 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition-colors"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>

            <button
              onClick={advanceClip}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-white text-sm font-bold transition-colors border border-gray-700"
            >
              <SkipForward className="w-4 h-4" />
              Next Clip
            </button>

            <button
              onClick={() => {
                setVoiceOn((prev) => {
                  const next = !prev;
                  if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                  } else if (next && activeClipRef.current) {
                    speakBeat(activeClipRef.current, Math.min(3, Math.floor(elapsedRef.current / 5)));
                  }
                  return next;
                });
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold transition-colors border ${
                voiceOn
                  ? 'bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-500'
                  : 'bg-gray-800 hover:bg-gray-700 text-gray-200 border-gray-700'
              }`}
            >
              {voiceOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              {voiceOn ? 'Anchor Voice On' : 'Anchor Voice Off'}
            </button>

            <button
              onClick={recording ? stopRecording : startRecording}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold transition-colors border ${
                recording
                  ? 'bg-red-700 text-white border-red-400 animate-pulse'
                  : 'bg-gray-800 hover:bg-gray-700 text-amber-300 border-amber-700/60'
              }`}
            >
              <Video className="w-4 h-4" />
              {recording ? 'Stop Recording' : 'Record & Download 20s .webm'}
            </button>

            <span className="ml-auto text-xs font-mono text-gray-400">
              Queue: {queue.length} clips • {Math.floor(displaySec)}s / 20s
            </span>
          </div>

          {/* On-The-Fly Random Clip Generator */}
          <form onSubmit={handleGenerateTopic} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              maxLength={80}
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder="Optional topic for a random 20s clip (e.g. 'smart toaster tax')..."
              className="flex-1 px-3.5 py-2 rounded-lg bg-black border border-gray-700 text-white text-sm font-mono placeholder:text-gray-500 focus:outline-none focus:border-red-500"
            />
            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-red-600 hover:from-purple-500 hover:to-red-500 disabled:opacity-60 text-white text-sm font-black transition-all shrink-0"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {generating ? 'Generating Clip...' : 'Generate Random 20s Clip'}
            </button>
          </form>

          {/* Clickable Sponsored Break Strip */}
          {activeClip?.promo && (
            <div className="rounded-lg border border-amber-700/60 bg-amber-950/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="px-1.5 py-0.5 rounded bg-amber-500 text-black text-[10px] font-mono font-black uppercase">
                    AD · Sponsored Break
                  </span>
                  <span className="text-xs font-bold text-amber-200 truncate">
                    {activeClip.promo.name}
                  </span>
                </div>
                <p className="text-xs text-gray-300 truncate">{activeClip.promo.pitch}</p>
              </div>
              <a
                href={activeClip.promo.clickUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-black text-xs font-black transition-colors shrink-0"
              >
                {activeClip.promo.ctaText}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default LiveNewsBroadcast;
