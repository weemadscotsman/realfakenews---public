/**
 * Shared utilities for Netlify functions
 *
 * NVIDIA NIM 3-Role Primary + DeepSeek Fallback
 */

export {
  getAIClient,
  getActiveProvider,
  getAIInfo,
  getFreeModelsList,
  type AIProvider,
  type TaskType,
  type NewsroomRole,
  generateWithSpecialist,
  generateWithRole,
  generateDirect,
  checkAIStatus,
  extractJsonString,
  isNimConfigured,
  getNimInfo,
  checkNimStatus,
  isSafetyGuardEnabled,
  reviewForPublication,
  probeLiveRoles,
  type SafetyReview,
} from './ai-client';

export {
  generateWithDeepSeek,
  quickGenerate,
  checkDeepSeekStatus,
  getDeepSeekInfo,
  selectModelForTask,
  type DeepSeekModel,
  type DeepSeekMessage,
  type DeepSeekOptions,
  type DeepSeekResponse,
} from './deepseek-client';

export const headers = {
  'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-newsroom-secret',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Content-Type': 'application/json',
};

export const formatResponse = (statusCode: number, body: any, extraHeaders: Record<string, string> = {}) => ({
  statusCode,
  headers: { ...headers, ...extraHeaders },
  body: JSON.stringify(body),
});

export const formatError = (statusCode: number, message: string, details?: any) =>
  formatResponse(statusCode, { error: message, details: details ? String(details) : undefined });

export function safeJsonParse<T>(text: string, fallback: T): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

export function sanitizePrompt(text: string): string {
  return text.replace(/[<>]/g, '').slice(0, 5000);
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      if (
        error instanceof Error &&
        (error.message.includes('Invalid API key') ||
          error.message.includes('401') ||
          error.message.includes('403'))
      ) {
        throw error;
      }

      const delay = baseDelay * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError || new Error('Max retries exceeded');
}
