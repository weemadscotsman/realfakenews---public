/**
 * DeepSeek API Client - Native Integration
 * Direct connection to DeepSeek API (no OpenRouter middleman)
 * 
 * Models:
 * - deepseek-chat: General purpose, fast, good for satire
 * - deepseek-reasoner: Deep reasoning, better for complex narratives
 * 
 * Docs: https://api-docs.deepseek.com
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

export interface DeepSeekResponse {
  text: string;
  model: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

const DEEPSEEK_API_BASE = 'https://api.deepseek.com';

/**
 * Generate content using DeepSeek API
 */
export async function generateWithDeepSeek(
  messages: DeepSeekMessage[],
  options: DeepSeekOptions = {}
): Promise<DeepSeekResponse> {
  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY;
  
  if (!apiKey || apiKey === 'placeholder-key' || !apiKey.startsWith('sk-')) {
    throw new Error('DEEPSEEK_API_KEY not configured. Get yours at platform.deepseek.com');
  }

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

  // Enable JSON mode if requested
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

  return {
    text,
    model: data.model,
    usage: data.usage,
  };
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
  
  const result = await generateWithDeepSeek(messages, options);
  return result.text;
}

/**
 * Check if DeepSeek API is configured and working
 */
export async function checkDeepSeekStatus(): Promise<{
  configured: boolean;
  valid: boolean;
  error?: string;
}> {
  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY;
  
  if (!apiKey || apiKey === 'placeholder-key') {
    return { configured: false, valid: false, error: 'DEEPSEEK_API_KEY not set' };
  }
  
  if (!apiKey.startsWith('sk-')) {
    return { configured: true, valid: false, error: 'Invalid API key format (should start with sk-)' };
  }

  // Try a minimal request to verify the key works
  try {
    const response = await fetch(`${DEEPSEEK_API_BASE}/models`, {
      headers: { 'Authorization': `Bearer ${apiKey}` },
    });
    
    if (response.ok) {
      return { configured: true, valid: true };
    } else {
      return { configured: true, valid: false, error: `API returned ${response.status}` };
    }
  } catch (e: any) {
    return { configured: true, valid: false, error: e.message };
  }
}

/**
 * Get current DeepSeek configuration info
 */
export function getDeepSeekInfo(): {
  configured: boolean;
  apiKeyPreview: string | null;
  models: string[];
} {
  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY;
  
  return {
    configured: !!apiKey && apiKey !== 'placeholder-key' && apiKey.startsWith('sk-'),
    apiKeyPreview: apiKey ? `${apiKey.slice(0, 8)}...${apiKey.slice(-4)}` : null,
    models: ['deepseek-chat', 'deepseek-reasoner'],
  };
}

/**
 * Select best model for task type
 */
export function selectModelForTask(taskType: string): DeepSeekModel {
  // Use reasoner for complex narrative tasks
  const reasoningTasks = ['article', 'story', 'narrative', 'conspiracy', 'analysis'];
  
  if (reasoningTasks.some(t => taskType.toLowerCase().includes(t))) {
    return 'deepseek-reasoner';
  }
  
  // Use chat for quick/simple tasks
  return 'deepseek-chat';
}
