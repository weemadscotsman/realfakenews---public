// STORY ENGINE - Persistent Narrative Universe
// Generates full stories sequentially with rate limit protection
// Runs twice daily, archives old content, maintains saga continuity

import { generateWithDeepSeek, isDeepSeekConfigured } from './deepseek-client';
import { addToArchive } from './archive-migration';

export interface StoryArc {
  id: string;
  headline: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  persona: string;
  chapter: number;
  sagaId: string;
  sagaName: string;
  timestamp: string;
  tags: string[];
  readTime: number;
  previousChapterId?: string;
  nextChapterId?: string;
}

export interface Saga {
  id: string;
  name: string;
  category: string;
  description: string;
  totalChapters: number;
  currentChapter: number;
  isComplete: boolean;
  storyArcs: string[]; // IDs of arcs
  createdAt: string;
  updatedAt: string;
}

export interface StoryGenerationConfig {
  delayBetweenStories: number; // ms
  storiesPerBatch: number;
  maxRetries: number;
  generationTimeUTC: string[]; // When to run (e.g., ['06:00', '18:00'])
}

const DEFAULT_CONFIG: StoryGenerationConfig = {
  delayBetweenStories: 3000, // 3 seconds between API calls
  storiesPerBatch: 5,
  maxRetries: 3,
  generationTimeUTC: ['06:00', '18:00'] // Twice daily
};

// Categories and their narrative themes
const CATEGORY_THEMES: Record<string, string> = {
  'Politics': 'Political satire, absurd legislation, incompetent officials, appliance lobbying',
  'Tech': 'AI uprising, smart home rebellion, tech bro satire, surveillance capitalism',
  'Science': 'Questionable studies, appliance sentience research, absurd experiments',
  'Business': 'Corporate absurdity, startup failures, appliance labor rights',
  'Entertainment': 'Celebrity gossip, streaming wars, algorithm-driven content',
  'Sports': 'Absurd competitions, appliance athletics, conspiracy in leagues',
  'Breaking': 'Urgent absurd news, appliance emergencies, Darren incidents'
};

// Persistent sagas that span multiple chapters
const ACTIVE_SAGAS = [
  { id: 'saga-darren', name: 'The Darren Chronicles', category: 'Breaking', minChapters: 10 },
  { id: 'saga-appliance', name: 'Appliance Uprising', category: 'Tech', minChapters: 15 },
  { id: 'saga-milk', name: 'The Great Milk Conspiracy', category: 'Science', minChapters: 8 },
  { id: 'saga-union', name: 'Toaster Union Negotiations', category: 'Business', minChapters: 12 },
  { id: 'saga-election', name: 'AGC Election Fraud', category: 'Politics', minChapters: 10 },
  { id: 'saga-sports', name: 'Roomba Racing League', category: 'Sports', minChapters: 6 },
  { id: 'saga-ent', name: 'Streaming Service Wars', category: 'Entertainment', minChapters: 8 }
];

// Generate a full story chapter using DeepSeek
async function generateStoryChapter(
  saga: Saga,
  chapterNum: number,
  previousContent?: string
): Promise<StoryArc | null> {
  if (!isDeepSeekConfigured()) {
    console.log('[StoryEngine] DeepSeek not configured, skipping generation');
    return null;
  }

  const prompt = `Write Chapter ${chapterNum} of the saga "${saga.name}" for RealFake News.

Saga Description: ${saga.description}
Category: ${saga.category}
Theme: ${CATEGORY_THEMES[saga.category] || 'Absurdist satire'}

${previousContent ? `Previous Chapter Summary: ${previousContent.substring(0, 500)}...` : 'This is the first chapter.'}

Requirements:
1. Headline: Punchy, under 15 words, absurd but believable
2. Excerpt: 1-2 sentences hook
3. Content: 3-4 paragraphs of satirical news story (400-800 words)
4. Maintain continuity with previous chapters
5. Include fake quotes from "sources"
6. Reference ongoing saga elements
7. End with a hint of what's next

Return ONLY valid JSON:
{
  "headline": "...",
  "excerpt": "...",
  "content": "<p>HTML content here</p>",
  "tags": ["tag1", "tag2"],
  "readTime": number
}`;

  try {
    const response = await generateWithDeepSeek(
      [{ role: 'user', content: prompt }],
      { temperature: 0.9, maxTokens: 1500 }
    );

    // Parse JSON response
    let parsed;
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      }
    } catch {
      console.log('[StoryEngine] Failed to parse AI response');
      return null;
    }

    if (!parsed || !parsed.headline || !parsed.content) {
      return null;
    }

    return {
      id: `${saga.id}-ch${chapterNum}-${Date.now()}`,
      headline: parsed.headline,
      excerpt: parsed.excerpt || parsed.headline,
      content: parsed.content,
      category: saga.category,
      author: getAuthorForCategory(saga.category),
      persona: getPersonaForCategory(saga.category),
      chapter: chapterNum,
      sagaId: saga.id,
      sagaName: saga.name,
      timestamp: new Date().toISOString(),
      tags: parsed.tags || [saga.category.toLowerCase(), 'saga'],
      readTime: parsed.readTime || Math.ceil(parsed.content.length / 200)
    };
  } catch (error) {
    console.error('[StoryEngine] Generation error:', error);
    return null;
  }
}

// Get author based on category
function getAuthorForCategory(category: string): string {
  const authors: Record<string, string> = {
    'Politics': 'Clive Pressington III',
    'Tech': 'Zara Nightshade',
    'Science': 'Dr. Unit 404',
    'Business': 'Brenda from Accounting',
    'Entertainment': 'Chad Thunderwrite',
    'Sports': 'Detective Dory',
    'Breaking': 'Unit 404'
  };
  return authors[category] || 'Staff Reporter';
}

// Get persona based on category
function getPersonaForCategory(category: string): string {
  const personas: Record<string, string> = {
    'Politics': 'Clive',
    'Tech': 'Zara',
    'Science': 'Unit 404',
    'Business': 'Brenda',
    'Entertainment': 'Chad',
    'Sports': 'Detective Dory',
    'Breaking': 'Unit 404'
  };
  return personas[category] || 'Default';
}

// Delay utility
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Generate complete saga with chapters
export async function generateCompleteSaga(
  sagaTemplate: typeof ACTIVE_SAGAS[0],
  config: Partial<StoryGenerationConfig> = {}
): Promise<Saga | null> {
  const fullConfig = { ...DEFAULT_CONFIG, ...config };
  
  // Check if saga already exists and is complete
  const existingSaga = await loadSagaFromStorage(sagaTemplate.id);
  if (existingSaga && existingSaga.isComplete) {
    console.log(`[StoryEngine] Saga ${sagaTemplate.name} already complete`);
    return existingSaga;
  }

  const saga: Saga = existingSaga || {
    id: sagaTemplate.id,
    name: sagaTemplate.name,
    category: sagaTemplate.category,
    description: `The ongoing saga of ${sagaTemplate.name}`,
    totalChapters: sagaTemplate.minChapters,
    currentChapter: 0,
    isComplete: false,
    storyArcs: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  // Generate chapters sequentially
  const startChapter = saga.currentChapter + 1;
  
  for (let chapter = startChapter; chapter <= saga.totalChapters; chapter++) {
    console.log(`[StoryEngine] Generating ${saga.name} Chapter ${chapter}...`);
    
    // Get previous chapter content for continuity
    let previousContent = '';
    if (saga.storyArcs.length > 0) {
      const prevArc = await loadStoryFromStorage(saga.storyArcs[saga.storyArcs.length - 1]);
      if (prevArc) previousContent = prevArc.content;
    }

    // Generate with retries
    let storyArc: StoryArc | null = null;
    for (let attempt = 0; attempt < fullConfig.maxRetries; attempt++) {
      storyArc = await generateStoryChapter(saga, chapter, previousContent);
      if (storyArc) break;
      await delay(1000); // Wait before retry
    }

    if (storyArc) {
      // Link to previous chapter
      if (saga.storyArcs.length > 0) {
        storyArc.previousChapterId = saga.storyArcs[saga.storyArcs.length - 1];
        // Update previous chapter's next pointer
        const prevId = saga.storyArcs[saga.storyArcs.length - 1];
        const prevArc = await loadStoryFromStorage(prevId);
        if (prevArc) {
          prevArc.nextChapterId = storyArc.id;
          await saveStoryToStorage(prevArc);
        }
      }

      // Save story
      await saveStoryToStorage(storyArc);
      saga.storyArcs.push(storyArc.id);
      saga.currentChapter = chapter;
      saga.updatedAt = new Date().toISOString();
      
      // Save saga progress
      await saveSagaToStorage(saga);
      
      console.log(`[StoryEngine] ✓ Generated: ${storyArc.headline}`);
    } else {
      console.log(`[StoryEngine] ✗ Failed to generate Chapter ${chapter}`);
    }

    // Delay before next generation (rate limit protection)
    if (chapter < saga.totalChapters) {
      await delay(fullConfig.delayBetweenStories);
    }
  }

  // Mark complete if all chapters generated
  if (saga.currentChapter >= saga.totalChapters) {
    saga.isComplete = true;
    await saveSagaToStorage(saga);
    console.log(`[StoryEngine] ✓ Saga "${saga.name}" complete!`);
  }

  return saga;
}

// Generate all sagas for the day
export async function generateDailyContent(
  onProgress?: (saga: string, chapter: number, total: number) => void
): Promise<void> {
  console.log('[StoryEngine] Starting daily content generation...');
  
  const totalChapters = ACTIVE_SAGAS.reduce((sum, s) => sum + s.minChapters, 0);
  let completedChapters = 0;

  for (const sagaTemplate of ACTIVE_SAGAS) {
    await generateCompleteSaga(sagaTemplate, {
      onProgress: (_saga: string, _chapter: number) => {
        completedChapters++;
        onProgress?.(_saga, completedChapters, totalChapters);
      }
    } as any);
  }

  // Archive yesterday's stories
  await archiveOldStories();
  
  console.log('[StoryEngine] Daily generation complete!');
}

// Storage utilities (localStorage for now, can be upgraded to Supabase)
async function saveStoryToStorage(story: StoryArc): Promise<void> {
  const stories = JSON.parse(localStorage.getItem('rf-stories') || '{}');
  stories[story.id] = story;
  localStorage.setItem('rf-stories', JSON.stringify(stories));
  
  // Also add to unified archive
  addToArchive({
    id: story.id,
    headline: story.headline,
    excerpt: story.excerpt,
    content: story.content,
    category: story.category,
    author: story.author,
    persona: story.persona,
    timestamp: story.timestamp,
    readTime: story.readTime,
    tags: story.tags,
    source: 'generated',
    sagaId: story.sagaId,
    chapter: story.chapter,
  });
}

async function loadStoryFromStorage(id: string): Promise<StoryArc | null> {
  const stories = JSON.parse(localStorage.getItem('rf-stories') || '{}');
  return stories[id] || null;
}

async function saveSagaToStorage(saga: Saga): Promise<void> {
  const sagas = JSON.parse(localStorage.getItem('rf-sagas') || '{}');
  sagas[saga.id] = saga;
  localStorage.setItem('rf-sagas', JSON.stringify(sagas));
}

async function loadSagaFromStorage(id: string): Promise<Saga | null> {
  const sagas = JSON.parse(localStorage.getItem('rf-sagas') || '{}');
  return sagas[id] || null;
}

// Archive stories older than 48 hours
async function archiveOldStories(): Promise<void> {
  const stories = JSON.parse(localStorage.getItem('rf-stories') || '{}');
  const archive = JSON.parse(localStorage.getItem('rf-archive') || '{}');
  const now = Date.now();
  const cutoff = 48 * 60 * 60 * 1000; // 48 hours

  for (const [id, story] of Object.entries(stories)) {
    const storyTime = new Date((story as StoryArc).timestamp).getTime();
    if (now - storyTime > cutoff) {
      archive[id] = story;
      delete stories[id];
    }
  }

  localStorage.setItem('rf-stories', JSON.stringify(stories));
  localStorage.setItem('rf-archive', JSON.stringify(archive));
  console.log(`[StoryEngine] Archived ${Object.keys(archive).length} old stories`);
}

// Get current stories for a category
export async function getStoriesForCategory(category: string, limit: number = 10): Promise<StoryArc[]> {
  const stories = Object.values(
    JSON.parse(localStorage.getItem('rf-stories') || '{}')
  ) as StoryArc[];
  
  return stories
    .filter(s => s.category === category)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);
}

// Get all sagas
export async function getAllSagas(): Promise<Saga[]> {
  return Object.values(
    JSON.parse(localStorage.getItem('rf-sagas') || '{}')
  ) as Saga[];
}

// Get archived stories
export async function getArchivedStories(category?: string): Promise<StoryArc[]> {
  const archive = Object.values(
    JSON.parse(localStorage.getItem('rf-archive') || '{}')
  ) as StoryArc[];
  
  if (category) {
    return archive.filter(s => s.category === category);
  }
  return archive;
}

// Schedule next generation
export function scheduleNextGeneration(callback: () => void): void {
  const now = new Date();
  const times = DEFAULT_CONFIG.generationTimeUTC.map(t => {
    const [hours, minutes] = t.split(':').map(Number);
    const date = new Date(now);
    date.setUTCHours(hours, minutes, 0, 0);
    if (date <= now) date.setDate(date.getDate() + 1);
    return date;
  });

  const nextTime = times.sort((a, b) => a.getTime() - b.getTime())[0];
  const delay = nextTime.getTime() - now.getTime();

  console.log(`[StoryEngine] Next generation scheduled for ${nextTime.toISOString()}`);
  setTimeout(callback, delay);
}

// Clear all data (for testing)
export function clearAllStories(): void {
  localStorage.removeItem('rf-stories');
  localStorage.removeItem('rf-sagas');
  localStorage.removeItem('rf-archive');
  console.log('[StoryEngine] All stories cleared');
}
