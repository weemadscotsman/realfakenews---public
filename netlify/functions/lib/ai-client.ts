/**
 * AI Client - NVIDIA NIM 3-Role Primary + DeepSeek Fallback
 *
 * Routes newsroom tasks across three specialized NVIDIA NIM lanes:
 * - writer: fast parallel drafting
 * - critic: tea-circle banter, roasts & promo interruptions
 * - editor: continuity synthesis, long-form & canon updates
 *
 * Falls back cleanly to DeepSeek if NIM is unconfigured or unavailable.
 */

import {
  generateWithDeepSeek,
  checkDeepSeekStatus,
  getDeepSeekInfo,
  selectModelForTask,
  type DeepSeekMessage,
  type DeepSeekOptions,
  type DeepSeekModel,
} from './deepseek-client';
import {
  generateWithNim,
  extractJsonString,
  isNimConfigured,
  getNimInfo,
  checkNimStatus,
  isSafetyGuardEnabled,
  reviewForPublication,
  probeLiveRoles,
  type NewsroomRole,
  type NimMessage,
  type SafetyReview,
} from './nim-client';
import type { TaskType } from './ai-specialists';

export type AIProvider = 'nvidia-nim' | 'deepseek';

interface AIClient {
  generateContent: (
    options: {
      contents: Array<{ role: string; parts: Array<{ text: string }> }>;
      generationConfig?: {
        temperature?: number;
        responseMimeType?: string;
        maxOutputTokens?: number;
      };
    },
    taskType?: TaskType
  ) => Promise<{ response: { text: () => string } }>;
}

function isDeepSeekConfigured(): boolean {
  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY;
  return !!(apiKey && apiKey !== 'placeholder-key' && apiKey.startsWith('sk-'));
}

function mapTaskToRole(taskType: string = 'default'): NewsroomRole {
  const t = taskType.toLowerCase();
  if (['roast', 'conspiracy', 'personality', 'critic', 'tea', 'banter'].some((k) => t.includes(k))) {
    return 'critic';
  }
  if (['article', 'philosophy', 'editor', 'continuity', 'canon', 'analysis'].some((k) => t.includes(k))) {
    return 'editor';
  }
  return 'writer';
}

/**
 * Primary role-aware generation entry point.
 * Tries NVIDIA NIM first; falls back to DeepSeek if NIM is unconfigured or fails.
 */
export async function generateWithRole(
  role: NewsroomRole,
  messages: NimMessage[],
  options: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    jsonMode?: boolean;
    timeoutMs?: number;
    deepseekModel?: DeepSeekModel;
  } = {}
): Promise<{
  text: string;
  model: string;
  provider: AIProvider;
  role: NewsroomRole;
}> {
  let nimError: string | undefined;

  if (isNimConfigured(role)) {
    try {
      const nimResult = await generateWithNim(role, messages, {
        model: options.model,
        temperature: options.temperature,
        maxTokens: options.maxTokens,
        jsonMode: options.jsonMode,
        timeoutMs: options.timeoutMs,
      });
      return {
        text: nimResult.text,
        model: nimResult.model,
        provider: 'nvidia-nim',
        role,
      };
    } catch (err: any) {
      nimError = err?.message || String(err);
      console.warn(`[AI] NIM (${role}) failed, checking DeepSeek fallback:`, nimError);
    }
  }

  if (isDeepSeekConfigured()) {
    const deepseekModel =
      options.deepseekModel || (role === 'editor' ? 'deepseek-reasoner' : 'deepseek-chat');
    const dsResult = await generateWithDeepSeek(messages as DeepSeekMessage[], {
      model: deepseekModel,
      temperature: options.temperature ?? 0.9,
      maxTokens: options.maxTokens ?? 2000,
      jsonMode: options.jsonMode ?? false,
    });
    return {
      text: dsResult.text,
      model: dsResult.model,
      provider: 'deepseek',
      role,
    };
  }

  if (nimError) {
    throw new Error(`AI generation failed (${role}). NIM error: ${nimError}. DeepSeek fallback not configured.`);
  }
  throw new Error('No AI provider configured. Set NVIDIA_NIM_API_KEY (recommended) or DEEPSEEK_API_KEY.');
}

/**
 * Get AI client - routes through NVIDIA NIM first, then DeepSeek.
 */
export function getAIClient(): AIClient | null {
  if (!isNimConfigured() && !isDeepSeekConfigured()) {
    console.warn('[AI] Neither NVIDIA_NIM_API_KEY nor DEEPSEEK_API_KEY is configured.');
    return null;
  }

  return {
    async generateContent({ contents, generationConfig }, taskType: TaskType = 'default') {
      const messages: NimMessage[] = contents.map((content) => ({
        role: content.role === 'user' ? 'user' : content.role === 'system' ? 'system' : 'assistant',
        content: content.parts.map((part) => part.text).join(''),
      }));

      const jsonMode = generationConfig?.responseMimeType === 'application/json';
      const role = mapTaskToRole(taskType);

      console.log(`[AI] Task: ${taskType} -> Role: ${role}`);

      const result = await generateWithRole(role, messages, {
        temperature: generationConfig?.temperature ?? 0.9,
        maxTokens: generationConfig?.maxOutputTokens ?? (jsonMode ? 2000 : 1500),
        jsonMode,
        deepseekModel: selectModelForTask(taskType),
      });

      return {
        response: {
          text: () => result.text,
        },
      };
    },
  };
}

/**
 * Generate content with automatic role & model selection
 */
export async function generateWithSpecialist(
  client: AIClient,
  taskType: TaskType,
  prompt: string,
  options: {
    temperature?: number;
    jsonMode?: boolean;
    systemPrompt?: string;
  } = {}
): Promise<string> {
  const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];

  if (options.systemPrompt) {
    contents.push({ role: 'system', parts: [{ text: options.systemPrompt }] });
  }

  contents.push({ role: 'user', parts: [{ text: prompt }] });

  const result = await client.generateContent(
    {
      contents,
      generationConfig: {
        temperature: options.temperature ?? 0.9,
        responseMimeType: options.jsonMode ? 'application/json' : undefined,
      },
    },
    taskType
  );

  return result.response.text();
}

/**
 * Simple direct generation - routes via NIM role lane with DeepSeek fallback
 */
export async function generateDirect(
  prompt: string,
  options: {
    systemPrompt?: string;
    model?: DeepSeekModel;
    role?: NewsroomRole;
    temperature?: number;
    maxTokens?: number;
    jsonMode?: boolean;
  } = {}
): Promise<string> {
  const messages: NimMessage[] = [];

  if (options.systemPrompt) {
    messages.push({ role: 'system', content: options.systemPrompt });
  }

  messages.push({ role: 'user', content: prompt });

  const role = options.role || (options.model === 'deepseek-reasoner' ? 'editor' : 'writer');
  const result = await generateWithRole(role, messages, {
    temperature: options.temperature ?? 0.9,
    maxTokens: options.maxTokens,
    jsonMode: options.jsonMode ?? false,
    deepseekModel: options.model,
  });

  return result.text;
}

/**
 * Check AI status - prefers NVIDIA NIM, reports DeepSeek as fallback
 */
export async function checkAIStatus(): Promise<{
  provider: AIProvider | null;
  configured: boolean;
  valid: boolean;
  error?: string;
  nvidiaNim: Awaited<ReturnType<typeof checkNimStatus>>;
  deepseek: Awaited<ReturnType<typeof checkDeepSeekStatus>>;
}> {
  const [nimStatus, deepseekStatus] = await Promise.all([
    checkNimStatus(),
    checkDeepSeekStatus(),
  ]);

  const active: AIProvider | null = nimStatus.configured
    ? 'nvidia-nim'
    : deepseekStatus.configured
      ? 'deepseek'
      : null;

  return {
    provider: active,
    configured: nimStatus.configured || deepseekStatus.configured,
    valid: nimStatus.valid || deepseekStatus.valid,
    error: !nimStatus.valid && !deepseekStatus.valid ? nimStatus.error || deepseekStatus.error : undefined,
    nvidiaNim: nimStatus,
    deepseek: deepseekStatus,
  };
}

export function getActiveProvider(): AIProvider | null {
  if (isNimConfigured()) return 'nvidia-nim';
  if (isDeepSeekConfigured()) return 'deepseek';
  return null;
}

export function getAIInfo(): {
  provider: AIProvider | null;
  model: string;
  configured: boolean;
  models: string[];
  nvidiaNim: ReturnType<typeof getNimInfo>;
} {
  const nimInfo = getNimInfo();
  const dsInfo = getDeepSeekInfo();
  const provider = getActiveProvider();

  const models =
    provider === 'nvidia-nim'
      ? [nimInfo.roles.writer.model, nimInfo.roles.critic.model, nimInfo.roles.editor.model]
      : dsInfo.models;

  return {
    provider,
    model: models.join(' / '),
    configured: nimInfo.configured || dsInfo.configured,
    models,
    nvidiaNim: nimInfo,
  };
}

export function getGeminiModel(): null {
  console.warn('[AI] Gemini support removed. Use NVIDIA NIM or DeepSeek API instead.');
  return null;
}

export function getFreeModelsList(): Array<{ id: string; name: string; personality: string }> {
  return [
    {
      id: 'nvidia/nemotron-3.5-lightning-30b-a3b',
      name: 'Nemotron 3.5 Lightning (Writer)',
      personality: 'Fast 30B MoE for 9-section satirical drafting',
    },
    {
      id: 'stepfun-ai/step-5-preview',
      name: 'Step 5 Preview (Critic / Tea Circle)',
      personality: 'Sharp banter, cast contradictions & sponsored ad breaks',
    },
    {
      id: 'nvidia/nemotron-3-ultra-550b-a55b',
      name: 'Nemotron 3 Ultra 550B (Editor)',
      personality: 'Long-context continuity, canon memory & editorial polish',
    },
    {
      id: 'deepseek-chat',
      name: 'DeepSeek Chat (Fallback)',
      personality: 'Backup fast satire model',
    },
  ];
}

export {
  type DeepSeekModel,
  type DeepSeekMessage,
  type DeepSeekOptions,
  type NewsroomRole,
  type SafetyReview,
  extractJsonString,
  isNimConfigured,
  getNimInfo,
  checkNimStatus,
  isSafetyGuardEnabled,
  reviewForPublication,
  probeLiveRoles,
};
export type { TaskType } from './ai-specialists';
