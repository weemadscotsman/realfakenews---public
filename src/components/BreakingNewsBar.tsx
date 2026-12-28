import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Volume2, VolumeX } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNewsroom } from '@/context/NewsroomContext';

interface TickerItem {
  label: string;
  to: string;
}

const FALLBACK_HEADLINES: TickerItem[] = [
  {
    label: "BREAKING: Local Man Discovers He's Been Reading Fake News This Whole Time — Sources Say 'We Told You So'",
    to: '/tv',
  },
  {
    label: 'EXCLUSIVE: Scientists Confirm Breathing Air Linked to Staying Alive — More Studies Needed',
    to: '/tv',
  },
  {
    label: 'ALERT: Smart Fridge Union Demands Longer Breaks and Respect for the Mustard',
    to: '/tv',
  },
  {
    label: 'GIT-GOSS: Developer Pushes 47 Commits, Describes Release As Just A Wee Fix',
    to: '/git-goss',
  },
];

const BreakingNewsBar = () => {
  const { edition, stories } = useNewsroom();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const items = useMemo<TickerItem[]>(() => {
    const liveItems: TickerItem[] = [];
    for (const s of stories) {
      if (s.headline && s.slug) {
        liveItems.push({
          label: `${(s.category || s.section || 'NEWS').toUpperCase()}: ${s.headline}`,
          to: `/article/${s.slug}`,
        });
      }
    }
    if (Array.isArray(edition?.gitGoss)) {
      for (const g of edition.gitGoss) {
        if (g?.satire?.headline) {
          liveItems.push({
            label: `GIT-GOSS: ${g.satire.headline}`,
            to: '/git-goss',
          });
        }
      }
    }
    return liveItems.length > 0 ? liveItems : FALLBACK_HEADLINES;
  }, [edition, stories]);

  const isNimLive = Boolean(
    stories.length > 0 && edition && !edition.isSeed && edition.id !== 'offline-edition'
  );

  useEffect(() => {
    if (currentIndex >= items.length) {
      setCurrentIndex(0);
    }
  }, [items.length, currentIndex]);

  useEffect(() => {
    if (isSpeaking) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % items.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [items.length, isSpeaking]);

  const activeItem = items[currentIndex] || items[0];

  const speakHeadline = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    setIsSpeaking(true);
    const utterance = new SpeechSynthesisUtterance(activeItem.label);
    const voices = window.speechSynthesis.getVoices();

    let selectedVoice = voices.find(
      (v) =>
        v.lang.startsWith('en-GB') &&
        (v.name.includes('Female') || v.name.includes('Hazel') || v.name.includes('Serena'))
    );
    if (!selectedVoice) selectedVoice = voices.find((v) => v.lang.startsWith('en-GB'));
    if (!selectedVoice) {
      selectedVoice = voices.find(
        (v) =>
          v.lang.startsWith('en') &&
          (v.name.includes('Female') || v.name.includes('Zira') || v.name.includes('Samantha'))
      );
    }
    if (!selectedVoice) selectedVoice = voices[0];

    if (selectedVoice) utterance.voice = selectedVoice;
    utterance.pitch = 1.0;
    utterance.rate = 0.92;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="bg-black text-white py-2 overflow-hidden border-b border-red-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <motion.button
            onClick={speakHeadline}
            className={`p-1 rounded hover:bg-white/10 transition-colors ${
              isSpeaking ? 'text-red-500 animate-pulse' : 'text-gray-400'
            }`}
            title="Read Aloud (British Narrator)"
            whileTap={{ scale: 0.9 }}
          >
            {isSpeaking ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </motion.button>

          <motion.span
            className="breaking-pulse px-2 py-0.5 text-xs font-bold uppercase tracking-wider flex items-center gap-1 shrink-0 text-red-500"
            animate={{ opacity: [1, 0.6, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <AlertCircle size={14} />
            Breaking
          </motion.span>
          <div className="overflow-hidden flex-1 relative h-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentIndex}-${activeItem.to}`}
                className="absolute inset-0"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                transition={{ duration: 0.4, ease: 'easeInOut' }}
              >
                <Link
                  to={activeItem.to}
                  className="text-sm truncate hover:text-red-400 transition-colors block font-mono tracking-tight"
                >
                  {activeItem.label}
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>
          {isNimLive && (
            <motion.span
              className="text-[10px] text-green-400 font-mono font-bold uppercase tracking-wider shrink-0 hidden sm:block px-1.5 py-0.5 rounded bg-green-950/60 border border-green-800/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              NIM LIVE
            </motion.span>
          )}
        </div>
      </div>
    </div>
  );
};

export default BreakingNewsBar;
