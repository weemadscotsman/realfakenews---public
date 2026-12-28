export interface TeaCircleComment {
  character: string;
  avatar: string;
  role: string;
  stance: 'pro' | 'anti' | 'chaos';
  quote: string;
}

export interface ApplianceComment {
  appliance: string;
  avatar: string;
  comment: string;
}

export interface PublishedStory {
  id: string;
  slug: string;
  section: string;
  category: string;
  headline: string;
  subheadline?: string;
  excerpt: string;
  content: string;
  reporter: string;
  reporterAvatar: string;
  reporterRole?: string;
  readTime: number;
  image?: string;
  originalHeadline?: string;
  originalSource?: string;
  safetyLevel: string;
  modelUsed: string;
  providerUsed: string;
  callbacks: string[];
  teaCircleComments: TeaCircleComment[];
  applianceComments: ApplianceComment[];
  timestamp: string;
}

export interface CastDebate {
  id: string;
  topic: string;
  participants: Array<{
    character: string;
    avatar: string;
    line: string;
  }>;
  verdict: string;
}

export interface GitGossItem {
  id: string;
  bucket: 'eddie-repo' | 'trending-oss';
  verifiedFact: {
    repoFullName: string;
    htmlUrl: string;
    description: string;
    language: string;
    stars: number;
    license: string;
    pushedAt: string;
    latestReleaseTag: string | null;
    latestReleaseName: string | null;
    latestReleaseUrl: string | null;
    isVerifiedRelease: boolean;
    activitySummary: string;
  };
  satire: {
    headline: string;
    roast: string;
    anchor: string;
    anchorAvatar: string;
    castReactions: Array<{ character: string; avatar: string; line: string }>;
    disclaimer: string;
  };
}

export interface BroadcastBeat {
  startSec: number;
  endSec: number;
  phase: 'BREAKING' | 'STORY' | 'CHAOS' | 'WRAP';
  banner: string;
  caption: string;
  spoken: string;
  visualMood: 'alert' | 'studio' | 'interrupt' | 'promo';
}

export interface LiveNewsClip {
  id: string;
  generatedAt: string;
  durationSec: 20;
  source: 'live-nim' | 'cached-nim' | 'edition-fallback';
  category: string;
  headline: string;
  anchor: string;
  anchorAvatar: string;
  anchorRole: string;
  voiceProfile: { lang: 'en-GB' | 'en-US'; pitch: number; rate: number };
  beats: BroadcastBeat[];
  castInterrupt: { character: string; avatar: string; line: string };
  tickerLine: string;
  promo: {
    promoId: string;
    name: string;
    badge: string;
    pitch: string;
    ctaText: string;
    clickUrl: string;
    disclosure: string;
  };
  modelUsed: string;
  safetyChecked: true;
}

export interface CanonThread {
  id: string;
  title: string;
  summary: string;
  characters: string[];
  startedAt: string;
  lastReferencedAt: string;
  escalationCount: number;
  status: 'active' | 'resolved';
}

export interface CanonMemory {
  updatedAt: string;
  activeThreads: CanonThread[];
  recurringJokes: string[];
  castRivalries: Array<{
    pair: [string, string];
    feud: string;
    updatedAt: string;
  }>;
  recentEditions: Array<{
    editionId: string;
    editionType: string;
    publishedAt: string;
    topHeadlines: string[];
  }>;
}

export interface SponsoredBreak {
  promoId: string;
  slot: string;
  name: string;
  category: string;
  badge: string;
  tagline: string;
  pitch: string;
  ctaText: string;
  clickUrl: string;
  targetUrl: string;
  disclosure: string;
  placeholderUrl?: boolean;
}

export interface PublishedEdition {
  id: string;
  editionType: 'morning' | 'evening' | 'special';
  publishedAt: string;
  headlineTheme: string;
  editionSummary: string;
  stories: PublishedStory[];
  castDebates: CastDebate[];
  sponsoredInterruptions: SponsoredBreak[];
  gitGoss?: GitGossItem[];
  canonSnapshot: CanonThread[];
  isSeed?: boolean;
  stats: {
    rssSourcesScanned: number;
    modelsUsed: string[];
    providerUsed: string;
    durationMs: number;
    storiesGenerated: number;
    safetyGuardChecked?: boolean;
    safetyGate?: {
      enabled: boolean;
      mode: string;
      checkedStories: number;
      flaggedAndSanitized: number;
      approved?: boolean;
      failClosedBlocked?: boolean;
      model?: string;
      notes?: string[];
    };
  };
}
