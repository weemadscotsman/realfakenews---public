import { Fragment, useState } from 'react';
import { FreakyFourTakeover } from '@/sections/FreakyFourTakeover';
import { Goopeining } from '@/sections/Goopeining';
import { HeroNarrative } from '@/sections/HeroNarrative';
import { BookOfEddieAdvert } from '@/components/BookOfEddieAdvert';
import { LiveNewsBroadcast } from '@/components/LiveNewsBroadcast';
import { GitGossDesk } from '@/components/GitGossDesk';
import { SectionStorySpread } from '@/sections/SectionStorySpread';
import { SponsoredInterruption } from '@/components/SponsoredInterruption';
import { NewsroomTeaCircle } from '@/components/NewsroomTeaCircle';
import { useRealityLayer } from '@/hooks/useRealityLayer';
import { useNewsroom } from '@/context/NewsroomContext';
import { Newspaper, Sparkles, Clock, Radio } from 'lucide-react';
import SlopMachine from '@/sections/SlopMachine';

const SECTIONS = [
  {
    name: 'Politics',
    key: 'politics',
    color: 'red' as const,
    personas: ['Clive Pressington III', 'Detective Dory', 'Chad Thunderwrite'],
    appliance: 'Unit 404',
  },
  {
    name: 'Tech',
    key: 'tech',
    color: 'blue' as const,
    personas: ['Zara Nightshade', 'Claude-Alpha', 'Unit 404'],
    appliance: 'Smart Fridge',
  },
  {
    name: 'Science',
    key: 'science',
    color: 'green' as const,
    personas: ['Claude-Beta', 'Brenda Busybody', 'Clive Pressington III'],
    appliance: 'Coffee Machine',
  },
  {
    name: 'Business',
    key: 'business',
    color: 'amber' as const,
    personas: ['Chad Thunderwrite', 'Claude-Gamma', 'Detective Dory'],
    appliance: 'Sheila (Roomba)',
  },
  {
    name: 'Entertainment',
    key: 'entertainment',
    color: 'purple' as const,
    personas: ['Brenda Busybody', 'Zara Nightshade', 'Chad Thunderwrite'],
    appliance: 'The Toaster',
  },
  {
    name: 'Sports',
    key: 'sports',
    color: 'cyan' as const,
    personas: ['Claude-Gamma', 'Clive Pressington III', 'Claude-Alpha'],
    appliance: 'Unit 404',
  },
];

type ViewMode = 'goopeining' | 'freakyfour' | 'regular';

function Home() {
  const isRealityRevealed = useRealityLayer();
  const { edition, getPromoForSlot } = useNewsroom();
  const [viewMode, setViewMode] = useState<ViewMode>('regular');

  if (viewMode === 'goopeining') {
    return (
      <>
        <Goopeining />
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex gap-2">
          <button
            onClick={() => setViewMode('freakyfour')}
            className="bg-purple-900/80 hover:bg-purple-800 text-purple-200 px-4 py-2 rounded-full text-sm font-mono transition-all border border-purple-500/50 backdrop-blur"
          >
            ← Back to FREAKY FOUR
          </button>
          <button
            onClick={() => setViewMode('regular')}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white px-6 py-3 rounded-full font-bold flex items-center gap-2 transition-all shadow-lg hover:shadow-purple-500/50 border border-white/20"
          >
            <Newspaper className="w-5 h-5" />
            Exit to Regular News
          </button>
        </div>
      </>
    );
  }

  if (viewMode === 'freakyfour') {
    return (
      <>
        <FreakyFourTakeover />
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex gap-2">
          <button
            onClick={() => setViewMode('goopeining')}
            className="bg-gradient-to-r from-amber-500 to-purple-600 hover:from-amber-400 hover:to-purple-500 text-white px-6 py-3 rounded-full font-bold flex items-center gap-2 transition-all shadow-lg hover:shadow-amber-500/50 border border-white/20"
          >
            <Sparkles className="w-5 h-5" />
            ENTER THE GOOPEINING →
          </button>
          <button
            onClick={() => setViewMode('regular')}
            className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-full text-sm font-mono transition-all border border-white/20 backdrop-blur"
          >
            Exit to Regular News
          </button>
        </div>
      </>
    );
  }

  return (
    <div className={`min-h-screen ${isRealityRevealed ? 'bg-black' : 'bg-gray-50'}`}>
      {/* Special chaos mode toggles (desktop only so mobile logo/headline stay clear) */}
      <div className="hidden md:flex fixed top-4 left-4 z-50 gap-2">
        <button
          onClick={() => setViewMode('freakyfour')}
          className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white px-4 py-2 rounded-full text-sm font-bold transition-all border border-white/20 backdrop-blur flex items-center gap-2"
        >
          🧸 ENTER FREAKY FOUR
        </button>
        <button
          onClick={() => setViewMode('goopeining')}
          className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white px-4 py-2 rounded-full text-sm font-bold transition-all border border-white/20 backdrop-blur flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          GOOPEINING
        </button>
      </div>

      {/* Edition Status Strip */}
      <div
        className={`border-b ${
          isRealityRevealed
            ? 'bg-zinc-950 border-green-900 text-green-400'
            : 'bg-gray-900 border-gray-800 text-gray-200'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-bold uppercase text-red-400">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              {edition ? `${edition.editionType.toUpperCase()} EDITION` : 'LOADING EDITION'}
            </span>
            <span className="px-2 py-0.5 rounded bg-white/10 text-amber-300 text-[10px] font-black uppercase tracking-wider">
              SATIRICAL FICTION
            </span>
            {edition?.stats?.safetyGate?.checkedStories ? (
              <span className="px-2 py-0.5 rounded bg-green-900/60 text-green-300 text-[10px] font-bold uppercase tracking-wider">
                Safety Checked ({edition.stats.safetyGate.mode})
              </span>
            ) : null}
            {edition && (
              <span className="text-gray-300 truncate min-w-0 max-w-full sm:max-w-md">{edition.headlineTheme}</span>
            )}
          </div>
          <div className="flex items-center gap-3 text-gray-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Drops daily: 06:00 &amp; 18:00 GMT
            </span>
            {edition?.isSeed && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]">
                STARTER EDITION
              </span>
            )}
          </div>
        </div>
      </div>

      {/* HERO - Lead story from published edition */}
      <HeroNarrative />

      {/* Clearly labelled advert: The Book of Eddie (Volumes One & Two) */}
      <BookOfEddieAdvert slot="home-lead" />

      {/* LIVE 24/7 20-SECOND VIDEO BROADCAST STUDIO */}
      <LiveNewsBroadcast />

      {/* NEWSROOM TEA CIRCLE - Cast debates & ongoing canon continuity */}
      <NewsroomTeaCircle />

      {/* GIT-GOSS™ - Verified GitHub receipts vs satirical roasts */}
      <GitGossDesk />

      {/* SLOP MACHINE - Interactive slot machine */}
      <SlopMachine />

      {/* SECTION DIVIDER */}
      <div className={`w-full h-1 ${isRealityRevealed ? 'bg-green-900' : 'bg-red-600'}`} />

      {/* SECTIONS + Clearly labelled Sponsored Interruptions */}
      {SECTIONS.map((section, index) => (
        <Fragment key={section.key}>
          <SectionStorySpread
            sectionName={section.name}
            sectionKey={section.key}
            colorTheme={section.color}
            assignedPersonas={section.personas}
            applianceCharacter={section.appliance}
          />

          {(index === 1 || index === 3 || index === 5) && (
            <SponsoredInterruption
              promo={getPromoForSlot(index === 1 ? 0 : index === 3 ? 1 : 2)}
            />
          )}

          {index < SECTIONS.length - 1 && (
            <div
              className={`w-full border-t-2 ${
                isRealityRevealed ? 'border-green-900/50' : 'border-gray-300'
              }`}
            />
          )}
        </Fragment>
      ))}

      {/* FOOTER SPREAD */}
      <footer
        className={`py-12 border-t-4 ${
          isRealityRevealed ? 'bg-black border-green-900' : 'bg-gray-900 border-red-600'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div
              className={`p-6 rounded-lg border ${
                isRealityRevealed
                  ? 'border-green-800 bg-green-950/20'
                  : 'border-gray-700 bg-gray-800'
              }`}
            >
              <h3 className={`font-black mb-3 ${isRealityRevealed ? 'text-green-500' : 'text-white'}`}>
                📺 Continuity Tracker
              </h3>
              <p className={`text-sm ${isRealityRevealed ? 'text-green-600' : 'text-gray-400'}`}>
                Active Canon Threads: {edition?.canonSnapshot?.length || 0}
                <br />
                Provider: {edition?.stats?.providerUsed || 'pending'}
                <br />
                RSS Sources Scanned: {edition?.stats?.rssSourcesScanned || 0}
              </p>
            </div>

            <div
              className={`p-6 rounded-lg border ${
                isRealityRevealed
                  ? 'border-green-800 bg-green-950/20'
                  : 'border-gray-700 bg-gray-800'
              }`}
            >
              <h3 className={`font-black mb-3 ${isRealityRevealed ? 'text-green-500' : 'text-white'}`}>
                📚 Newsroom Tagline
              </h3>
              <p className={`text-sm ${isRealityRevealed ? 'text-green-600' : 'text-gray-400'}`}>
                “The News You Deserve, Not The News You Need.”
                <br />
                100% clearly satirical fiction inspired loosely by real headlines.
              </p>
            </div>

            <div
              className={`p-6 rounded-lg border ${
                isRealityRevealed
                  ? 'border-green-800 bg-green-950/20'
                  : 'border-gray-700 bg-gray-800'
              }`}
            >
              <h3 className={`font-black mb-3 ${isRealityRevealed ? 'text-green-500' : 'text-white'}`}>
                ⏰ Next Scheduled Edition
              </h3>
              <p className={`text-sm ${isRealityRevealed ? 'text-green-600' : 'text-gray-400'}`}>
                Morning Edition: 06:00 GMT
                <br />
                Evening Edition: 18:00 GMT
                <br />
                Cast Tea Circle + Canon Memory auto-updated.
              </p>
            </div>
          </div>

          <div
            className={`mt-8 text-center text-sm ${
              isRealityRevealed ? 'text-green-800' : 'text-gray-500'
            }`}
          >
            <p>© 2026 RealFake News Network. “The News You Deserve, Not The News You Need.”</p>
            <p className="mt-2">
              Powered by NVIDIA NIM 3-Role Newsroom • Twice-Daily Automated Editions • PURP Ecosystem
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;
