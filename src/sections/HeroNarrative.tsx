/**
 * HERO NARRATIVE - Lead Story from the Latest Published Edition
 *
 * Reads directly from NewsroomContext (no per-visitor AI generation calls).
 */

import { motion } from 'framer-motion';
import { useRealityLayer } from '@/hooks/useRealityLayer';
import { useNewsroom } from '@/context/NewsroomContext';
import { ArrowRight, Clock, Zap, Users, Radio } from 'lucide-react';
import { Link } from 'react-router-dom';

export function HeroNarrative() {
  const isRealityRevealed = useRealityLayer();
  const { latestStory, edition, canonMemory, loading } = useNewsroom();

  const mainStory = latestStory;
  const perspectives = mainStory?.teaCircleComments || [];
  const callbacks = mainStory?.callbacks || [];
  const recentThreads = canonMemory?.activeThreads || edition?.canonSnapshot || [];

  if (!mainStory && !loading) return null;

  return (
    <section className={`relative py-8 ${isRealityRevealed ? 'bg-black' : 'bg-white'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breaking Banner */}
        <div
          className={`flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b-2 ${
            isRealityRevealed ? 'border-green-900' : 'border-red-600'
          }`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <div
              className={`px-3 py-1 text-xs font-black uppercase tracking-widest ${
                isRealityRevealed ? 'bg-green-900 text-green-400' : 'bg-red-600 text-white'
              }`}
            >
              {isRealityRevealed ? 'AGC_PRIORITY_ALERT' : 'BREAKING'}
            </div>
            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-black uppercase tracking-widest">
              SATIRICAL FICTION
            </span>
            {loading && !mainStory ? (
              <div className="flex items-center gap-2 text-sm">
                <Zap className="w-4 h-4 animate-pulse" />
                <span className={isRealityRevealed ? 'text-green-500' : 'text-red-600'}>
                  Tuning into the latest broadcast...
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  {edition?.stories.length || 0} sections filed
                </span>
                <span className="flex items-center gap-1.5">
                  <Radio className="w-4 h-4 text-red-600" />
                  {edition?.editionType ? `${edition.editionType.toUpperCase()} EDITION` : 'LIVE EDITION'}
                </span>
                {mainStory?.originalSource && (
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                    Inspired by: {mainStory.originalSource}
                  </span>
                )}
              </div>
            )}
          </div>
          {edition && (
            <span className="text-xs font-mono text-gray-500">
              Slot: {edition.id} · Published{' '}
              {new Date(edition.publishedAt).toLocaleString('en-GB', {
                dateStyle: 'short',
                timeStyle: 'short',
                timeZone: 'UTC',
              })}{' '}
              UTC
            </span>
          )}
        </div>

        {/* Main Story Spread */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Headline */}
          <div className="lg:col-span-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`relative overflow-hidden rounded-lg border-2 ${
                isRealityRevealed
                  ? 'border-green-900 bg-green-950/20'
                  : 'border-gray-200 bg-gray-50'
              }`}
            >
              {mainStory?.image && (
                <div className="h-64 lg:h-96 overflow-hidden relative">
                  <img
                    src={mainStory.image}
                    alt={mainStory.headline}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                </div>
              )}

              <div className={`p-6 ${mainStory?.image ? 'absolute bottom-0 left-0 right-0' : ''}`}>
                <h1
                  className={`text-3xl lg:text-5xl font-black leading-tight mb-3 ${
                    mainStory?.image
                      ? 'text-white'
                      : isRealityRevealed
                        ? 'text-green-400'
                        : 'text-gray-900'
                  }`}
                >
                  {loading && !mainStory ? 'Loading Latest Edition...' : mainStory?.headline}
                </h1>
                <p
                  className={`text-lg mb-4 ${
                    mainStory?.image
                      ? 'text-gray-200'
                      : isRealityRevealed
                        ? 'text-green-600'
                        : 'text-gray-600'
                  }`}
                >
                  {loading && !mainStory ? 'Pulling published dispatches from the desk...' : mainStory?.excerpt}
                </p>

                {mainStory && (
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <span
                      className={`font-bold ${
                        mainStory.image
                          ? 'text-amber-300'
                          : isRealityRevealed
                            ? 'text-green-500'
                            : 'text-red-600'
                      }`}
                    >
                      {mainStory.reporterAvatar} By {mainStory.reporter}
                    </span>
                    <span className="text-gray-400">|</span>
                    <span className={mainStory.image ? 'text-gray-200' : 'text-gray-500'}>
                      {mainStory.modelUsed}
                    </span>
                    <span className="text-gray-400">|</span>
                    <span
                      className={`flex items-center gap-1 ${
                        mainStory.image ? 'text-gray-200' : 'text-gray-500'
                      }`}
                    >
                      <Clock className="w-4 h-4" />
                      {mainStory.readTime} min read
                    </span>
                  </div>
                )}
              </div>
            </motion.div>

            {mainStory && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <Link
                  to={`/article/${encodeURIComponent(mainStory.slug)}`}
                  className={`inline-flex items-center gap-2 font-bold ${
                    isRealityRevealed
                      ? 'text-green-500 hover:text-green-400'
                      : 'text-red-600 hover:text-red-700'
                  }`}
                >
                  Read Full Investigation <ArrowRight className="w-4 h-4" />
                </Link>
                {callbacks.length > 0 && (
                  <span className="text-xs font-mono text-gray-500">
                    Continuity callback: {callbacks[0]}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Tea Circle Perspectives Sidebar */}
          <div className="lg:col-span-4 space-y-4">
            <h3
              className={`text-sm font-black uppercase tracking-widest ${
                isRealityRevealed ? 'text-green-600' : 'text-gray-500'
              }`}
            >
              Tea Circle Reactions
            </h3>

            {perspectives.slice(0, 3).map((pov, index) => (
              <motion.div
                key={`${pov.character}-${index}`}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.08 }}
                className={`p-4 rounded-lg border-l-4 ${
                  pov.stance === 'pro'
                    ? 'border-l-green-500'
                    : pov.stance === 'anti'
                      ? 'border-l-red-500'
                      : 'border-l-amber-500'
                } ${
                  isRealityRevealed
                    ? 'bg-green-950/20 border-green-900'
                    : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={`font-bold text-sm ${
                      isRealityRevealed ? 'text-green-400' : 'text-gray-900'
                    }`}
                  >
                    {pov.avatar} {pov.character}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      pov.stance === 'pro'
                        ? 'bg-green-100 text-green-700'
                        : pov.stance === 'anti'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {pov.role}
                  </span>
                </div>
                <p
                  className={`text-sm italic ${
                    isRealityRevealed ? 'text-green-500' : 'text-gray-600'
                  }`}
                >
                  “{pov.quote}”
                </p>
              </motion.div>
            ))}

            {/* Ongoing Canon Feed */}
            <div
              className={`mt-4 p-4 rounded-lg border ${
                isRealityRevealed
                  ? 'border-green-900 bg-green-950/10'
                  : 'border-gray-200 bg-gray-50'
              }`}
            >
              <h4
                className={`text-xs font-black uppercase tracking-widest mb-3 ${
                  isRealityRevealed ? 'text-green-600' : 'text-gray-500'
                }`}
              >
                Running Lore Tracker
              </h4>
              <div className="space-y-2.5 text-xs">
                {recentThreads.slice(0, 3).map((thread) => (
                  <div
                    key={thread.id}
                    className={`flex items-start gap-2 ${
                      isRealityRevealed ? 'text-green-500' : 'text-gray-700'
                    }`}
                  >
                    <span className="font-mono font-bold text-red-600 shrink-0">
                      #{thread.escalationCount}
                    </span>
                    <span>{thread.title}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
