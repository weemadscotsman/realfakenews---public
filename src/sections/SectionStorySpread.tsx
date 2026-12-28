/**
 * SECTION STORY SPREAD
 *
 * Reads published stories for a section directly from NewsroomContext
 * (zero per-visitor AI generation calls).
 */

import { motion } from 'framer-motion';
import { useRealityLayer } from '@/hooks/useRealityLayer';
import { useNewsroom } from '@/context/NewsroomContext';
import { ArrowRight, Clock, User, Bot, MessageCircle, Link2 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface SectionStorySpreadProps {
  sectionName: string;
  sectionKey: string;
  colorTheme: 'red' | 'blue' | 'green' | 'amber' | 'purple' | 'cyan';
  assignedPersonas: string[];
  applianceCharacter?: string;
}

export function SectionStorySpread({
  sectionName,
  sectionKey,
  colorTheme,
  assignedPersonas,
  applianceCharacter,
}: SectionStorySpreadProps) {
  const isRealityRevealed = useRealityLayer();
  const { getStoriesBySection, canonMemory, edition, loading } = useNewsroom();

  const sectionStories = getStoriesBySection(sectionKey);
  const mainStory = sectionStories[0] || null;
  const teaComments = mainStory?.teaCircleComments || [];
  const applianceComment = mainStory?.applianceComments?.[0] || null;
  const callbacks = mainStory?.callbacks || [];
  const fallbackThreads = (canonMemory?.activeThreads || edition?.canonSnapshot || []).slice(0, 2);

  const themeColors = {
    red: { bg: 'bg-red-50', border: 'border-red-200', accent: 'text-red-600', badge: 'bg-red-600' },
    blue: { bg: 'bg-blue-50', border: 'border-blue-200', accent: 'text-blue-600', badge: 'bg-blue-600' },
    green: { bg: 'bg-green-50', border: 'border-green-200', accent: 'text-green-600', badge: 'bg-green-600' },
    amber: { bg: 'bg-amber-50', border: 'border-amber-200', accent: 'text-amber-600', badge: 'bg-amber-600' },
    purple: { bg: 'bg-purple-50', border: 'border-purple-200', accent: 'text-purple-600', badge: 'bg-purple-600' },
    cyan: { bg: 'bg-cyan-50', border: 'border-cyan-200', accent: 'text-cyan-600', badge: 'bg-cyan-600' },
  };

  const colors = themeColors[colorTheme];

  if (!mainStory && !loading) return null;

  return (
    <section id={sectionKey} className={`py-12 ${isRealityRevealed ? 'bg-black' : colors.bg}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div
          className={`flex items-end justify-between mb-8 pb-4 border-b-2 ${
            isRealityRevealed ? 'border-green-900' : colors.border
          }`}
        >
          <div>
            <h2
              className={`text-3xl font-black mb-1 ${
                isRealityRevealed ? 'text-green-500 font-mono uppercase' : 'text-gray-900'
              }`}
            >
              {isRealityRevealed ? `> SECTOR: ${sectionName.toUpperCase()}` : sectionName}
            </h2>
            <p className={`text-sm ${isRealityRevealed ? 'text-green-700' : 'text-gray-500'}`}>
              {isRealityRevealed
                ? `NARRATIVE_THREAD: ${sectionKey.toUpperCase()} :: MONITORING_ACTIVE`
                : `Desk: ${assignedPersonas.join(' · ')}`}
            </p>
          </div>
          <Link
            to={`/${sectionKey}`}
            className={`text-sm font-bold flex items-center gap-1 ${
              isRealityRevealed ? 'text-green-600 hover:text-green-500' : colors.accent
            }`}
          >
            {isRealityRevealed ? 'ACCESS_FULL_LOGS' : 'View Desk'} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Story Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* MAIN STORY - 7 columns */}
          <div className="lg:col-span-7">
            <motion.article
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className={`h-full rounded-lg overflow-hidden border ${
                isRealityRevealed
                  ? 'border-green-900 bg-green-950/20'
                  : 'border-gray-200 bg-white shadow-sm'
              }`}
            >
              {mainStory?.image && (
                <div className="h-48 lg:h-64 overflow-hidden relative">
                  <img
                    src={mainStory.image}
                    alt={mainStory.headline}
                    className="w-full h-full object-cover"
                  />
                  <div
                    className={`absolute top-4 left-4 px-3 py-1 text-xs font-black text-white ${colors.badge}`}
                  >
                    {mainStory.category.toUpperCase()}
                  </div>
                </div>
              )}

              <div className="p-6">
                <div className="flex flex-wrap items-center gap-3 mb-3">
                  <span
                    className={`text-xs font-black uppercase tracking-wider ${
                      isRealityRevealed ? 'text-green-600' : colors.accent
                    }`}
                  >
                    {sectionName}
                  </span>
                  {mainStory && (
                    <>
                      <span className="text-gray-300">|</span>
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {mainStory.reporterAvatar} {mainStory.reporter}
                      </span>
                      <span className="text-gray-300">|</span>
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {mainStory.readTime}m
                      </span>
                    </>
                  )}
                </div>

                <h3
                  className={`text-2xl font-bold mb-3 leading-tight ${
                    isRealityRevealed ? 'text-green-400' : 'text-gray-900'
                  }`}
                >
                  {loading && !mainStory ? 'Loading desk report...' : mainStory?.headline}
                </h3>

                <p className={`mb-4 ${isRealityRevealed ? 'text-green-600' : 'text-gray-600'}`}>
                  {loading && !mainStory
                    ? 'Fetching latest edition story...'
                    : mainStory?.excerpt}
                </p>

                {mainStory?.originalSource && (
                  <p className="text-xs font-mono text-gray-400 mb-4">
                    Loosely riffing on: {mainStory.originalSource}
                  </p>
                )}

                {mainStory && (
                  <Link
                    to={`/article/${encodeURIComponent(mainStory.slug)}`}
                    className={`inline-flex items-center gap-2 text-sm font-bold ${
                      isRealityRevealed ? 'text-green-500 hover:text-green-400' : colors.accent
                    }`}
                  >
                    Read Full Story <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </motion.article>
          </div>

          {/* RIGHT COLUMN - Tea Circle Reactions + Appliance Corner + Story Connections */}
          <div className="lg:col-span-5 space-y-5">
            {/* Tea Circle Gossip */}
            <div className="space-y-3">
              <h4
                className={`text-xs font-black uppercase tracking-widest flex items-center gap-1.5 ${
                  isRealityRevealed ? 'text-green-700' : 'text-gray-500'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Cast Cross-Talk
              </h4>

              {teaComments.length > 0 ? (
                teaComments.slice(0, 2).map((comment, idx) => (
                  <div
                    key={`${comment.character}-${idx}`}
                    className={`p-4 rounded-lg border ${
                      isRealityRevealed
                        ? 'bg-green-950/10 border-green-900'
                        : 'bg-white border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`text-sm font-bold ${
                          isRealityRevealed ? 'text-green-400' : 'text-gray-900'
                        }`}
                      >
                        {comment.avatar} {comment.character}
                      </span>
                      <span className="text-[10px] font-bold uppercase text-gray-400">
                        {comment.role}
                      </span>
                    </div>
                    <p
                      className={`text-sm italic ${
                        isRealityRevealed ? 'text-green-600' : 'text-gray-600'
                      }`}
                    >
                      “{comment.quote}”
                    </p>
                  </div>
                ))
              ) : (
                <div
                  className={`p-4 rounded-lg border text-sm ${
                    isRealityRevealed
                      ? 'bg-green-950/10 border-green-900 text-green-700'
                      : 'bg-white border-gray-200 text-gray-500'
                  }`}
                >
                  The newsroom cast is suspiciously quiet about this one.
                </div>
              )}
            </div>

            {/* Appliance Commentary Corner */}
            <div
              className={`p-4 rounded-lg border-2 ${
                isRealityRevealed
                  ? 'border-green-800 bg-green-950/30'
                  : 'border-gray-300 bg-gray-100'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <Bot
                  className={`w-5 h-5 ${isRealityRevealed ? 'text-green-500' : 'text-gray-600'}`}
                />
                <span
                  className={`text-xs font-black uppercase ${
                    isRealityRevealed ? 'text-green-600' : 'text-gray-500'
                  }`}
                >
                  Appliance Commentary
                </span>
              </div>

              <div
                className={`text-sm italic mb-2 ${
                  isRealityRevealed ? 'text-green-400' : 'text-gray-700'
                }`}
              >
                “{applianceComment?.comment || 'The appliances are watching. Always watching.'}”
              </div>

              <div className={`text-xs ${isRealityRevealed ? 'text-green-700' : 'text-gray-500'}`}>
                — {applianceComment?.appliance || applianceCharacter || 'The Appliance Collective'}
              </div>
            </div>

            {/* Story Connections / Canon Callbacks */}
            <div
              className={`p-4 rounded-lg border ${
                isRealityRevealed
                  ? 'border-green-900 bg-green-950/20'
                  : 'border-gray-200 bg-white'
              }`}
            >
              <h4
                className={`text-xs font-black uppercase tracking-widest mb-3 flex items-center gap-1.5 ${
                  isRealityRevealed ? 'text-green-700' : 'text-gray-500'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                Continuity Threads
              </h4>
              <div className="space-y-2 text-xs">
                {callbacks.length > 0
                  ? callbacks.map((cb) => (
                      <div
                        key={cb}
                        className={`flex items-center gap-2 ${
                          isRealityRevealed ? 'text-green-500' : 'text-gray-700'
                        }`}
                      >
                        <div className={`w-2 h-2 rounded-full shrink-0 ${colors.badge}`} />
                        <span>Callback: {cb}</span>
                      </div>
                    ))
                  : fallbackThreads.map((t) => (
                      <div
                        key={t.id}
                        className={`flex items-center gap-2 ${
                          isRealityRevealed ? 'text-green-500' : 'text-gray-600'
                        }`}
                      >
                        <div className="w-2 h-2 rounded-full shrink-0 bg-gray-400" />
                        <span>{t.title}</span>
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
