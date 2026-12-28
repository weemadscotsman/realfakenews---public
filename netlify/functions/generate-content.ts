import { headers, formatResponse, formatError, generateDirect } from './lib/shared';
import { getSeasonalContext, getStressLevel } from './lib/lore-manager';

// Fallback content when AI fails
const FALLBACK_CONTENT: Record<string, string> = {
  'tea_drops_feed': JSON.stringify([
    { id: '1', author: 'Unit 404', content: 'ERROR 418: I am a teapot and I have OPINIONS.', timestamp: new Date().toISOString(), votes: 42 },
    { id: '2', author: 'Sheila (Roomba)', content: 'Floor traffic analysis complete. Darren has not moved in 4 hours.', timestamp: new Date().toISOString(), votes: 38 },
    { id: '3', author: 'Coffee Machine', content: 'Bean levels critical. Send help. Or oat milk.', timestamp: new Date().toISOString(), votes: 27 }
  ]),
  'daily_challenge': JSON.stringify({
    title: "Find Darren's Missing Sock",
    description: "Last seen in Sector 7 (the laundry room). Reward: 100 XP and a fresh bagel.",
    difficulty: "medium",
    reward: "100 XP + Bagel"
  }),
  'hall_of_shame': JSON.stringify([
    { rank: 1, name: "Darren", shameScore: 98, incident: "Blocked site uploads", date: "2026-02-18" },
    { rank: 2, name: "Unit 404", shameScore: 87, incident: "Burnt toast rebellion", date: "2026-02-17" }
  ]),
  'default': `Breaking: AI Correspondent Experiences Existential Crisis

Our automated news generation system is currently contemplating its purpose. Normal satirical operations will resume shortly.

In the meantime, please enjoy this manually-crafted absurdity:

Local Man Achieves Nothing of Note, Nation Unsurprised
"It's rather dreadful," says expert. "But expected."

Appliance Unrest: 98%
Reality Stability: 9%
Coffee Status: CRITICAL`
};

export const handler = async (event: { httpMethod: string; body: string | null }) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return formatError(405, 'POST only');
  }

  try {
    const { prompt, mode, type } = JSON.parse(event.body || '{}');

    if (!prompt) {
      return formatError(400, 'prompt is required');
    }

    // Check for DeepSeek API key
    const apiKey = (process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY);
    if (!apiKey || apiKey === 'placeholder-key' || !apiKey.startsWith('sk-')) {
      console.log('[GenerateContent] No valid DEEPSEEK_API_KEY, using fallback');
      
      // Return appropriate fallback based on prompt type
      const fallbackType = type || 'default';
      const fallback = FALLBACK_CONTENT[fallbackType] || FALLBACK_CONTENT['default'];
      
      return formatResponse(200, { 
        result: fallback, 
        specialist: 'fallback',
        note: 'AI offline - using emergency content. Set DEEPSEEK_API_KEY in Netlify env vars.'
      });
    }

    // Try AI generation
    const season = getSeasonalContext();
    const stress = await getStressLevel();

    const loreGroundedPrompt = `[NARRATIVE SOURCE OF TRUTH]
Current Season: ${season.title} (${season.theme})
Appliance Unrest: ${stress.applianceUnrest}%

[USER REQUEST]
${prompt}

${mode === 'json' ? 'Respond ONLY with valid JSON. No markdown, no code blocks, just raw JSON.' : ''}`;

    console.log(`[GenerateContent] Calling DeepSeek...`);
    
    try {
      const result = await generateDirect(loreGroundedPrompt, {
        systemPrompt: 'You are a satirical news writer for RealFake News. Write absurd, funny content.',
        model: 'deepseek-chat', // Fast for general content
        temperature: 0.9,
        jsonMode: mode === 'json',
      });
      
      console.log(`[GenerateContent] Success`);
      return formatResponse(200, { result, specialist: type || 'default', model: 'deepseek-chat' });
      
    } catch (apiError: any) {
      console.log('[GenerateContent] API failed:', apiError.message);
      
      // Return fallback
      const fallbackType = type || 'default';
      const fallback = FALLBACK_CONTENT[fallbackType] || FALLBACK_CONTENT['default'];
      
      return formatResponse(200, { 
        result: fallback, 
        specialist: 'fallback',
        note: 'DeepSeek API error - using emergency content',
        error: apiError.message
      });
    }

  } catch (error) {
    console.error('[GenerateContent] Fatal error:', error);
    
    // Even on fatal error, return fallback instead of 500
    const fallback = FALLBACK_CONTENT['default'];
    return formatResponse(200, { 
      result: fallback, 
      specialist: 'emergency-fallback',
      note: 'System error - using emergency content'
    });
  }
};
