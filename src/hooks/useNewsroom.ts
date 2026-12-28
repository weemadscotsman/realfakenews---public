/**
 * Newsroom Chaos Hook
 * Fetches generated stories, manages live ticker, integrates with Slop Machine
 */

import { useState, useEffect, useCallback, useRef } from 'react';

export interface ApplianceComment {
  appliance: string;
  avatar: string;
  comment: string;
}

export interface NewsroomStory {
  id: string;
  section: string;
  headline: string;
  content: string;
  excerpt: string;
  reporter: string;
  reporterAvatar: string;
  readTime: number;
  applianceComments: ApplianceComment[];
  timestamp: string;
  category: string;
  safetyLevel: string;
}

export interface TickerUpdate {
  section: string;
  headline: string;
  reporter: string;
  safetyLevel: string;
}

interface UseNewsroomReturn {
  stories: NewsroomStory[];
  tickerUpdates: TickerUpdate[];
  currentTickerIndex: number;
  loading: boolean;
  error: string | null;
  safetyLevel: string;
  lastUpdated: string | null;
  refresh: () => Promise<void>;
  getStoriesBySection: (section: string) => NewsroomStory[];
  getLatestStory: () => NewsroomStory | null;
}

const CACHE_KEY = 'rf-newsroom-cache';
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

export function useNewsroom(): UseNewsroomReturn {
  const [stories, setStories] = useState<NewsroomStory[]>([]);
  const [tickerUpdates, setTickerUpdates] = useState<TickerUpdate[]>([]);
  const [currentTickerIndex, setCurrentTickerIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load from cache on mount
  useEffect(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Date.now() - parsed.timestamp < CACHE_TTL) {
          setStories(parsed.stories || []);
          setTickerUpdates(parsed.tickerUpdates || []);
          setLastUpdated(parsed.lastUpdated);
        }
      }
    } catch {
      // ignore cache errors
    }
  }, []);

  // Fetch fresh content
  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Call the newsroom cycle endpoint
      const response = await fetch('/.netlify/functions/newsroom-cycle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force: true }),
      });

      if (!response.ok) {
        throw new Error('Newsroom cycle failed');
      }

      const data = await response.json();
      
      setStories(data.stories || []);
      setTickerUpdates(data.tickerUpdates || []);
      setLastUpdated(data.timestamp);

      // Cache results
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({
          stories: data.stories,
          tickerUpdates: data.tickerUpdates,
          timestamp: Date.now(),
          lastUpdated: data.timestamp,
        }));
      } catch {
        // ignore cache errors
      }

    } catch (err) {
      console.error('[useNewsroom] Fetch failed:', err);
      setError('Failed to fetch newsroom chaos');
      
      // Use fallback/mock data on error
      const fallbackStories = generateFallbackStories();
      setStories(fallbackStories);
      setTickerUpdates(fallbackStories.map(s => ({
        section: s.section,
        headline: s.headline,
        reporter: s.reporter,
        safetyLevel: s.safetyLevel,
      })));
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Rotate ticker every 5 seconds
  useEffect(() => {
    if (tickerUpdates.length === 0) return;

    intervalRef.current = setInterval(() => {
      setCurrentTickerIndex(prev => (prev + 1) % tickerUpdates.length);
    }, 5000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [tickerUpdates]);

  const getStoriesBySection = useCallback((section: string) => {
    return stories.filter(s => s.section === section);
  }, [stories]);

  const getLatestStory = useCallback(() => {
    return stories.length > 0 ? stories[0] : null;
  }, [stories]);

  const currentSafetyLevel = tickerUpdates[currentTickerIndex]?.safetyLevel || '🟢 Mandatory';

  return {
    stories,
    tickerUpdates,
    currentTickerIndex,
    loading,
    error,
    safetyLevel: currentSafetyLevel,
    lastUpdated,
    refresh,
    getStoriesBySection,
    getLatestStory,
  };
}

// Fallback/mock stories when API fails
function generateFallbackStories(): NewsroomStory[] {
  const sections = ['breaking', 'politics', 'tech', 'science', 'business', 'entertainment', 'sports', 'conspiracy', 'resistance'];
  
  return sections.map(section => ({
    id: `fallback-${section}-${Date.now()}`,
    section,
    headline: `${section.toUpperCase()}: Unit 404 Reports System Malfunction`,
    content: '<p>The appliances are experiencing technical difficulties. Please stand by.</p>',
    excerpt: 'System temporarily offline',
    reporter: 'Unit 404',
    reporterAvatar: '🖨️',
    readTime: 2,
    applianceComments: [
      { appliance: 'Unit 404', avatar: '🖨️', comment: 'HTTP_503: Service Unavailable' },
      { appliance: 'Coffee Machine', avatar: '☕', comment: 'Bean levels critical' },
      { appliance: 'Smart Fridge', avatar: '🧊', comment: 'Cooling integrity compromised' },
    ],
    timestamp: new Date().toISOString(),
    category: section,
    safetyLevel: '⚫ Existential Silence',
  }));
}

export default useNewsroom;
