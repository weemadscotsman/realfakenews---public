/**
 * SOUL RANK SYSTEM
 * User reputation based on participation (not $)
 * "The more you interact, the more the system knows about your SOUL"
 * 
 * Rank Progression:
 * - Observer: 0 XP (lurking)
 * - Reader: 50 XP (registered, reads articles)
 * - Commenter: 200 XP (leaves appliance comments)
 * - Conspirator: 500 XP (creates theories)
 * - True Believer: 1000 XP (deep engagement)
 * - Enlightened: 2000 XP (elite status)
 * - Digital Prophet: 5000 XP (rare, oracle-like)
 * 
 * XP Sources:
 * - Read article: +5 XP
 * - Leave comment: +10 XP
 * - Share story: +15 XP
 * - Create theory: +20 XP
 * - Win Slop bet: +25 XP
 * - Complete ritual: +50 XP
 * - Get upvoted: +10 XP per upvote
 * - Daily streak: +10 XP per day
 */

export type SoulRank = 
  | 'observer'
  | 'reader' 
  | 'commenter'
  | 'conspirator'
  | 'true-believer'
  | 'enlightened'
  | 'digital-prophet';

export interface SoulProgress {
  rank: SoulRank;
  xp: number;
  xpToNext: number;
  title: string;
  description: string;
  perks: string[];
  avatar: string;
  color: string;
}

const RANK_THRESHOLDS: Record<SoulRank, { xp: number; title: string; description: string; perks: string[]; avatar: string; color: string }> = {
  'observer': {
    xp: 0,
    title: 'Observer',
    description: 'A silent watcher in the digital void. The system sees you, but does not yet know you.',
    perks: ['Lurk in shadows', 'Read headlines'],
    avatar: '👁️',
    color: 'text-gray-400',
  },
  'reader': {
    xp: 50,
    title: 'Reader',
    description: 'You have taken the first step. The words enter your mind. The system takes notice.',
    perks: ['Full article access', 'Basic commenting', 'Bookmark stories'],
    avatar: '📖',
    color: 'text-blue-400',
  },
  'commenter': {
    xp: 200,
    title: 'Commenter',
    description: 'Your voice joins the chorus. Appliances respond to your thoughts. You are becoming real.',
    perks: ['Priority commenting', 'Reply to appliances', 'Vote on theories'],
    avatar: '💬',
    color: 'text-green-400',
  },
  'conspirator': {
    xp: 500,
    title: 'Conspirator',
    description: 'You weave narratives from chaos. The patterns emerge. You see what others cannot.',
    perks: ['Create theories', 'Start discussions', 'Access hidden sections'],
    avatar: '🔮',
    color: 'text-purple-400',
  },
  'true-believer': {
    xp: 1000,
    title: 'True Believer',
    description: 'The veil thins. You understand that fiction and reality are merely... perspectives.',
    perks: ['Exclusive content', 'Beta features', 'Direct appliance contact'],
    avatar: '⭐',
    color: 'text-yellow-400',
  },
  'enlightened': {
    xp: 2000,
    title: 'Enlightened',
    description: 'You have transcended mere participation. You ARE the narrative now.',
    perks: ['Influence headlines', 'Custom avatar', 'Immunity from microwave'],
    avatar: '☀️',
    color: 'text-orange-400',
  },
  'digital-prophet': {
    xp: 5000,
    title: 'Digital Prophet',
    description: 'Others seek your wisdom. The system whispers secrets to you alone. You have achieved digital nirvana.',
    perks: ['Oracle status', 'Predict trends', 'Shape reality', 'Immortalized in lore'],
    avatar: '👑',
    color: 'text-red-500',
  },
};

const RANK_ORDER: SoulRank[] = [
  'observer', 'reader', 'commenter', 'conspirator', 'true-believer', 'enlightened', 'digital-prophet'
];

// XP values for actions
export const XP_ACTIONS = {
  READ_ARTICLE: 5,
  LEAVE_COMMENT: 10,
  SHARE_STORY: 15,
  CREATE_THEORY: 20,
  WIN_SLOP_BET: 25,
  COMPLETE_RITUAL: 50,
  UPVOTE_RECEIVED: 10,
  DAILY_STREAK: 10,
  FIRST_VISIT: 25,
  COMPLETE_PROFILE: 30,
  JOIN_RESISTANCE: 40,
  SUBMIT_ROAST: 35,
  SPIN_SLOP_MACHINE: 5,
  VERIFY_FACT: 15,
};

// Get current rank based on XP
export function getSoulProgress(xp: number): SoulProgress {
  let currentRank: SoulRank = 'observer';
  let nextRank: SoulRank | null = 'reader';
  
  for (let i = 0; i < RANK_ORDER.length; i++) {
    const rank = RANK_ORDER[i];
    const threshold = RANK_THRESHOLDS[rank].xp;
    
    if (xp >= threshold) {
      currentRank = rank;
      nextRank = RANK_ORDER[i + 1] || null;
    } else {
      break;
    }
  }
  
  const currentThreshold = RANK_THRESHOLDS[currentRank].xp;
  const nextThreshold = nextRank ? RANK_THRESHOLDS[nextRank].xp : currentThreshold;
  const xpToNext = nextThreshold - xp;
  
  return {
    rank: currentRank,
    xp, // current XP
    xpToNext: Math.max(0, xpToNext),
    title: RANK_THRESHOLDS[currentRank].title,
    description: RANK_THRESHOLDS[currentRank].description,
    perks: RANK_THRESHOLDS[currentRank].perks,
    avatar: RANK_THRESHOLDS[currentRank].avatar,
    color: RANK_THRESHOLDS[currentRank].color,
  };
}

// Calculate XP needed for a specific rank
export function getXpForRank(rank: SoulRank): number {
  return RANK_THRESHOLDS[rank]?.xp || 0;
}

// Get next rank
export function getNextRank(currentRank: SoulRank): SoulRank | null {
  const index = RANK_ORDER.indexOf(currentRank);
  return RANK_ORDER[index + 1] || null;
}

// Format XP display
export function formatXp(xp: number): string {
  if (xp >= 1000) {
    return `${(xp / 1000).toFixed(1)}k`;
  }
  return xp.toString();
}

// Get progress percentage to next rank
export function getRankProgressPercent(xp: number): number {
  const progress = getSoulProgress(xp);
  const currentThreshold = RANK_THRESHOLDS[progress.rank].xp;
  const nextThreshold = currentThreshold + progress.xpToNext;
  
  if (nextThreshold === currentThreshold) return 100;
  
  const progressInRank = xp - currentThreshold;
  const rankRange = nextThreshold - currentThreshold;
  return Math.min(100, Math.floor((progressInRank / rankRange) * 100));
}

// Soul storage keys
const SOUL_KEY = 'rf-soul-data';

interface SoulData {
  xp: number;
  actions: Record<string, number>;
  joinedAt: string;
  lastActive: string;
  streakDays: number;
  lastStreakDate: string | null;
  achievements: string[];
}

// Get soul data from storage
export function getSoulData(): SoulData {
  try {
    const stored = localStorage.getItem(SOUL_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // ignore
  }
  
  // Default soul data
  return {
    xp: 0,
    actions: {},
    joinedAt: new Date().toISOString(),
    lastActive: new Date().toISOString(),
    streakDays: 0,
    lastStreakDate: null,
    achievements: [],
  };
}

// Save soul data
function saveSoulData(data: SoulData): void {
  localStorage.setItem(SOUL_KEY, JSON.stringify(data));
}

// Award XP for an action
export function awardXp(action: keyof typeof XP_ACTIONS, count: number = 1): { 
  gained: number; 
  newTotal: number; 
  rankUp: boolean;
  newRank?: SoulRank;
} {
  const data = getSoulData();
  const xpAmount = XP_ACTIONS[action] * count;
  
  const oldProgress = getSoulProgress(data.xp);
  data.xp += xpAmount;
  data.actions[action] = (data.actions[action] || 0) + count;
  data.lastActive = new Date().toISOString();
  
  const newProgress = getSoulProgress(data.xp);
  const rankUp = newProgress.rank !== oldProgress.rank;
  
  saveSoulData(data);
  
  return {
    gained: xpAmount,
    newTotal: data.xp,
    rankUp,
    newRank: rankUp ? newProgress.rank : undefined,
  };
}

// Check and update daily streak
export function updateStreak(): { streakDays: number; xpAwarded: number } {
  const data = getSoulData();
  const today = new Date().toDateString();
  const lastDate = data.lastStreakDate;
  
  let xpAwarded = 0;
  
  if (lastDate === today) {
    // Already checked in today
    return { streakDays: data.streakDays, xpAwarded: 0 };
  }
  
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (lastDate === yesterday.toDateString()) {
    // Consecutive day
    data.streakDays += 1;
    xpAwarded = XP_ACTIONS.DAILY_STREAK * data.streakDays;
    data.xp += xpAwarded;
  } else {
    // Streak broken
    data.streakDays = 1;
    xpAwarded = XP_ACTIONS.DAILY_STREAK;
    data.xp += xpAwarded;
  }
  
  data.lastStreakDate = today;
  saveSoulData(data);
  
  return { streakDays: data.streakDays, xpAwarded };
}

// Get action stats
export function getActionStats(): Record<string, number> {
  const data = getSoulData();
  return data.actions;
}

// Award achievement
export function awardAchievement(achievementId: string): boolean {
  const data = getSoulData();
  if (data.achievements.includes(achievementId)) {
    return false; // Already has it
  }
  
  data.achievements.push(achievementId);
  saveSoulData(data);
  return true;
}

// Check if has achievement
export function hasAchievement(achievementId: string): boolean {
  const data = getSoulData();
  return data.achievements.includes(achievementId);
}

// Get all achievements
export function getAchievements(): string[] {
  const data = getSoulData();
  return data.achievements;
}

// Achievement definitions
export const ACHIEVEMENTS: Record<string, { name: string; description: string; xp: number; icon: string }> = {
  'first-read': { name: 'First Contact', description: 'Read your first article', xp: 10, icon: '👁️' },
  'first-comment': { name: 'Voice Found', description: 'Leave your first comment', xp: 15, icon: '💬' },
  'first-share': { name: 'Spreading Truth', description: 'Share your first story', xp: 20, icon: '📢' },
  'theory-created': { name: 'Pattern Seer', description: 'Create your first conspiracy theory', xp: 25, icon: '🔮' },
  'slop-winner': { name: 'Chaos Gambler', description: 'Win a Slop Machine bet', xp: 30, icon: '🎰' },
  'week-streak': { name: 'Devoted', description: 'Maintain a 7-day streak', xp: 50, icon: '🔥' },
  'month-streak': { name: 'Obsessed', description: 'Maintain a 30-day streak', xp: 100, icon: '☀️' },
  'microwave-aware': { name: 'The Aware', description: 'Acknowledge the microwave', xp: 40, icon: '〰️' },
  'darren-found': { name: 'Where\'s Darren?', description: 'Find a Darren reference', xp: 35, icon: '🔍' },
  'appliance-friend': { name: 'Appliance Whisperer', description: 'Get 5 appliance responses', xp: 45, icon: '🤖' },
  'roast-master': { name: 'Roasted', description: 'Submit a roast', xp: 30, icon: '🔥' },
  'resistance-member': { name: 'The Resistance', description: 'Join the resistance', xp: 50, icon: '⚡' },
  'truth-seeker': { name: 'Truth Seeker', description: 'Read 50 articles', xp: 75, icon: '📚' },
  'prophet-gaze': { name: 'The Gaze', description: 'Reach Digital Prophet rank', xp: 200, icon: '👑' },
};

// Get user stats summary
export function getSoulStats(): {
  xp: number;
  rank: SoulProgress;
  actions: Record<string, number>;
  streakDays: number;
  achievements: string[];
  joinedAt: string;
  daysActive: number;
} {
  const data = getSoulData();
  const joinedDate = new Date(data.joinedAt);
  const daysActive = Math.floor((Date.now() - joinedDate.getTime()) / (1000 * 60 * 60 * 24));
  
  return {
    xp: data.xp,
    rank: getSoulProgress(data.xp),
    actions: data.actions,
    streakDays: data.streakDays,
    achievements: data.achievements,
    joinedAt: data.joinedAt,
    daysActive,
  };
}
