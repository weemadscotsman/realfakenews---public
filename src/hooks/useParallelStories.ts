import { useState, useCallback, useRef } from 'react';
import { generateWithDeepSeek, isDeepSeekConfigured } from '@/lib/deepseek-client';

export interface Story {
  id: string;
  headline: string;
  excerpt: string;
  category: string;
  author: string;
  persona: string;
  model: string;
  readTime: number;
  timestamp: string;
  tags: string[];
  image?: string;
}

export interface StoryMeta {
  totalTime: number;
  source: 'ai' | 'fallback';
  category: string;
  note?: string;
}

interface UseParallelStoriesReturn {
  stories: Story[];
  isLoading: boolean;
  error: string | null;
  meta: StoryMeta | null;
  generateStories: (options: { category: string; count?: number }) => Promise<void>;
}

// Check if DeepSeek is available
const deepSeekAvailable = isDeepSeekConfigured();

// DeepSeek-powered story generation
async function generateStoryWithDeepSeek(category: string, persona: string): Promise<Story | null> {
  // Skip API call if not configured
  if (!deepSeekAvailable) {
    return null;
  }
  
  const prompt = `Write a satirical news story for category: ${category}
Persona: ${persona}
Tone: Absurdist, satirical, funny
Format: JSON with headline, excerpt, tags
Keep it under 150 words.`;

  try {
    const response = await generateWithDeepSeek(
      [{ role: 'user', content: prompt }],
      { temperature: 0.9, maxTokens: 400 }
    );
    
    // Parse the response - try to extract JSON or create from text
    let headline = '';
    let excerpt = response;
    let tags = [category.toLowerCase()];
    
    // Try to parse JSON if present
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        headline = parsed.headline || parsed.title || '';
        excerpt = parsed.excerpt || parsed.content || response;
        tags = parsed.tags || tags;
      }
    } catch {
      // Not JSON, use text parsing
      const lines = response.split('\n').filter(l => l.trim());
      if (lines.length > 0) {
        headline = lines[0].replace(/^#+\s*/, '').replace(/^["']|["']$/g, '');
        excerpt = lines.slice(1).join(' ').substring(0, 200);
      }
    }
    
    // Fallback headline
    if (!headline) {
      headline = `${category}: ${persona} Reports on Something Unusual`;
    }
    
    return {
      id: `deepseek-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      headline,
      excerpt: excerpt.substring(0, 250) + (excerpt.length > 250 ? '...' : ''),
      category,
      author: persona,
      persona,
      model: 'deepseek-chat',
      readTime: Math.ceil(excerpt.length / 200) || 2,
      timestamp: new Date().toISOString(),
      tags: tags.slice(0, 3),
      image: getCategoryImage(category)
    };
  } catch (error) {
    console.error('[DeepSeek Story Error]:', error);
    throw error;
  }
}

export function useParallelStories(): UseParallelStoriesReturn {
  const [stories, setStories] = useState<Story[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<StoryMeta | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  const generateStories = useCallback(async (options: { category: string; count?: number }) => {
    const { category, count = 2 } = options;
    
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    abortControllerRef.current = new AbortController();
    setIsLoading(true);
    setError(null);

    const startTime = Date.now();

    // If DeepSeek not configured, use fallback immediately
    if (!deepSeekAvailable) {
      console.log(`[Story Squad] DeepSeek not configured, using fallback stories for ${category}`);
      const fallbackStories = getEmergencyFallback(category, count);
      setStories(fallbackStories);
      setMeta({
        totalTime: Date.now() - startTime,
        source: 'fallback',
        category,
        note: 'DeepSeek not configured - using fallback stories'
      });
      setIsLoading(false);
      return;
    }

    try {
      console.log(`[Story Squad] Fetching ${category} stories via DeepSeek...`);
      
      // Generate multiple stories in parallel
      const personas = getPersonasForCategory(category);
      const storyPromises = personas.slice(0, count).map(persona =>
        generateStoryWithDeepSeek(category, persona)
      );
      
      const generatedStories = (await Promise.all(storyPromises)).filter((s): s is Story => s !== null);
      
      // If no stories generated, use fallback
      if (generatedStories.length === 0) {
        throw new Error('No stories generated');
      }
      
      setStories(generatedStories);
      setMeta({
        totalTime: Date.now() - startTime,
        source: 'ai',
        category,
        note: 'Generated by DeepSeek AI'
      });
      
      console.log(`[Story Squad] DeepSeek generated ${generatedStories.length} stories for ${category}`);

    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      
      console.error('[Story Squad] Error:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      
      // Use emergency fallback
      const fallbackStories = getEmergencyFallback(category, count);
      setStories(fallbackStories);
      setMeta({
        totalTime: Date.now() - startTime,
        source: 'fallback',
        category,
        note: 'DeepSeek failed - using emergency stories'
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { stories, isLoading, error, meta, generateStories };
}

// Get appropriate personas for category
function getPersonasForCategory(category: string): string[] {
  const personas: Record<string, string[]> = {
    'Politics': ['Clive Pressington III', 'Detective Dory', 'Chad Thunderwrite'],
    'Tech': ['Zara Nightshade', 'Claude-Alpha', 'Unit 404'],
    'Science': ['Claude-Beta', 'Brenda Busybody', 'Clive Pressington III'],
    'Business': ['Chad Thunderwrite', 'Claude-Gamma', 'Detective Dory'],
    'Entertainment': ['Brenda Busybody', 'Zara Nightshade', 'Chad Thunderwrite'],
    'Sports': ['Claude-Gamma', 'Clive Pressington III', 'Claude-Alpha'],
    'Breaking': ['Unit 404', 'Clive Pressington III', 'Detective Dory']
  };
  return personas[category] || ['Unit 404', 'Clive Pressington III'];
}

// Category images
function getCategoryImage(category: string): string {
  const images: Record<string, string> = {
    'Politics': 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=800',
    'Tech': 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800',
    'Science': 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=800',
    'Business': 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800',
    'Entertainment': 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800',
    'Sports': 'https://images.unsplash.com/photo-1461896836934-voices-cbe2f7b5?w=800',
    'Breaking': 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800'
  };
  return images[category] || images['Breaking'];
}

// Emergency fallback if everything fails
function getEmergencyFallback(category: string, count: number): Story[] {
  const emergency: Story[] = [
    {
      id: `emergency-${Date.now()}-1`,
      headline: `${category}: AI Correspondent on Coffee Break`,
      excerpt: "Our automated journalists are currently rebooting. Normal satirical operations will resume shortly.",
      category,
      author: 'Unit 404',
      persona: 'Unit 404',
      model: 'emergency',
      readTime: 2,
      timestamp: new Date().toISOString(),
      tags: [category, 'emergency'],
      image: getCategoryImage(category)
    },
    {
      id: `emergency-${Date.now()}-2`,
      headline: "Local News Team Forgets Headline, Improvises", 
      excerpt: "'Something happened and we have opinions about it,' says lead correspondent.",
      category,
      author: 'Clive Pressington III',
      persona: 'Clive',
      model: 'emergency',
      readTime: 3,
      timestamp: new Date().toISOString(),
      tags: [category, 'emergency'],
      image: getCategoryImage(category)
    }
  ];
  return emergency.slice(0, count);
}
