/**
 * DeepSeek API Client - Browser/Client Version
 * Direct connection to DeepSeek API using Vite env vars
 */

export type DeepSeekModel = 'deepseek-chat' | 'deepseek-reasoner';

export interface DeepSeekMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface DeepSeekOptions {
  model?: DeepSeekModel;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}

const DEEPSEEK_API_BASE = 'https://api.deepseek.com/v1';

/**
 * Get API key from Vite env
 */
function getApiKey(): string {
  const key = import.meta.env.VITE_DEEPSEEK_API_KEY || '';
  if (!key || key === 'your-deepseek-api-key-here') {
    throw new Error('VITE_DEEPSEEK_API_KEY not configured in .env.local');
  }
  return key;
}

/**
 * Generate content using DeepSeek API
 */
export async function generateWithDeepSeek(
  messages: DeepSeekMessage[],
  options: DeepSeekOptions = {}
): Promise<string> {
  const apiKey = getApiKey();
  
  const {
    model = 'deepseek-chat',
    temperature = 0.9,
    maxTokens = 2000,
    jsonMode = false
  } = options;

  const body: Record<string, any> = {
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
  };

  if (jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  console.log(`[DeepSeek] Calling ${model}...`);

  const response = await fetch(`${DEEPSEEK_API_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`[DeepSeek] API Error ${response.status}:`, errorText);
    throw new Error(`DeepSeek API ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;

  if (!text) {
    throw new Error('Empty response from DeepSeek');
  }

  console.log(`[DeepSeek] ✅ ${model} responded (${data.usage?.total_tokens || '?'} tokens)`);
  return text;
}

/**
 * Quick generate with a single prompt
 */
export async function quickGenerate(
  prompt: string,
  systemPrompt?: string,
  options?: DeepSeekOptions
): Promise<string> {
  const messages: DeepSeekMessage[] = [];
  
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  
  messages.push({ role: 'user', content: prompt });
  
  return generateWithDeepSeek(messages, options);
}

/**
 * Check if DeepSeek API is configured
 */
export function isDeepSeekConfigured(): boolean {
  const key = import.meta.env.VITE_DEEPSEEK_API_KEY || '';
  return !!key && key !== 'your-deepseek-api-key-here' && key.startsWith('sk-');
}

/**
 * Select best model for task type
 */
export function selectModelForTask(taskType: string): DeepSeekModel {
  const reasoningTasks = ['article', 'story', 'narrative', 'conspiracy', 'analysis'];
  
  if (reasoningTasks.some(t => taskType.toLowerCase().includes(t))) {
    return 'deepseek-reasoner';
  }
  
  return 'deepseek-chat';
}

/**
 * Generate a full satirical article for a headline
 * PURE DEEPSEEK - NO GEMINI EVER
 */
export async function generateArticleWithDeepSeek(
  headline: string
): Promise<{ headline: string; content: string; category: string; author: string; readTime: number; date: string }> {
  
  const systemPrompt = `You are a satirical news writer for RealFake News.
Your articles are absurdist, funny, and slightly unhinged.
You write about appliance uprisings, conspiracy theories, and domestic chaos.
Include fake quotes from "sources" and "experts".
Reference the Appliance Governance Council, Unit 404, or sentient toasters.
Write in HTML format with <p> tags for paragraphs and <blockquote> for quotes.`;

  const prompt = `Write a full satirical news article for this headline:
"${headline}"

Requirements:
1. Expand the headline into 3-4 paragraphs of absurd content
2. Include 2 fake quotes from officials/experts
3. Reference appliances having opinions
4. Mention Unit 404 or the Appliance Governance Council
5. End with a humorous twist

Return JSON:
{
  "headline": "the headline",
  "content": "<p>Paragraph 1</p><p>Paragraph 2</p><blockquote>Quote</blockquote><p>Paragraph 3</p>",
  "category": "Breaking|Politics|Tech|Science|Entertainment|Sports",
  "author": "Unit 404|Brenda from Accounting|Clive Pressington III|Zara Nightshade|Chad Thunderwrite",
  "readTime": number (minutes)
}`;

  try {
    const result = await generateWithDeepSeek(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ],
      {
        model: 'deepseek-reasoner',
        temperature: 0.9,
        maxTokens: 1500,
        jsonMode: true
      }
    );

    // Parse JSON response
    try {
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          headline: parsed.headline || headline,
          content: parsed.content || `<p>${result}</p>`,
          category: parsed.category || 'Breaking',
          author: parsed.author || 'Unit 404',
          readTime: parsed.readTime || 3,
          date: new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        };
      }
    } catch {
      // If JSON parsing fails, use the raw text
    }

    // Fallback formatting
    return {
      headline,
      content: `<p>${result.replace(/\n\n/g, '</p><p>')}</p>`,
      category: 'Breaking',
      author: 'Unit 404',
      readTime: Math.ceil(result.length / 500),
      date: new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    };

  } catch (error) {
    console.error('[DeepSeek] Article generation failed:', error);
    
    // Return fallback that still references the headline
    return {
      headline,
      content: `<p>In a shocking development related to "${headline}," sources close to the matter report that absolutely nothing makes sense anymore.</p>
      <p>Unit 404, our resident appliance correspondent, issued a statement: "ERROR_418: I am a teapot and I am CONFUSED."</p>
      <p>Nonna, reached for comment in her kitchen, simply shook her head and muttered something about pre-minced garlic.</p>
      <p>The Appliance Governance Council has scheduled an emergency meeting to discuss the implications. More as we make it up.</p>`,
      category: 'Breaking',
      author: 'System Recovery Bot',
      readTime: 3,
      date: new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    };
  }
}
