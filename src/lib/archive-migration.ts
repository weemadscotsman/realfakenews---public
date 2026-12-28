/**
 * Archive Migration System
 * Imports all existing canonical articles into the story archive
 * Ensures the archive grows over time with daily content
 */

import { CANONICAL_ARTICLES } from '@/data/canonical-articles';

export interface ArchivedStory {
  id: string;
  headline: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  persona: string;
  timestamp: string;
  readTime: number;
  tags: string[];
  source: 'canonical' | 'generated' | 'daily';
  sagaId?: string;
  chapter?: number;
  slug?: string;
  image?: string;
  breaking?: boolean;
  featured?: boolean;
}

export interface ArchiveIndex {
  stories: Record<string, ArchivedStory>;
  sagas: Record<string, {
    id: string;
    name: string;
    category: string;
    description: string;
    storyIds: string[];
    createdAt: string;
    updatedAt: string;
    isComplete: boolean;
  }>;
  lastUpdated: string;
  totalStories: number;
}

const ARCHIVE_KEY = 'rf-archive-v2';
const ARCHIVE_INDEX_KEY = 'rf-archive-index';

// Initialize archive with canonical articles
export function initializeArchive(): void {
  const existing = localStorage.getItem(ARCHIVE_KEY);
  if (existing) {
    console.log('[Archive] Already initialized');
    return;
  }

  console.log('[Archive] Migrating canonical articles...');
  
  const archive: Record<string, ArchivedStory> = {};
  const sagas: Record<string, any> = {};
  
  // Convert canonical articles to archive format
  CANONICAL_ARTICLES.forEach((article: any, index: number) => {
    const id = article.id || article.slug || `canonical-${index}`;
    // Use date if available, otherwise stagger them in the past
    const timestamp = article.date 
      ? new Date(article.date).toISOString()
      : new Date(Date.now() - (index * 24 * 60 * 60 * 1000)).toISOString();
    
    // Determine author/persona based on content
    const author = article.author || getAuthorFromContent(article.content || '');
    const persona = getPersonaFromAuthor(author);
    
    archive[id] = {
      id,
      headline: article.headline,
      excerpt: article.subtitle || article.excerpt || article.headline,
      content: article.content || `<p>${article.headline}</p>`,
      category: article.category || 'general',
      author,
      persona,
      timestamp,
      readTime: article.readTime || Math.ceil((article.content?.length || 1000) / 200),
      tags: article.tags || [article.category || 'general'],
      source: 'canonical',
      slug: article.slug,
      image: article.image,
      breaking: article.breaking,
      featured: article.featured,
    };

    // Group into pseudo-sagas by category
    const sagaId = `saga-${article.category || 'general'}`;
    if (!sagas[sagaId]) {
      sagas[sagaId] = {
        id: sagaId,
        name: `${article.category || 'General'} Chronicles`,
        category: article.category || 'general',
        description: `All ${article.category || 'General'} stories from the archives`,
        storyIds: [],
        createdAt: timestamp,
        updatedAt: timestamp,
        isComplete: false,
      };
    }
    sagas[sagaId].storyIds.push(id);
  });

  // Save to localStorage
  localStorage.setItem(ARCHIVE_KEY, JSON.stringify(archive));
  localStorage.setItem(ARCHIVE_INDEX_KEY, JSON.stringify({
    sagas,
    lastUpdated: new Date().toISOString(),
    totalStories: Object.keys(archive).length,
  }));

  console.log(`[Archive] Migrated ${Object.keys(archive).length} stories into ${Object.keys(sagas).length} sagas`);
}

// Add a new story to the archive (called by daily generation)
export function addToArchive(story: ArchivedStory): void {
  const archive = JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '{}');
  const index = JSON.parse(localStorage.getItem(ARCHIVE_INDEX_KEY) || '{"sagas":{},"totalStories":0}');
  
  // Add story
  archive[story.id] = story;
  
  // Update saga
  const sagaId = story.sagaId || `saga-${story.category}`;
  if (!index.sagas[sagaId]) {
    index.sagas[sagaId] = {
      id: sagaId,
      name: `${story.category} Chronicles`,
      category: story.category,
      description: `Stories from ${story.category}`,
      storyIds: [],
      createdAt: story.timestamp,
      updatedAt: story.timestamp,
      isComplete: false,
    };
  }
  
  if (!index.sagas[sagaId].storyIds.includes(story.id)) {
    index.sagas[sagaId].storyIds.push(story.id);
    index.sagas[sagaId].updatedAt = new Date().toISOString();
  }
  
  index.totalStories = Object.keys(archive).length;
  index.lastUpdated = new Date().toISOString();
  
  localStorage.setItem(ARCHIVE_KEY, JSON.stringify(archive));
  localStorage.setItem(ARCHIVE_INDEX_KEY, JSON.stringify(index));
  
  console.log(`[Archive] Added story: ${story.headline}`);
}

// Get all archived stories
export function getArchivedStories(category?: string): ArchivedStory[] {
  // Make sure archive is initialized
  initializeArchive();
  
  const archive = JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '{}');
  const stories = Object.values(archive) as ArchivedStory[];
  
  if (category) {
    return stories.filter(s => s.category === category);
  }
  
  return stories.sort((a, b) => 
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

// Get all sagas
export function getAllSagas() {
  // Make sure archive is initialized
  initializeArchive();
  
  const index = JSON.parse(localStorage.getItem(ARCHIVE_INDEX_KEY) || '{"sagas":{}}');
  return Object.values(index.sagas);
}

// Get stories for a specific saga
export function getSagaStories(sagaId: string): ArchivedStory[] {
  // Make sure archive is initialized
  initializeArchive();
  
  const archive = JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '{}');
  const index = JSON.parse(localStorage.getItem(ARCHIVE_INDEX_KEY) || '{"sagas":{}}');
  
  const saga = index.sagas[sagaId];
  if (!saga) return [];
  
  return saga.storyIds
    .map((id: string) => archive[id])
    .filter(Boolean)
    .sort((a: ArchivedStory, b: ArchivedStory) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
}

// Get a single story by ID
export function getStoryById(id: string): ArchivedStory | null {
  // Make sure archive is initialized
  initializeArchive();
  
  const archive = JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '{}');
  return archive[id] || null;
}

// Search archive
export function searchArchive(query: string): ArchivedStory[] {
  // Make sure archive is initialized
  initializeArchive();
  
  const archive = JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '{}');
  const stories = Object.values(archive) as ArchivedStory[];
  
  const lowerQuery = query.toLowerCase();
  return stories.filter(s => 
    s.headline.toLowerCase().includes(lowerQuery) ||
    s.excerpt.toLowerCase().includes(lowerQuery) ||
    s.content.toLowerCase().includes(lowerQuery) ||
    s.tags.some(t => t.toLowerCase().includes(lowerQuery))
  );
}

// Get archive stats
export function getArchiveStats() {
  // Make sure archive is initialized
  initializeArchive();
  
  const archive = JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '{}');
  const index = JSON.parse(localStorage.getItem(ARCHIVE_INDEX_KEY) || '{"sagas":{},"totalStories":0}');
  const stories = Object.values(archive) as ArchivedStory[];
  
  const categories = stories.reduce((acc, s) => {
    acc[s.category] = (acc[s.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const sources = stories.reduce((acc, s) => {
    acc[s.source] = (acc[s.source] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  return {
    totalStories: stories.length,
    totalSagas: Object.keys(index.sagas || {}).length,
    categories,
    sources,
    oldestStory: stories.length > 0 ? stories.sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    )[0]?.timestamp : null,
    newestStory: stories.length > 0 ? stories.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )[0]?.timestamp : null,
  };
}

// Helper functions
function getAuthorFromContent(content: string): string {
  if (!content) return 'RealFake News Staff';
  if (content.includes('Unit 404')) return 'Unit 404';
  if (content.includes('Zara')) return 'Zara Nightshade';
  if (content.includes('Clive')) return 'Clive Pressington III';
  if (content.includes('Darren')) return 'Darren (The Roomba)';
  if (content.includes('Nonna')) return 'Nonna';
  return 'RealFake News Staff';
}

function getPersonaFromAuthor(author: string): string {
  const map: Record<string, string> = {
    'Unit 404': 'unit404',
    'Zara Nightshade': 'zara',
    'Clive Pressington III': 'clive',
    'Darren (The Roomba)': 'darren',
    'Nonna': 'nonna',
  };
  return map[author] || 'default';
}

// Export archive to JSON (for backup)
export function exportArchive(): string {
  const archive = localStorage.getItem(ARCHIVE_KEY);
  const index = localStorage.getItem(ARCHIVE_INDEX_KEY);
  return JSON.stringify({
    archive: archive ? JSON.parse(archive) : {},
    index: index ? JSON.parse(index) : {},
    exportedAt: new Date().toISOString(),
  }, null, 2);
}

// Import archive from JSON
export function importArchive(json: string): boolean {
  try {
    const data = JSON.parse(json);
    if (data.archive) {
      localStorage.setItem(ARCHIVE_KEY, JSON.stringify(data.archive));
    }
    if (data.index) {
      localStorage.setItem(ARCHIVE_INDEX_KEY, JSON.stringify(data.index));
    }
    console.log('[Archive] Import successful');
    return true;
  } catch (e) {
    console.error('[Archive] Import failed:', e);
    return false;
  }
}

// Clear archive (use with caution)
export function clearArchive(): void {
  localStorage.removeItem(ARCHIVE_KEY);
  localStorage.removeItem(ARCHIVE_INDEX_KEY);
  console.log('[Archive] Cleared');
}
