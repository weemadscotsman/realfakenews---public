import { useEffect, useRef, useCallback, useState } from 'react';
import {
  generateDailyContent,
  getStoriesForCategory,
  getAllSagas,
  getArchivedStories,
  scheduleNextGeneration,
  type StoryArc,
  type Saga
} from '@/lib/storyEngine';

interface UseStoryEngineReturn {
  stories: StoryArc[];
  sagas: Saga[];
  archived: StoryArc[];
  isGenerating: boolean;
  progress: { current: number; total: number; currentSaga: string } | null;
  lastGenerated: string | null;
  generateNow: () => Promise<void>;
  refresh: () => void;
}

export function useStoryEngine(category?: string): UseStoryEngineReturn {
  const [stories, setStories] = useState<StoryArc[]>([]);
  const [sagas, setSagas] = useState<Saga[]>([]);
  const [archived, setArchived] = useState<StoryArc[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; currentSaga: string } | null>(null);
  const [lastGenerated, setLastGenerated] = useState<string | null>(null);
  
  const isRunning = useRef(false);

  // Load current stories
  const loadStories = useCallback(async () => {
    const [currentStories, currentSagas, currentArchived] = await Promise.all([
      getStoriesForCategory(category || 'Breaking', 20),
      getAllSagas(),
      getArchivedStories(category)
    ]);
    
    setStories(currentStories);
    setSagas(currentSagas);
    setArchived(currentArchived);
    
    // Check last generation time
    const lastGen = localStorage.getItem('rf-last-generation');
    if (lastGen) setLastGenerated(lastGen);
  }, [category]);

  // Generate content with progress tracking
  const generateNow = useCallback(async () => {
    if (isRunning.current) {
      console.log('[useStoryEngine] Generation already in progress');
      return;
    }

    isRunning.current = true;
    setIsGenerating(true);
    setProgress({ current: 0, total: 70, currentSaga: 'Starting...' }); // ~70 chapters total

    try {
      await generateDailyContent((saga, current, total) => {
        setProgress({ current, total, currentSaga: saga });
      });

      const now = new Date().toISOString();
      localStorage.setItem('rf-last-generation', now);
      setLastGenerated(now);
      
      // Reload stories
      await loadStories();
      
      console.log('[useStoryEngine] Generation complete!');
    } catch (error) {
      console.error('[useStoryEngine] Generation failed:', error);
    } finally {
      isRunning.current = false;
      setIsGenerating(false);
      setProgress(null);
    }
  }, [loadStories]);

  // Schedule automatic generation
  useEffect(() => {
    loadStories();

    // Check if we need to generate (first load or missed schedule)
    const lastGen = localStorage.getItem('rf-last-generation');
    const now = new Date();
    const needsGeneration = !lastGen || (
      now.getTime() - new Date(lastGen).getTime() > 12 * 60 * 60 * 1000 // 12 hours
    );

    if (needsGeneration && !isRunning.current) {
      console.log('[useStoryEngine] Starting scheduled generation...');
      generateNow();
    }

    // Schedule next run
    scheduleNextGeneration(() => {
      if (!isRunning.current) {
        generateNow();
      }
    });
  }, [generateNow, loadStories]);

  return {
    stories,
    sagas,
    archived,
    isGenerating,
    progress,
    lastGenerated,
    generateNow,
    refresh: loadStories
  };
}

export default useStoryEngine;
