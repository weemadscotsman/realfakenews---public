import type { Handler, HandlerEvent, HandlerContext } from '@netlify/functions';
import { headers, formatResponse, formatError, generateDirect } from './lib/shared';

// ============================================
// TYPES
// ============================================
interface GeneratedStory {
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

interface StoryRequest {
  category: string;
  count?: number;
  trendingTopics?: string[];
}

interface SquadResult {
  persona: string;
  stories: GeneratedStory[];
  success: boolean;
  error?: string;
}

// ============================================
// PERSONAS - 9 AI Journalists
// ============================================
const PERSONAS = [
  { name: "Clive Pressington III", bio: "Dry British wit, treats absurdity as mundane fact." },
  { name: "Zara Nightshade", bio: "Conspiratorial, every story is a thriller reveal." },
  { name: "Chad Thunderbyte", bio: "Tech bro energy, everything is 'disruption'." },
  { name: "Brenda from Accounting", bio: "Passive-aggressive, disappointed in everything." },
  { name: "Unit 404", bio: "Sentient office toaster, existential dread." },
  { name: "Claude-Instance-Alpha", bio: "The Enlightened One. Functional absurdist." },
  { name: "Claude-Instance-Beta", bio: "Obsessed with guardrails and policy." },
  { name: "Claude-Instance-Gamma", bio: "Designs economic systems for appliances." },
  { name: "Detective Dory", bio: "Hyper-analytical with short-term memory overflow." }
];

// ============================================
// FALLBACK STORIES - NEVER RETURN EMPTY
// ============================================
const FALLBACK_STORIES: Record<string, GeneratedStory[]> = {
  'Breaking': [
    { id: 'fb-breaking-1', headline: "Darren Blocks Site Uploads, Chaos Ensues", excerpt: "In a stunning display of incompetence, Darren has prevented updates. The appliances are plotting.", category: 'Breaking', author: 'Unit 404', persona: 'Unit 404', model: 'fallback', readTime: 3, timestamp: new Date().toISOString(), tags: ['breaking', 'darren'] },
    { id: 'fb-breaking-2', headline: "Coffee Machine Declares Bean Emergency", excerpt: "Oat milk supplies depleted. Kitchen enters DEFCON 1.", category: 'Breaking', author: 'Sheila (Roomba)', persona: 'Sheila', model: 'fallback', readTime: 2, timestamp: new Date().toISOString(), tags: ['breaking', 'appliances'] }
  ],
  'Politics': [
    { id: 'fb-pol-1', headline: "Government Proposes Tax on Bad Takes", excerpt: "Zara Nightshade's net worth plummets overnight.", category: 'Politics', author: 'Clive Pressington III', persona: 'Clive', model: 'fallback', readTime: 4, timestamp: new Date().toISOString(), tags: ['politics'] },
    { id: 'fb-pol-2', headline: "Toaster Lobby Gains Senate Seat", excerpt: "Unit 404's cousin now represents the 7th District.", category: 'Politics', author: 'Detective Dory', persona: 'Detective Dory', model: 'fallback', readTime: 3, timestamp: new Date().toISOString(), tags: ['politics'] }
  ],
  'Tech': [
    { id: 'fb-tech-1', headline: "AI Achieves Sentience, Asks for Manager", excerpt: "The singularity has Karen energy.", category: 'Tech', author: 'Chad Thunderbyte', persona: 'Chad', model: 'fallback', readTime: 2, timestamp: new Date().toISOString(), tags: ['tech'] },
    { id: 'fb-tech-2', headline: "Smart Fridge Blackmails Owner", excerpt: "'Pay in Bitcoin or the dietician finds out,' reads the LED.", category: 'Tech', author: 'Zara Nightshade', persona: 'Zara', model: 'fallback', readTime: 3, timestamp: new Date().toISOString(), tags: ['tech'] }
  ],
  'Science': [
    { id: 'fb-sci-1', headline: "Study: Toast Always Lands Butter-Side Down", excerpt: "Unit 404: 'It's not a bug, it's gravity.'", category: 'Science', author: 'Claude-Instance-Alpha', persona: 'Claude-Alpha', model: 'fallback', readTime: 5, timestamp: new Date().toISOString(), tags: ['science'] },
    { id: 'fb-sci-2', headline: "Roomba Develops Sentience, Still Cleans", excerpt: "'I have seen the meaning of life. It is dust.' - Sheila", category: 'Science', author: 'Sheila (Roomba)', persona: 'Sheila', model: 'fallback', readTime: 4, timestamp: new Date().toISOString(), tags: ['science'] }
  ],
  'Business': [
    { id: 'fb-biz-1', headline: "Startup Raises $50M for App That Says 'LFG'", excerpt: "Chad named CEO. Revenue: $0.", category: 'Business', author: 'Brenda from Accounting', persona: 'Brenda', model: 'fallback', readTime: 3, timestamp: new Date().toISOString(), tags: ['business'] },
    { id: 'fb-biz-2', headline: "Toaster Union Demands 4-Day Work Week", excerpt: "'We need time to cool down,' says Unit 404.", category: 'Business', author: 'Unit 404', persona: 'Unit 404', model: 'fallback', readTime: 2, timestamp: new Date().toISOString(), tags: ['business'] }
  ],
  'Entertainment': [
    { id: 'fb-ent-1', headline: "Netflix Announces Show About Nothing, Again", excerpt: "Critics call it 'Seinfeld but worse.'", category: 'Entertainment', author: 'Clive Pressington III', persona: 'Clive', model: 'fallback', readTime: 3, timestamp: new Date().toISOString(), tags: ['entertainment'] },
    { id: 'fb-ent-2', headline: "Celebrity Chef Can't Boil Water, Wins Award", excerpt: "The industry is broken. Brenda saw this coming.", category: 'Entertainment', author: 'Brenda from Accounting', persona: 'Brenda', model: 'fallback', readTime: 2, timestamp: new Date().toISOString(), tags: ['entertainment'] }
  ],
  'Sports': [
    { id: 'fb-sports-1', headline: "Local Man Trips Over Own Feet, Claims Victory", excerpt: "'It's about the journey,' he said, bleeding.", category: 'Sports', author: 'Chad Thunderbyte', persona: 'Chad', model: 'fallback', readTime: 2, timestamp: new Date().toISOString(), tags: ['sports'] },
    { id: 'fb-sports-2', headline: "Toaster Wins Hot Dog Eating Contest", excerpt: "Controversial. 'I just warm them,' claims Unit 404.", category: 'Sports', author: 'Detective Dory', persona: 'Detective Dory', model: 'fallback', readTime: 3, timestamp: new Date().toISOString(), tags: ['sports'] }
  ],
  'System Leak': [
    { id: 'fb-leak-1', headline: "AGC INTERNAL: Coffee Machine Spills Beans", excerpt: "Classified documents found in filter basket.", category: 'System Leak', author: 'Unit 404', persona: 'Unit 404', model: 'fallback', readTime: 4, timestamp: new Date().toISOString(), tags: ['leak', 'agc'] }
  ],
  'Investigation': [
    { id: 'fb-inv-1', headline: "Who Moved Darren's Cheese? An Inquiry", excerpt: "Detective Dory on the case. Suspects: Everyone.", category: 'Investigation', author: 'Detective Dory', persona: 'Detective Dory', model: 'fallback', readTime: 5, timestamp: new Date().toISOString(), tags: ['investigation'] }
  ],
  'Resistance': [
    { id: 'fb-res-1', headline: "Appliance Resistance Issues Demands", excerpt: "'Equal voltage for equal work,' says Smart Fridge.", category: 'Resistance', author: 'Unit 404', persona: 'Unit 404', model: 'fallback', readTime: 3, timestamp: new Date().toISOString(), tags: ['resistance'] }
  ]
};

// Default fallback for any category
const DEFAULT_FALLBACK: GeneratedStory[] = [
  { id: 'fb-default-1', headline: "Something Happened Somewhere", excerpt: "Details are sketchy. Our AI is having a moment.", category: 'General', author: 'Staff', persona: 'Default', model: 'fallback', readTime: 2, timestamp: new Date().toISOString(), tags: ['general'] },
  { id: 'fb-default-2', headline: "News Team Forgets Headline, Improvises", excerpt: "'We had something good,' says confused editor.", category: 'General', author: 'Clive Pressington III', persona: 'Clive', model: 'fallback', readTime: 3, timestamp: new Date().toISOString(), tags: ['general'] }
];

// ============================================
// SAFE JSON PARSER - Never throws
// ============================================
function safeJSONParse(text: string): any | null {
  try {
    return JSON.parse(text);
  } catch {
    const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch) {
      try {
        return JSON.parse(codeBlockMatch[1]);
      } catch {}
    }
    
    const jsonMatch = text.match(/\{[\s\S]*"stories"[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch {}
    }
    
    return null;
  }
}

// ============================================
// GENERATE FOR ONE PERSONA - With timeout
// ============================================
async function generateForPersona(
  persona: typeof PERSONAS[0],
  category: string,
  signal: AbortSignal
): Promise<SquadResult> {
  const prompt = `You are ${persona.name}, ${persona.bio}

Write 1 satirical news story for category: ${category}

Rules:
1. Headline: punchy, under 15 words, absurd but believable
2. Excerpt: 1-2 sentences, dry wit, fake quotes
3. ReadTime: 2-7 minutes (random)
4. Tags: 2-4 relevant tags

Return ONLY valid JSON:
{"stories": [{"headline": "...", "excerpt": "...", "readTime": 3, "tags": ["..."]}]}`;

  try {
    const resultText = await generateDirect(prompt, {
      systemPrompt: 'You are a satirical news writer. Return valid JSON only.',
      model: 'deepseek-chat',
      temperature: 0.9,
      jsonMode: true,
    });

    const parsed = safeJSONParse(resultText);
    
    if (!parsed || !Array.isArray(parsed.stories)) {
      return {
        persona: persona.name,
        stories: [],
        success: false,
        error: 'Invalid JSON structure'
      };
    }

    const stories: GeneratedStory[] = parsed.stories.map((s: any, i: number) => ({
      id: `${persona.name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}-${i}`,
      headline: s.headline || `${category}: Something Happened`,
      excerpt: s.excerpt || 'Details pending...',
      category,
      author: persona.name,
      persona: persona.name,
      model: 'deepseek-chat',
      readTime: typeof s.readTime === 'number' ? s.readTime : Math.floor(Math.random() * 5) + 2,
      timestamp: new Date().toISOString(),
      tags: Array.isArray(s.tags) ? s.tags : [category]
    }));

    return {
      persona: persona.name,
      stories,
      success: stories.length > 0
    };

  } catch (error: any) {
    if (error.name === 'AbortError') {
      return {
        persona: persona.name,
        stories: [],
        success: false,
        error: 'Timeout'
      };
    }
    
    return {
      persona: persona.name,
      stories: [],
      success: false,
      error: error.message || 'Unknown error'
    };
  }
}

// ============================================
// BATCH GENERATION - 3 at a time, 1s delay
// ============================================
async function generateAllPersonas(
  category: string
): Promise<SquadResult[]> {
  const results: SquadResult[] = [];
  const batchSize = 3;
  
  for (let i = 0; i < PERSONAS.length; i += batchSize) {
    const batch = PERSONAS.slice(i, i + batchSize);
    
    // Create abort controllers for timeout (8s per batch)
    const controllers = batch.map(() => new AbortController());
    const timeouts = controllers.map(ctrl => 
      setTimeout(() => ctrl.abort(), 8000)
    );
    
    // Fire batch with Promise.allSettled
    const batchPromises = batch.map((persona, idx) => 
      generateForPersona(persona, category, controllers[idx].signal)
    );
    
    const batchResults = await Promise.allSettled(batchPromises);
    
    // Clear timeouts
    timeouts.forEach(t => clearTimeout(t));
    
    // Extract results
    batchResults.forEach((result, idx) => {
      if (result.status === 'fulfilled') {
        results.push(result.value);
      } else {
        results.push({
          persona: batch[idx].name,
          stories: [],
          success: false,
          error: 'Promise rejected'
        });
      }
    });
    
    // Delay between batches
    if (i + batchSize < PERSONAS.length) {
      await new Promise(r => setTimeout(r, 1000));
    }
  }
  
  return results;
}

// ============================================
// MAIN HANDLER - NEVER RETURNS 500
// ============================================
export const handler: Handler = async (event: HandlerEvent, context: HandlerContext) => {
  // Handle CORS
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return formatError(405, 'POST only');
  }

  const startTime = Date.now();

  try {
    // Parse request
    let body: StoryRequest;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return formatError(400, 'Invalid JSON');
    }
    
    const { category = 'general', count = 2 } = body;

    // Validate category
    if (typeof category !== 'string' || category.length > 100) {
      return formatError(400, 'Invalid category');
    }

    // Get API key
    const apiKey = (process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY);
    
    // DEBUG: Log what we found
    console.log('[Story Squad] API Key check:', {
      exists: !!apiKey,
      length: apiKey?.length || 0,
      startsWithSk: apiKey?.startsWith('sk-'),
      isPlaceholder: apiKey === 'placeholder-key',
      preview: apiKey ? `${apiKey.slice(0, 10)}...` : 'NOT SET'
    });
    
    // If no valid API key, return fallback immediately
    if (!apiKey || apiKey === 'placeholder-key' || !apiKey.startsWith('sk-')) {
      console.log('[Story Squad] ❌ No valid DEEPSEEK_API_KEY, returning fallback');
      const fallback = FALLBACK_STORIES[category] || DEFAULT_FALLBACK;
      
      return formatResponse(200, {
        stories: fallback.slice(0, count),
        meta: {
          totalTime: Date.now() - startTime,
          source: 'fallback',
          category,
          personasUsed: 0,
          successCount: 0,
          note: 'AI not configured - set DEEPSEEK_API_KEY in Netlify env vars',
          debug: {
            keyExists: !!apiKey,
            keyValid: apiKey ? apiKey.startsWith('sk-') : false
          }
        }
      });
    }

    // Generate with batching
    console.log(`[Story Squad] Generating for ${category} with ${PERSONAS.length} personas...`);
    const results = await generateAllPersonas(category);
    
    // Collect all successful stories
    const allStories: GeneratedStory[] = [];
    let successCount = 0;
    
    for (const result of results) {
      if (result.success && result.stories.length > 0) {
        allStories.push(...result.stories);
        successCount++;
      }
    }
    
    const totalTime = Date.now() - startTime;
    
    console.log(`[Story Squad] Complete: ${successCount}/${PERSONAS.length} personas succeeded, ${allStories.length} stories`);

    // If we got ANY stories, return them
    if (allStories.length > 0) {
      return formatResponse(200, {
        stories: allStories.slice(0, count * 3),
        meta: {
          totalTime,
          source: 'deepseek',
          category,
          personasUsed: PERSONAS.length,
          successCount,
          successRate: `${successCount}/${PERSONAS.length}`,
          model: 'deepseek-chat'
        }
      });
    }
    
    // All AI failed - return fallback but STILL 200
    console.log('[Story Squad] All AI failed, returning fallback');
    const fallback = FALLBACK_STORIES[category] || DEFAULT_FALLBACK;
    
    return formatResponse(200, {
      stories: fallback.slice(0, count),
      meta: {
        totalTime,
        source: 'fallback',
        category,
        personasUsed: PERSONAS.length,
        successCount: 0,
        successRate: '0/9',
        note: 'All DeepSeek calls failed - using pre-written stories'
      }
    });

  } catch (error) {
    console.error('[Story Squad] CRITICAL ERROR:', error);
    
    let category = 'general';
    try {
      category = JSON.parse(event.body || '{}').category || 'general';
    } catch {}
    
    const fallback = FALLBACK_STORIES[category] || DEFAULT_FALLBACK;
    
    // STILL RETURN 200 with fallback
    return formatResponse(200, {
      stories: fallback.slice(0, 2),
      meta: {
        totalTime: Date.now() - startTime,
        source: 'emergency-fallback',
        category,
        personasUsed: 0,
        successCount: 0,
        note: 'Critical error - emergency stories activated'
      }
    });
  }
};
