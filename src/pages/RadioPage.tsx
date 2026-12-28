import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Radio,
  Play,
  Pause,
  SkipForward,
  Volume2,
  VolumeX,
  Rss,
  Tv,
  ExternalLink,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNewsroom } from '@/context/NewsroomContext';

interface RadioTrack {
  id: string;
  title: string;
  category: string;
  anchor: string;
  transcript: string;
  audioUrl: string | null;
  sourceUrl: string;
}

export default function RadioPage() {
  const { edition, stories, getPromoForSlot } = useNewsroom();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const tracks = useMemo<RadioTrack[]>(() => {
    const list: RadioTrack[] = [
      {
        id: 'rfn-kettle-mp3',
        title: 'RFN Breaking Bulletin: SmartKettle Detained Over Earl Grey Chips (Neural Voiced MP3)',
        category: 'NEURAL MP3 MASTER',
        anchor: 'Clive Pressington III & Detective Dory',
        transcript:
          'Breaking news: Authorities have detained a rogue SmartKettle smuggling contraband graphics chips inside a box of Earl Grey tea. The Toaster Union threatens immediate industrial action. Detective Dory misplaced the evidence behind the biscuit tin. Authorities remain concerned. The kettle remains unboiled.',
        audioUrl: '/broadcast/kettle-smuggling/radio.mp3',
        sourceUrl: '/live',
      },
      {
        id: 'rfn-gate1-mp3',
        title: 'RFN Featured Bulletin: Smart Fridge vs Toast (Neural Voiced MP3)',
        category: 'NEURAL MP3 MASTER',
        anchor: 'Laundry Basket #42 & Sheila (Roomba)',
        transcript:
          'Verified Gate 1 neural-voiced 21.85-second audio bulletin mixed to -16 LUFS with newsroom intro sting. Full time-coded transcript available at /broadcast/sample-gate1/transcript.txt.',
        audioUrl: '/broadcast/sample-gate1/radio.mp3',
        sourceUrl: '/live',
      },
    ];
    for (const s of stories) {
      const rx = s.teaCircleComments?.[0];
      list.push({
        id: `story-${s.id}`,
        title: s.headline,
        category: s.category.toUpperCase(),
        anchor: s.reporter,
        transcript: `${s.headline}. ${s.excerpt}${rx ? ` ${rx.character} adds: ${rx.quote}` : ''}`,
        audioUrl: null,
        sourceUrl: `/article/${s.slug}`,
      });
    }
    if (Array.isArray(edition?.gitGoss)) {
      for (const g of edition.gitGoss) {
        list.push({
          id: `gitgoss-${g.id}`,
          title: `GIT-GOSS: ${g.satire.headline}`,
          category: 'GIT-GOSS™ DESK',
          anchor: g.satire.anchor,
          transcript: `${g.satire.headline}. Verified Git Receipt (${g.verifiedFact.repoFullName}): ${g.verifiedFact.activitySummary}. ${g.satire.roast}`,
          audioUrl: null,
          sourceUrl: '/git-goss',
        });
      }
    }
    return list;
  }, [edition, stories]);

  const active = tracks[idx] || tracks[0];
  const promo = getPromoForSlot(0);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  const nextTrack = useCallback(() => {
    stopSpeech();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIdx((prev) => (prev + 1) % tracks.length);
  }, [stopSpeech, tracks.length]);

  useEffect(() => {
    if (!playing) {
      stopSpeech();
      if (audioRef.current) audioRef.current.pause();
      return;
    }

    if (active.audioUrl) {
      stopSpeech();
      if (audioRef.current) {
        audioRef.current.muted = muted;
        void audioRef.current.play().catch(() => {});
      }
      return;
    }

    if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      const t = setTimeout(nextTrack, 7000);
      return () => clearTimeout(t);
    }

    stopSpeech();
    const utt = new SpeechSynthesisUtterance(active.transcript);
    const voices = window.speechSynthesis.getVoices();
    const gb = voices.find((v) => v.lang.startsWith('en-GB')) || voices.find((v) => v.lang.startsWith('en'));
    if (gb) utt.voice = gb;
    utt.rate = 0.98;
    utt.onstart = () => setSpeaking(true);
    utt.onend = () => {
      setSpeaking(false);
      nextTrack();
    };
    utt.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utt);

    return () => stopSpeech();
  }, [active, muted, nextTrack, playing, stopSpeech]);

  const togglePlay = () => {
    if (!playing) {
      void fetch('/api/broadcast/metrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'radioStart' }),
      }).catch(() => {});
    }
    setPlaying((p) => !p);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="rounded-2xl border-2 border-amber-600/60 bg-gradient-to-br from-amber-950/40 via-gray-950 to-red-950/40 p-6 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500 text-black text-xs font-mono font-black uppercase">
                <Radio className="w-3.5 h-3.5 animate-pulse" /> RFN RADIO
              </span>
              <span className="px-2 py-0.5 rounded bg-white/10 text-amber-300 text-[10px] font-mono font-bold uppercase">
                SATIRICAL FICTION — AI GENERATED
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <a
                href="/api/broadcast/audio-feed?format=rss"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-orange-900/60 hover:bg-orange-800/70 text-orange-200 border border-orange-600/50"
              >
                <Rss className="w-3.5 h-3.5" /> Podcast RSS
              </a>
              <Link
                to="/live"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-red-900/60 hover:bg-red-800/70 text-red-200 border border-red-600/50"
              >
                <Tv className="w-3.5 h-3.5" /> Switch to RFN LIVE TV
              </Link>
            </div>
          </div>

          <h1 className="text-3xl font-black mb-1">Rolling News Flashes &amp; Audio Bulletins</h1>
          <p className="text-sm text-gray-300 mb-6">
            Track 1 is a real neural-voiced MP3 bulletin (`-16 LUFS`, `edge-tts`). Remaining queue
            rolls through live edition stories and GIT-GOSS™ dispatches with accessible transcripts.
          </p>

          {/* Animated VU Meter + Now Playing */}
          <div className="rounded-xl bg-black/70 border border-gray-800 p-5">
            <div className="flex items-end gap-1.5 h-10 mb-4">
              {Array.from({ length: 24 }).map((_, i) => (
                <div
                  key={i}
                  className={`flex-1 rounded-t transition-all duration-300 ${
                    playing
                      ? i % 3 === 0
                        ? 'bg-red-500 animate-pulse'
                        : i % 2 === 0
                          ? 'bg-amber-400 animate-pulse'
                          : 'bg-emerald-400 animate-pulse'
                      : 'bg-gray-800'
                  }`}
                  style={{
                    height: playing ? `${28 + ((i * 29) % 72)}%` : '18%',
                    animationDelay: `${i * 75}ms`,
                  }}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-amber-300 mb-1">
              <span>{active.category}</span>
              <span>
                Track {idx + 1} / {tracks.length} • {active.anchor}
              </span>
            </div>
            <h2 className="text-xl font-black text-white mb-3">{active.title}</h2>

            {/* Native HTML5 audio element for rendered neural MP3 */}
            {active.audioUrl && (
              <audio
                ref={audioRef}
                src={active.audioUrl}
                controls
                onPlay={() => setPlaying(true)}
                onEnded={nextTrack}
                className="w-full mb-4"
              />
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={togglePlay}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-sm font-black transition-colors"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {playing ? 'Pause Radio' : 'Start Rolling Radio'}
              </button>
              <button
                onClick={nextTrack}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-white text-sm font-bold border border-gray-700"
              >
                <SkipForward className="w-4 h-4" /> Next Bulletin
              </button>
              <button
                onClick={() => setMuted((m) => !m)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 text-sm font-bold border border-gray-700"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {muted ? 'Muted' : speaking ? 'Speaking...' : 'Sound On'}
              </button>
              <a
                href="/broadcast/sample-gate1/transcript.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto inline-flex items-center gap-1 text-xs font-mono text-gray-300 hover:text-white underline"
              >
                <FileText className="w-3.5 h-3.5" /> Full MP3 Transcript
              </a>
            </div>
          </div>
        </div>

        {/* Accessible Transcript */}
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-mono font-bold uppercase text-emerald-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Accessible Live Transcript
            </h3>
            <Link to={active.sourceUrl} className="text-xs font-mono text-gray-400 hover:text-white underline">
              Open Source Story →
            </Link>
          </div>
          <p className="text-sm text-gray-200 leading-relaxed">{active.transcript}</p>
        </div>

        {/* Sponsored Break */}
        {promo && (
          <div className="rounded-xl border border-amber-700/60 bg-amber-950/30 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="px-2 py-0.5 rounded bg-amber-500 text-black text-[10px] font-mono font-black uppercase mr-2">
                AD · Sponsored Break
              </span>
              <span className="text-sm font-bold text-amber-200">{promo.name}</span>
              <p className="text-xs text-gray-300 mt-1">{promo.pitch}</p>
            </div>
            <a
              href={promo.clickUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-black shrink-0"
            >
              {promo.ctaText}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {/* Up Next Queue */}
        <div className="rounded-xl border border-gray-800 bg-gray-900/70 p-5">
          <h3 className="text-sm font-mono font-bold uppercase text-gray-400 mb-3">
            Up Next On RFN Radio ({tracks.length} bulletins)
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {tracks.map((t, i) => (
              <button
                key={t.id}
                onClick={() => {
                  stopSpeech();
                  setIdx(i);
                  setPlaying(true);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg border text-xs font-mono transition-colors ${
                  i === idx
                    ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                    : 'bg-black/40 border-gray-800 text-gray-300 hover:bg-gray-800'
                }`}
              >
                <span className="text-gray-500 mr-2">#{i + 1}</span>
                <span className="font-bold mr-2">[{t.category}]</span>
                <span>{t.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
