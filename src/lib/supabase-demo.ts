// Demo mode - works without real Supabase backend
import type { User, TeaDrop, DailyChallenge, RoastBattle, StoryArc, Achievement } from '@/types';

// Demo user
const demoUser: User = {
  id: 'demo-user-123',
  email: 'demo@realfakenews.com',
  username: 'DemoUser',
  avatar_url: undefined,
  is_subscribed: false,
  subscription_tier: 'free',
  referral_code: 'demo123',
  xp: 1250,
  level: 3,
  title: 'Gossip Guru',
  streak_days: 5,
  last_login_at: new Date().toISOString(),
  roast_tokens: 12,
  tea_drops_count: 8,
  story_arc_count: 2,
  battle_wins: 3,
  battle_losses: 1,
  followers_count: 47,
  following_count: 12,
  created_at: new Date().toISOString(),
};

// Demo tea drops
const demoTeaDrops: TeaDrop[] = [
  {
    id: '1',
    user_id: 'user1',
    headline: "Aliens Land in Ohio, Immediately Ask to Speak to Manager",
    roast: "Oh honey, 'aliens in Ohio'? That's the best you could do? @sarah_j thinks she's being quirky referencing Ohio like it's some mysterious wasteland. Newsflash: the only thing landing in Ohio is your career prospects after posting this.",
    roast_intensity: 'spicy',
    roast_style: 'default',
    likes: 47,
    comments_count: 12,
    shares_count: 8,
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    username: 'sarah_j',
    user_level: 5,
  },
  {
    id: '2',
    user_id: 'user2',
    headline: "Study Finds Coffee Drinkers Live Longer, Smugness Confirmed",
    roast: "@coffee_dad really thought he did something here. 'Coffee drinkers live longer' - yeah, because they're too jittery to die. This headline screams 'I peaked at my barista job in 2014.'",
    roast_intensity: 'nuclear',
    roast_style: 'corporate',
    likes: 128,
    comments_count: 34,
    shares_count: 22,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    username: 'coffee_dad',
    user_level: 8,
  },
  {
    id: '3',
    user_id: 'user3',
    headline: "Local Cat Elected Mayor, Promises More Naps",
    roast: "Aww, @kittylover99 thinks cat content is still peak comedy in 2024. Adorable. The only thing napping here is your creativity.",
    roast_intensity: 'mild',
    roast_style: 'default',
    likes: 23,
    comments_count: 5,
    shares_count: 3,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    username: 'kittylover99',
    user_level: 2,
  },
  {
    id: '4',
    user_id: 'user4',
    headline: "CEO Announces 'We're Like a Family' Before Firing Everyone",
    roast: "The only family that fires you is a toxic one, and @ChaosAgent just described every startup ever. This headline hits different when you've been 'family-ed' into working weekends.",
    roast_intensity: 'spicy',
    roast_style: 'boomer',
    likes: 89,
    comments_count: 21,
    shares_count: 15,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
    username: 'ChaosAgent',
    user_level: 12,
  },
  {
    id: '5',
    user_id: 'user5',
    headline: "Scientists Discover Water is Wet, World Shocked",
    roast: "Groundbreaking research from @science_dad confirms what toddlers have known for centuries. Next up: study finds fire is hot and gravity makes things fall down.",
    roast_intensity: 'mild',
    roast_style: 'shakespeare',
    likes: 156,
    comments_count: 42,
    shares_count: 31,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    username: 'science_dad',
    user_level: 7,
  },
  {
    id: '6',
    user_id: 'user6',
    headline: "Influencer Discovers Poverty, Calls it 'Aesthetic'",
    roast: "@influencer_girl just discovered that poor people exist and she's making it her entire personality. The aesthetic is called 'privilege' and you've been wearing it your whole life.",
    roast_intensity: 'nuclear',
    roast_style: 'genz',
    likes: 234,
    comments_count: 67,
    shares_count: 45,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    username: 'influencer_girl',
    user_level: 15,
  },
];

// Demo daily challenge
const demoChallenge: DailyChallenge = {
  id: 'challenge-1',
  date: new Date().toISOString().split('T')[0],
  theme: 'Corporate Nonsense',
  description: 'Roast the most absurd corporate jargon or business speak',
  example_headlines: [
    'Company Announces "Synergistic Paradigm Shift" in Coffee Machine Policy',
    'CEO Declares "We\'re Like a Family" Before Layoffs',
    'Startup Raises $50M to Disrupt the Concept of Sitting',
  ],
  prize_tokens: 100,
  participants_count: 47,
  is_active: true,
};

// Demo battles
const demoBattles: RoastBattle[] = [
  {
    id: 'battle-1',
    challenger_id: 'user1',
    challenger_username: 'RoastKing420',
    opponent_id: 'user2',
    opponent_username: 'TeaSpiller99',
    status: 'voting',
    challenger_headline: 'Local Man Discovers He\'s Been Wrong About Everything, Still Posts Online',
    challenger_roast: 'Oh honey, discovering you\'ve been wrong is just called Tuesday for the rest of us. @RoastKing420 thinks self-awareness is a personality trait. Sweetie, it\'s the bare minimum.',
    opponent_headline: 'Study Finds People Who Correct Others Have No Friends',
    opponent_roast: '@TeaSpiller99 coming in with the "I\'m not like other correctors" energy. This headline screams "someone corrected me once and I\'ve been traumatized ever since."',
    challenger_votes: 47,
    opponent_votes: 52,
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    expires_at: new Date(Date.now() + 1000 * 60 * 30).toISOString(),
  },
  {
    id: 'battle-2',
    challenger_id: 'user3',
    challenger_username: 'ChaosAgent',
    opponent_id: 'user4',
    opponent_username: 'DramaLlama',
    status: 'active',
    challenger_headline: 'CEO Announces "We\'re Like a Family" Before Firing Everyone',
    challenger_roast: 'The only family that fires you is a toxic one, and @ChaosAgent just described every startup ever.',
    opponent_votes: 0,
    challenger_votes: 0,
    created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    expires_at: new Date(Date.now() + 1000 * 60 * 45).toISOString(),
  },
];

// Demo story arcs
const demoStoryArcs: StoryArc[] = [
  {
    id: 'arc-1',
    user_id: 'user1',
    headline: "MYSTERY SOLVED: Area Man's Lost Keys Found in Obvious Place",
    content: `In a stunning development that has shocked absolutely no one, local resident was reunited with their missing keys after an exhaustive 45-second search of their own pocket.

According to eyewitnesses (their cat), the individual performed a dramatic sweep of the entire house before discovering the keys were exactly where they always keep them.

"I was starting to think I'd need to replace everything," they reportedly said, ignoring the fact that this happens weekly.

The keys could not be reached for comment, as they were busy being inanimate objects.`,
    category: 'Local News',
    read_count: 3427,
    published_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    id: 'arc-2',
    user_id: 'user2',
    headline: "EXCLUSIVE: Internet User's Hot Take Goes Unread by Intended Audience",
    content: `In a tragic case of digital shouting into the void, an impassioned social media post failed to reach its target demographic: people who care.

The 47-tweet thread, which took approximately three hours to compose, addressed issues of vital importance to exactly zero followers who asked.

"I really thought this would change minds," said the author, apparently unaware that algorithmic suppression is just the universe's way of being kind.

Experts suggest the energy might have been better spent on literally anything else.`,
    category: 'Technology',
    read_count: 1892,
    published_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
  {
    id: 'arc-3',
    user_id: 'user3',
    headline: "BREAKING: Person Who Said 'I'll Do It Tomorrow' Still Hasn't Done It",
    content: `A comprehensive investigation has confirmed that tasks postponed until 'tomorrow' remain incomplete indefinitely, sources close to the procrastinator report.

The to-do list, started with genuine optimism in January, now contains 47 items marked 'pending' including 'call dentist,' 'organize closet,' and 'learn Spanish.'

"Tomorrow is going to be a big day," they insisted, echoing a statement first made in 2019.

Psychologists refer to this as 'The Eternal Tuesday' phenomenon.`,
    category: 'Lifestyle',
    read_count: 5621,
    published_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
  },
];

// Demo achievements
const demoAchievements: Achievement[] = [
  { id: '1', user_id: 'demo-user-123', type: 'first_roast', unlocked_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(), claimed: true, reward_tokens: 10 },
  { id: '2', user_id: 'demo-user-123', type: 'roast_streak_7', unlocked_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), claimed: false, reward_tokens: 50 },
];

// Demo leaderboard
const demoLeaderboard: User[] = [
  { ...demoUser, id: '1', username: 'RoastMaster420', level: 25, title: 'Supreme Leader', xp: 25000, tea_drops_count: 847, battle_wins: 156, followers_count: 2341 },
  { ...demoUser, id: '2', username: 'TeaSpiller99', level: 22, title: 'Fake News Legend', xp: 18500, tea_drops_count: 623, battle_wins: 134, followers_count: 1892 },
  { ...demoUser, id: '3', username: 'ChaosAgent', level: 20, title: 'Fake News Legend', xp: 15200, tea_drops_count: 512, battle_wins: 98, followers_count: 1456 },
  { ...demoUser, id: '4', username: 'DramaLlama', level: 18, title: 'Roast Master', xp: 12400, tea_drops_count: 445, battle_wins: 87, followers_count: 1234 },
  { ...demoUser, id: '5', username: 'ViralVillain', level: 17, title: 'Roast Master', xp: 11200, tea_drops_count: 398, battle_wins: 76, followers_count: 987 },
  { ...demoUser, id: '6', username: 'MemeLord2024', level: 15, title: 'Chaos Agent', xp: 9800, tea_drops_count: 356, battle_wins: 65, followers_count: 876 },
  { ...demoUser, id: '7', username: 'ClickBaitKing', level: 14, title: 'Chaos Agent', xp: 8900, tea_drops_count: 312, battle_wins: 54, followers_count: 765 },
  { ...demoUser, id: '8', username: 'SatireSage', level: 13, title: 'Drama Dealer', xp: 8200, tea_drops_count: 287, battle_wins: 48, followers_count: 654 },
  { ...demoUser, id: '9', username: 'TruthBender', level: 12, title: 'Drama Dealer', xp: 7600, tea_drops_count: 245, battle_wins: 42, followers_count: 543 },
  { ...demoUser, id: '10', username: 'GossipGuru', level: 11, title: 'Gossip Guru', xp: 6900, tea_drops_count: 198, battle_wins: 34, followers_count: 432 },
];

// Mock Supabase client
export const supabase = {
  auth: {
    getUser: async () => ({ data: { user: null }, error: null }),
    getSession: async () => ({ data: { session: null }, error: null }),
    signUp: async () => ({ data: { user: demoUser }, error: null }),
    signInWithPassword: async () => ({ data: { user: demoUser }, error: null }),
    signOut: async () => ({ error: null }),
    onAuthStateChange: (_callback: any) => {
      // Demo - no real auth state changes
      return { data: { subscription: { unsubscribe: () => {} } } };
    },
  },
  from: (_table: string) => ({
    select: () => ({
      eq: () => ({
        single: async () => ({ data: null, error: null }),
        order: () => ({
          limit: () => ({
            range: async () => ({ data: [], error: null }),
          }),
        }),
      }),
      order: () => ({
        limit: async () => ({ data: [], error: null }),
        range: async () => ({ data: [], error: null }),
      }),
      limit: async () => ({ data: [], error: null }),
    }),
    insert: () => ({
      select: () => ({
        single: async () => ({ data: null, error: null }),
      }),
    }),
    update: () => ({
      eq: () => ({
        select: () => ({
          single: async () => ({ data: null, error: null }),
        }),
      }),
    }),
    delete: () => ({
      eq: async () => ({ error: null }),
    }),
  }),
  rpc: async (fn: string, _params?: any) => {
    // Mock RPC functions
    if (fn === 'claim_daily_reward') {
      return { 
        data: { tokens: 5, xp: 10, streak: 6 }, 
        error: null 
      };
    }
    if (fn === 'spend_tokens') {
      return { data: true, error: null };
    }
    if (fn === 'add_tokens') {
      return { data: null, error: null };
    }
    if (fn === 'add_xp') {
      return { data: { leveled_up: false }, error: null };
    }
    return { data: null, error: null };
  },
  channel: () => ({
    on: () => ({ subscribe: () => {} }),
  }),
};

// Export demo data and functions
export const getCurrentUser = async (): Promise<User | null> => {
  // Return demo user for demo mode
  return demoUser;
};

export const signUp = async (email: string, _password: string, username: string) => {
  console.log('Demo sign up:', { email, username });
  return { data: { user: { ...demoUser, email, username } }, error: null };
};

export const signIn = async (email: string, _password: string) => {
  console.log('Demo sign in:', { email });
  return { data: { user: demoUser }, error: null };
};

export const signOut = async () => {
  console.log('Demo sign out');
  return { error: null };
};

export const getSession = async () => {
  return null;
};

export const createTeaDrop = async (teaDrop: any): Promise<TeaDrop> => {
  const newDrop: TeaDrop = {
    id: Date.now().toString(),
    ...teaDrop,
    likes: 0,
    comments_count: 0,
    shares_count: 0,
    created_at: new Date().toISOString(),
    username: teaDrop.username || demoUser.username,
    user_level: teaDrop.user_level || demoUser.level,
  };
  demoTeaDrops.unshift(newDrop);
  return newDrop;
};

export const getTeaDrops = async (limit = 20): Promise<TeaDrop[]> => {
  return demoTeaDrops.slice(0, limit);
};

export const likeTeaDrop = async (teaDropId: string, _userId: string) => {
  const drop = demoTeaDrops.find(d => d.id === teaDropId);
  if (drop) {
    drop.likes += 1;
  }
};

export const getTodayChallenge = async (): Promise<DailyChallenge | null> => {
  return demoChallenge;
};

export const getChallengeEntries = async (_challengeId: string): Promise<TeaDrop[]> => {
  return demoTeaDrops.filter(d => d.is_challenge_entry);
};

export const getActiveBattles = async (): Promise<RoastBattle[]> => {
  return demoBattles;
};

export const getStoryArcs = async (_userId?: string, limit = 10): Promise<StoryArc[]> => {
  return demoStoryArcs.slice(0, limit);
};

export const createStoryArc = async (userId: string, headline: string, content: string): Promise<StoryArc> => {
  const newArc: StoryArc = {
    id: Date.now().toString(),
    user_id: userId,
    headline,
    content,
    category: 'Subscriber Story',
    read_count: 0,
    published_at: new Date().toISOString(),
  };
  demoStoryArcs.unshift(newArc);
  return newArc;
};

export const getUserAchievements = async (_userId: string): Promise<Achievement[]> => {
  return demoAchievements;
};

export const claimAchievementReward = async (_achievementId: string, _userId: string) => {
  return;
};

export const getLeaderboard = async (_timeframe?: string, limit = 20): Promise<User[]> => {
  return demoLeaderboard.slice(0, limit);
};

export const spendTokens = async (_userId: string, amount: number, _description: string): Promise<boolean> => {
  const tokens = demoUser.roast_tokens ?? 0;
  if (tokens >= amount) {
    demoUser.roast_tokens = tokens - amount;
    return true;
  }
  return false;
};

export const addTokens = async (_userId: string, amount: number, _type: string, _description: string) => {
  demoUser.roast_tokens = (demoUser.roast_tokens ?? 0) + amount;
};

export const claimDailyReward = async (_userId: string): Promise<{ tokens: number; xp: number; streak: number } | null> => {
  const baseTokens = 3;
  const streakDays = demoUser.streak_days ?? 0;
  const streakBonus = Math.min(streakDays * 0.5, 5);
  const totalTokens = Math.floor(baseTokens + streakBonus);
  
  demoUser.roast_tokens = (demoUser.roast_tokens ?? 0) + totalTokens;
  demoUser.xp = (demoUser.xp ?? 0) + 10;
  demoUser.streak_days = streakDays + 1;
  
  return {
    tokens: totalTokens,
    xp: 10,
    streak: demoUser.streak_days ?? 1,
  };
};

export const addXp = async (_userId: string, amount: number) => {
  const currentXp = demoUser.xp ?? 0;
  const currentLevel = demoUser.level ?? 1;
  demoUser.xp = currentXp + amount;
  // Check for level up
  const newLevel = Math.floor(demoUser.xp / 1000) + 1;
  if (newLevel > currentLevel) {
    demoUser.level = newLevel;
    const titles = ['News Novice', 'Tea Spiller', 'Gossip Guru', 'Drama Dealer', 'Chaos Agent', 'Roast Master', 'Fake News Legend', 'Supreme Leader'];
    demoUser.title = titles[Math.min(newLevel - 1, titles.length - 1)];
    return { leveled_up: true, new_level: newLevel, new_title: demoUser.title };
  }
  return { leveled_up: false };
};

export const getProfile = async (_userId: string): Promise<User | null> => {
  return demoUser;
};

export const updateProfile = async (_userId: string, updates: Partial<User>): Promise<User> => {
  Object.assign(demoUser, updates);
  return demoUser;
};

export const getNotifications = async (_userId: string) => {
  return [];
};

export const markNotificationRead = async (_notificationId: string) => {
  return;
};
