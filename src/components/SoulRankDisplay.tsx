import { useState, useEffect } from 'react';
import { 
  getSoulStats, 
  getRankProgressPercent,
  formatXp
} from '@/lib/soul-rank';
import { Award } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SoulRankDisplayProps {
  compact?: boolean;
  showActions?: boolean;
}

export function SoulRankDisplay({ compact = false, showActions = false }: SoulRankDisplayProps) {
  const [stats, setStats] = useState(getSoulStats());
  const [isExpanded, setIsExpanded] = useState(false);
  const progress = getRankProgressPercent(stats.xp);

  // Refresh stats periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setStats(getSoulStats());
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  if (compact) {
    return (
      <div className="flex items-center gap-2 bg-black/50 border border-gray-700 rounded-full px-3 py-1.5">
        <span className="text-lg">{stats.rank.avatar}</span>
        <div className="flex flex-col">
          <span className={`text-xs font-bold ${stats.rank.color}`}>
            {stats.rank.title}
          </span>
          <span className="text-[10px] text-gray-400">
            {formatXp(stats.xp)} XP
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-gray-900 to-black border border-gray-700 rounded-xl p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-full bg-gray-800 flex items-center justify-center text-2xl border-2 ${stats.rank.color.replace('text-', 'border-')}`}>
            {stats.rank.avatar}
          </div>
          <div>
            <h3 className={`text-lg font-bold ${stats.rank.color}`}>
              {stats.rank.title}
            </h3>
            <p className="text-xs text-gray-400">
              {formatXp(stats.xp)} XP • {stats.streakDays} day streak 🔥
            </p>
          </div>
        </div>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-gray-400 hover:text-white transition-colors"
        >
          {isExpanded ? '−' : '+'}
        </button>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>Progress to next rank</span>
          <span>{progress}%</span>
        </div>
        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
          <motion.div 
            className={`h-full rounded-full ${stats.rank.color.replace('text-', 'bg-')}`}
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
        {stats.rank.xpToNext > 0 && (
          <p className="text-xs text-gray-500 mt-1">
            {formatXp(stats.rank.xpToNext)} XP to next rank
          </p>
        )}
      </div>

      {/* Perks */}
      <div className="mb-4">
        <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Current Perks</h4>
        <ul className="space-y-1">
          {stats.rank.perks.map((perk, i) => (
            <li key={i} className="flex items-center gap-2 text-sm text-gray-300">
              <Award className="w-3 h-3 text-yellow-500" />
              {perk}
            </li>
          ))}
        </ul>
      </div>

      {/* Description */}
      <p className="text-sm text-gray-400 italic mb-4">
        "{stats.rank.description}"
      </p>

      {/* Expanded: Action Stats */}
      <AnimatePresence>
        {isExpanded && showActions && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="border-t border-gray-800 pt-4 mt-4">
              <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">Activity Stats</h4>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(stats.actions).map(([action, count]) => (
                  <div key={action} className="bg-gray-800/50 rounded p-2">
                    <div className="text-xs text-gray-500 capitalize">
                      {action.replace(/_/g, ' ')}
                    </div>
                    <div className="text-lg font-bold text-white">{count}</div>
                  </div>
                ))}
                {Object.keys(stats.actions).length === 0 && (
                  <p className="text-sm text-gray-500 col-span-2 text-center py-4">
                    No activity yet. Start reading to earn XP!
                  </p>
                )}
              </div>

              {/* Achievements */}
              {stats.achievements.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Achievements</h4>
                  <div className="flex flex-wrap gap-2">
                    {stats.achievements.map((achievement) => (
                      <span 
                        key={achievement}
                        className="bg-yellow-500/20 text-yellow-400 text-xs px-2 py-1 rounded-full border border-yellow-500/30"
                      >
                        {achievement}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// XP Notification component
export function XpNotification({ 
  amount, 
  reason, 
  onComplete 
}: { 
  amount: number; 
  reason: string; 
  onComplete: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 3000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20 }}
      className="hidden md:block fixed bottom-32 right-4 z-50 bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-3 rounded-lg shadow-xl border border-white/20"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-xl">
          ✨
        </div>
        <div>
          <div className="font-bold text-lg">+{amount} XP</div>
          <div className="text-sm text-white/80">{reason}</div>
        </div>
      </div>
    </motion.div>
  );
}

// Rank up celebration
export function RankUpCelebration({ 
  newRank, 
  onComplete 
}: { 
  newRank: { title: string; avatar: string; color: string };
  onComplete: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 5000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80"
    >
      <motion.div
        initial={{ scale: 0.5, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', damping: 10 }}
        className="bg-gradient-to-br from-gray-900 to-black border-2 border-yellow-500 rounded-2xl p-8 text-center max-w-md mx-4"
      >
        <motion.div
          animate={{ rotate: [0, -10, 10, 0] }}
          transition={{ repeat: Infinity, duration: 0.5 }}
          className="text-6xl mb-4"
        >
          {newRank.avatar}
        </motion.div>
        <h2 className="text-2xl font-bold text-yellow-400 mb-2">RANK UP!</h2>
        <p className={`text-xl font-bold ${newRank.color} mb-4`}>
          {newRank.title}
        </p>
        <p className="text-gray-400 text-sm">
          The system has recognized your dedication. New perks unlocked!
        </p>
        <button
          onClick={onComplete}
          className="mt-6 bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-6 py-2 rounded-full transition-colors"
        >
          Continue
        </button>
      </motion.div>
    </motion.div>
  );
}
