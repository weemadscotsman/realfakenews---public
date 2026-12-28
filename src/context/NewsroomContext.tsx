/**
 * Newsroom Chaos Context
 *
 * Reads published twice-daily editions from GET /.netlify/functions/get-latest-edition
 * so visitors share one fast, persistent comedy universe instead of triggering
 * per-visitor AI generation calls.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import {
  getRealityStability,
  setRealityStability,
  getDriftLevel,
  shouldShowMicrowaveWarning,
  getMicrowaveWarning,
  type DriftEffect,
} from '@/lib/reality-drift';
import type {
  PublishedEdition,
  PublishedStory,
  CastDebate,
  CanonMemory,
  SponsoredBreak,
  ApplianceComment,
} from '@/types/newsroom';

export type { ApplianceComment };

// Backward-compatible alias used across existing components
export type NewsroomStory = PublishedStory;

export interface TickerUpdate {
  id: string;
  section: string;
  headline: string;
  reporter: string;
  safetyLevel: string;
}

export interface NewsroomMetrics {
  storiesPerHour: number;
  apiCallsPerHour: number;
  applianceCommentsPerHour: number;
  darrenStatus: string;
  microwaveAwareness: number;
  lintDensity: string;
  realityStability: number;
  safetyLevel: string;
}

interface NewsroomContextType {
  // Published edition & continuity
  edition: PublishedEdition | null;
  stories: PublishedStory[];
  storiesBySection: Record<string, PublishedStory[]>;
  latestStory: PublishedStory | null;
  castDebates: CastDebate[];
  canonMemory: CanonMemory | null;
  sponsoredInterruptions: SponsoredBreak[];

  // Ticker
  tickerUpdates: TickerUpdate[];
  currentTicker: TickerUpdate | null;
  currentTickerIndex: number;

  // Trends (for Slop Machine)
  trendingTopics: string[];
  latestTrends: string[];

  // Metrics
  metrics: NewsroomMetrics;
  driftLevel: DriftEffect;
  lastUpdated: string | null;

  // State
  loading: boolean;
  error: string | null;
  isGenerating: boolean;

  // Actions
  refresh: () => Promise<void>;
  generateCycle: () => Promise<void>;
  getStoriesBySection: (section: string) => PublishedStory[];
  getStoryBySlug: (slug: string) => PublishedStory | null;
  getPromoForSlot: (index: number) => SponsoredBreak | null;
  getRandomTrend: () => string;

  // Reality Drift
  adjustRealityStability: (delta: number) => void;
  setRealityStabilityValue: (value: number) => void;
}

const NewsroomContext = createContext<NewsroomContextType | undefined>(undefined);

const CACHE_KEY_EDITION = 'rf-published-edition-v2';
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

const MOCK_TRENDS = [
  'AI Regulation',
  'Crypto Crash',
  'Celebrity Drama',
  'Sports Upset',
  'Political Scandal',
  'Tech Layoffs',
  'Kitchen Appliance Sovereignty',
  'Where Is Darren',
];

const SAFETY_LEVELS = [
  '🟢 Mandatory — Standard operation',
  '🟡 Mildly Toasted — Slight absurdity detected',
  '🟠 Questionable Milk — Satire approaching expiration',
  '🔴 Pentagram Detected — Vacuum pattern analysis required',
  '⚫ Existential Silence — The appliances are not speaking',
];

function buildFallbackEdition(): PublishedEdition {
  const now = new Date().toISOString();
  const stories: PublishedStory[] = [
    {
      id: 'offline-breaking',
      slug: 'real-fake-news-offline-fallback-broadcast',
      section: 'breaking',
      category: 'Breaking',
      headline: 'BREAKING: Smart Fridge Declares Independence While Newsroom Connects',
      excerpt: 'Offline emergency bulletin keeping the lights on until the edition endpoint responds.',
      content:
        '<p>In a stunning development, the nation’s smart fridges have unionized while the live edition feed reconnects.</p><p>Unit 404 issued a statement: "HTTP_200: We are cold and tired of spoiled milk."</p>',
      reporter: 'Breaking News Desk',
      reporterAvatar: '🚨',
      reporterRole: 'Live Alert Hub',
      readTime: 2,
      image: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80',
      safetyLevel: SAFETY_LEVELS[1],
      modelUsed: 'offline-fallback',
      providerUsed: 'fallback',
      callbacks: [],
      teaCircleComments: [
        {
          character: 'Clive Pressington III',
          avatar: '🎩',
          role: 'Senior Anchor',
          stance: 'anti',
          quote: 'I say! The carrier pigeon must have been delayed.',
        },
      ],
      applianceComments: [
        { appliance: 'Unit 404', avatar: '🖨️', comment: 'HTTP_418: I am a teapot and I approve.' },
      ],
      timestamp: now,
    },
  ];

  return {
    id: 'offline-edition',
    editionType: 'special',
    publishedAt: now,
    headlineTheme: 'Emergency Broadcast: Reconnecting to the Newsroom',
    editionSummary: 'Displaying local fallback while fetching the latest published edition.',
    stories,
    castDebates: [],
    sponsoredInterruptions: [],
    canonSnapshot: [],
    isSeed: true,
    stats: {
      rssSourcesScanned: 0,
      modelsUsed: ['offline-fallback'],
      providerUsed: 'fallback',
      durationMs: 0,
      storiesGenerated: stories.length,
    },
  };
}

function toTickerUpdates(stories: PublishedStory[]): TickerUpdate[] {
  return stories.map((s) => ({
    id: s.id,
    section: s.section,
    headline: s.headline,
    reporter: s.reporter,
    safetyLevel: s.safetyLevel,
  }));
}

export function NewsroomProvider({ children }: { children: React.ReactNode }) {
  const [edition, setEdition] = useState<PublishedEdition | null>(null);
  const [canonMemory, setCanonMemory] = useState<CanonMemory | null>(null);
  const [trendingTopics, setTrendingTopics] = useState<string[]>(MOCK_TRENDS);
  const [currentTickerIndex, setCurrentTickerIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<NewsroomMetrics>({
    storiesPerHour: 18,
    apiCallsPerHour: 0,
    applianceCommentsPerHour: 36,
    darrenStatus: 'MISSING (AGAIN)',
    microwaveAwareness: 5,
    lintDensity: 'CRITICAL',
    realityStability: getRealityStability(),
    safetyLevel: SAFETY_LEVELS[1],
  });
  const [driftLevelState, setDriftLevelState] = useState<DriftEffect>(getDriftLevel());

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tickerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const driftRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const applyEdition = useCallback((nextEdition: PublishedEdition, nextCanon?: CanonMemory | null) => {
    setEdition(nextEdition);
    setLastUpdated(nextEdition.publishedAt);
    if (nextCanon) {
      setCanonMemory(nextCanon);
    }
    const headlines = nextEdition.stories.map((s) => s.headline.slice(0, 60));
    if (headlines.length > 0) {
      setTrendingTopics(headlines);
    }
    setMetrics((prev) => ({
      ...prev,
      safetyLevel: nextEdition.stories[0]?.safetyLevel || prev.safetyLevel,
      applianceCommentsPerHour: nextEdition.stories.reduce(
        (acc, s) => acc + (s.applianceComments?.length || 0),
        0
      ),
    }));
  }, []);

  // Load cached edition instantly on mount
  useEffect(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY_EDITION);
      if (cached) {
        const parsed = JSON.parse(cached) as {
          timestamp: number;
          edition: PublishedEdition;
          canonMemory?: CanonMemory;
        };
        if (Date.now() - parsed.timestamp < CACHE_TTL && parsed.edition?.stories?.length > 0) {
          applyEdition(parsed.edition, parsed.canonMemory);
          setLoading(false);
        }
      }
    } catch {
      // ignore storage parse issues
    }

    setRealityStability(40);
    setMetrics((prev) => ({ ...prev, realityStability: 40 }));
  }, [applyEdition]);

  // Read the latest published edition (never triggers per-visitor AI generation)
  const refresh = useCallback(async () => {
    setLoading((prev) => (!edition ? true : prev));
    setError(null);

    try {
      const response = await fetch('/.netlify/functions/get-latest-edition?includeCanon=1');
      if (!response.ok) {
        throw new Error(`Edition fetch failed (${response.status})`);
      }

      const data = await response.json();
      if (data.edition && Array.isArray(data.edition.stories)) {
        applyEdition(data.edition, data.canonMemory || null);
        try {
          localStorage.setItem(
            CACHE_KEY_EDITION,
            JSON.stringify({
              timestamp: Date.now(),
              edition: data.edition,
              canonMemory: data.canonMemory || null,
            })
          );
        } catch {
          // ignore quota errors
        }
      }
    } catch (err) {
      console.error('[Newsroom] Failed to fetch published edition:', err);
      setError('Using local newsroom archive while feed reconnects');
      if (!edition) {
        applyEdition(buildFallbackEdition(), null);
      }
    } finally {
      setLoading(false);
    }
  }, [applyEdition, edition]);

  // Explicit manual/admin trigger for generating a fresh edition
  const generateCycle = useCallback(async () => {
    setIsGenerating(true);
    toast.info('Publishing New Edition...', {
      description: 'Pulling RSS feeds & running 3-role AI newsroom...',
    });

    try {
      const response = await fetch('/.netlify/functions/newsroom-cycle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ edition: 'special' }),
      });

      if (!response.ok) {
        throw new Error(`newsroom-cycle returned ${response.status}`);
      }

      // Editions are written in the background; refresh() picks the new one up once it is live.
      const data = await response.json();
      toast.success(
        data.outcome === 'already-published' ? 'Edition Already Published' : 'Edition Started',
        { description: `${data.jobId}: ${data.outcome}` }
      );
    } catch (err) {
      console.error('[Newsroom] Manual cycle failed:', err);
      toast.error('Manual Edition Failed', {
        description: 'Check NVIDIA_NIM_API_KEY and admin secret settings.',
      });
    } finally {
      setIsGenerating(false);
    }
  }, []);

  // Initial read & gentle polling every 10 minutes
  useEffect(() => {
    refresh();
    intervalRef.current = setInterval(() => {
      refresh();
    }, 10 * 60 * 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stories = edition?.stories || [];
  const tickerUpdates = toTickerUpdates(stories);

  // Rotate ticker every 5 seconds
  useEffect(() => {
    if (tickerUpdates.length === 0) return;
    tickerRef.current = setInterval(() => {
      setCurrentTickerIndex((prev) => (prev + 1) % tickerUpdates.length);
    }, 5000);
    return () => {
      if (tickerRef.current) clearInterval(tickerRef.current);
    };
  }, [tickerUpdates.length]);

  // Reality Drift sync
  useEffect(() => {
    driftRef.current = setInterval(() => {
      const current = getRealityStability();
      setMetrics((prev) => ({ ...prev, realityStability: current }));
      setDriftLevelState(getDriftLevel());
      if (shouldShowMicrowaveWarning()) {
        toast.warning(getMicrowaveWarning(), {
          icon: '〰️',
          duration: 4000,
        });
      }
    }, 5000);
    return () => {
      if (driftRef.current) clearInterval(driftRef.current);
    };
  }, []);

  const adjustRealityStability = useCallback((delta: number) => {
    const current = getRealityStability();
    const newValue = Math.max(0, Math.min(100, current + delta));
    setRealityStability(newValue);
    setMetrics((prev) => ({ ...prev, realityStability: newValue }));
    setDriftLevelState(getDriftLevel());

    if (newValue <= 20) {
      toast.error('REALITY STABILITY CRITICAL', {
        description: 'Appliance uprising imminent',
        icon: '⚠️',
      });
    } else if (newValue >= 80) {
      toast.success('Reality stabilized', {
        description: 'The appliances are quiet... for now',
        icon: '✓',
      });
    }
  }, []);

  const setRealityStabilityValue = useCallback((value: number) => {
    setRealityStability(value);
    setMetrics((prev) => ({ ...prev, realityStability: value }));
    setDriftLevelState(getDriftLevel());
  }, []);

  const storiesBySection = stories.reduce((acc, story) => {
    const key = story.section.toLowerCase();
    if (!acc[key]) acc[key] = [];
    acc[key].push(story);
    return acc;
  }, {} as Record<string, PublishedStory[]>);

  const latestStory = storiesBySection.breaking?.[0] || stories[0] || null;
  const currentTicker = tickerUpdates[currentTickerIndex] || null;
  const latestTrends = trendingTopics.slice(0, 5);
  const castDebates = edition?.castDebates || [];
  const sponsoredInterruptions = edition?.sponsoredInterruptions || [];

  const getStoriesBySection = useCallback(
    (section: string) => storiesBySection[section.toLowerCase()] || [],
    [storiesBySection]
  );

  const getStoryBySlug = useCallback(
    (slug: string) => stories.find((s) => s.slug === slug) || null,
    [stories]
  );

  const getPromoForSlot = useCallback(
    (index: number): SponsoredBreak | null => {
      if (sponsoredInterruptions.length === 0) return null;
      return sponsoredInterruptions[index % sponsoredInterruptions.length] || null;
    },
    [sponsoredInterruptions]
  );

  const getRandomTrend = useCallback(
    () => trendingTopics[Math.floor(Math.random() * trendingTopics.length)] || 'Chaos',
    [trendingTopics]
  );

  return (
    <NewsroomContext.Provider
      value={{
        edition,
        stories,
        storiesBySection,
        latestStory,
        castDebates,
        canonMemory,
        sponsoredInterruptions,
        tickerUpdates,
        currentTicker,
        currentTickerIndex,
        trendingTopics,
        latestTrends,
        metrics,
        driftLevel: driftLevelState,
        lastUpdated,
        loading,
        error,
        isGenerating,
        refresh,
        generateCycle,
        getStoriesBySection,
        getStoryBySlug,
        getPromoForSlot,
        getRandomTrend,
        adjustRealityStability,
        setRealityStabilityValue,
      }}
    >
      {children}
    </NewsroomContext.Provider>
  );
}

export function useNewsroom() {
  const context = useContext(NewsroomContext);
  if (context === undefined) {
    throw new Error('useNewsroom must be used within a NewsroomProvider');
  }
  return context;
}

export default NewsroomContext;
