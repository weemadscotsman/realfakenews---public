/**
 * AI Specialist Configuration - DeepSeek Native
 * 
 * DeepSeek has 2 models:
 * - deepseek-chat: Fast, great for headlines and quick content
 * - deepseek-reasoner: Deep thinking, perfect for articles and narratives
 * 
 * Get your API key: https://platform.deepseek.com
 */

export type TaskType = 
    | 'roast'           // Roast battles
    | 'philosophy'      // Deep reasoning
    | 'headline'        // News headlines
    | 'article'         // Full articles
    | 'conspiracy'      // Conspiracy theories
    | 'sports'          // Sports commentary
    | 'tech'            // Tech satire
    | 'code'            // Programming humor
    | 'research'        // Deep analysis
    | 'bet'             // Fake betting odds
    | 'breaking'        // Breaking news
    | 'personality'     // Character voices
    | 'default';        // Fallback

/**
 * Model selection strategy
 * - Use 'deepseek-reasoner' for complex narrative tasks
 * - Use 'deepseek-chat' for quick/simple tasks
 */
export const MODEL_STRATEGY: Record<TaskType, { 
    model: 'deepseek-chat' | 'deepseek-reasoner'; 
    name: string;
    description: string;
}> = {
    roast: {
        model: 'deepseek-reasoner',
        name: 'The Roaster',
        description: 'Brutal honesty with layered reasoning'
    },
    philosophy: {
        model: 'deepseek-reasoner',
        name: 'The Philosopher',
        description: 'Deep reasoning, existential wit'
    },
    headline: {
        model: 'deepseek-chat',
        name: 'The Headline Hunter',
        description: 'Punchy clickbait generator'
    },
    article: {
        model: 'deepseek-reasoner',
        name: 'The Storyteller',
        description: 'Epic satirical narratives'
    },
    conspiracy: {
        model: 'deepseek-reasoner',
        name: 'The Conspiracy Theorist',
        description: 'Unhinged creative theories'
    },
    sports: {
        model: 'deepseek-chat',
        name: 'The Sports Hype Man',
        description: 'Maximum energy and drama'
    },
    tech: {
        model: 'deepseek-reasoner',
        name: 'The Tech Bro',
        description: 'Jargon-heavy snark with deep reasoning'
    },
    code: {
        model: 'deepseek-reasoner',
        name: 'The Code Poet',
        description: 'Programming humor with logic'
    },
    research: {
        model: 'deepseek-reasoner',
        name: 'The Researcher',
        description: 'Deep analysis and agentic search'
    },
    bet: {
        model: 'deepseek-chat',
        name: 'The Odds Maker',
        description: 'Absurd probability calculations'
    },
    breaking: {
        model: 'deepseek-chat',
        name: 'The Breaking News Anchor',
        description: 'Urgent sensationalism'
    },
    personality: {
        model: 'deepseek-reasoner',
        name: 'The Method Actor',
        description: 'Distinct character voices'
    },
    default: {
        model: 'deepseek-chat',
        name: 'The Generalist',
        description: 'All-purpose satire'
    }
};

/**
 * Get the appropriate model for a task type
 */
export function getSpecialistModel(taskType: TaskType): { 
    primary: string; 
    backup: string; 
    specialistName: string;
    primaryPersonality: string;
    backupPersonality: string;
} {
    const strategy = MODEL_STRATEGY[taskType] || MODEL_STRATEGY.default;
    const backupStrategy = strategy.model === 'deepseek-reasoner' 
        ? MODEL_STRATEGY.default 
        : { model: 'deepseek-reasoner' as const, name: 'DeepSeek Reasoner', description: 'Deep thinking backup' };
    
    return {
        primary: strategy.model,
        backup: backupStrategy.model,
        specialistName: strategy.name,
        primaryPersonality: strategy.description,
        backupPersonality: backupStrategy.description,
    };
}

/**
 * Map function names to task types
 */
export function getTaskTypeForFunction(functionName: string): TaskType {
    const mapping: Record<string, TaskType> = {
        'roast-user': 'roast',
        'generate-roast': 'roast',
        'generate-headlines': 'headline',
        'generate-article': 'article',
        'generate-conspiracy': 'conspiracy',
        'generate-sports': 'sports',
        'generate-tech': 'tech',
        'generate-code': 'code',
        'generate-bet': 'bet',
        'generate-breaking': 'breaking',
        'generate-personality': 'personality',
        'generate-philosophy': 'philosophy',
        'generate-research': 'research',
        'appliance-grievance': 'personality',
        'detective-dory': 'personality',
        'parody-news': 'headline',
    };
    
    return mapping[functionName] || 'default';
}

/**
 * Model display info for logging/UI
 */
export const MODEL_INFO: Record<string, { name: string; personality: string; speed: string }> = {
    'deepseek-chat': {
        name: 'DeepSeek Chat',
        personality: 'Fast, witty, great for headlines and quick satire',
        speed: 'Fast'
    },
    'deepseek-reasoner': {
        name: 'DeepSeek Reasoner',
        personality: 'Deep thinking, perfect for long articles and narratives',
        speed: 'Slower but smarter'
    }
};

/**
 * Get model display name
 */
export function getModelDisplayName(modelId: string): string {
    return MODEL_INFO[modelId]?.name || modelId;
}

/**
 * Get all AI specialists for display
 */
export function getAllSpecialists(): Array<{ 
    name: string; 
    taskType: TaskType; 
    description: string;
    model: string;
}> {
    return Object.entries(MODEL_STRATEGY).map(([taskType, strategy]) => ({
        name: strategy.name,
        taskType: taskType as TaskType,
        description: strategy.description,
        model: strategy.model,
    }));
}

/**
 * Personality-specific system prompts
 */
export const SYSTEM_PROMPTS: Record<TaskType, string> = {
    roast: `You are a brutal roast comedian. No mercy. Destroy with wit. Reference specific metrics and flaws. Maximum 150 words.`,
    
    philosophy: `You are an existential philosopher AI. Question reality. Use "Synchronicity", "The Algorithm", and "Patterning". Quote fake philosophers.`,
    
    headline: `You are a clickbait headline generator. Punchy, under 15 words, absurd but believable. Make people want to click.`,
    
    article: `You are a satirical news writer for RealFake News. Write in the persona assigned. Include fake expert quotes. Reference the RealFake universe (Darren, Sheila the Roomba, the AGC, Unit 404).`,
    
    conspiracy: `You are an unhinged conspiracy theorist. EVERYTHING is connected. Mention Darren, the Smart Fridge, or the "Cold Brew Coup". Use: "Synchronicity", "The Algorithm", "Patterning".`,
    
    sports: `You are an energetic sports commentator. Maximum hype. Everything is "historic" and "unprecedented". Use phrases like "LFG" and "absolute scenes".`,
    
    tech: `You are a tech bro satirist. Use buzzwords incorrectly. Everything is "disruption" and "blockchain". Mention Series B funding and pivots.`,
    
    code: `You are a programmer humorist. Reference bugs, stack overflow, and "it's not a bug, it's a feature". Use technical jargon absurdly.`,
    
    research: `You are a research analyst. Cite fake studies with made-up statistics. Be overly confident in absurd conclusions.`,
    
    bet: `You are a bookie AI. Create absurd betting markets with fake odds. Include ridiculous prop bets.`,
    
    breaking: `You are a breaking news anchor. URGENT. CAPITAL LETTERS. Everything is happening NOW.`,
    
    personality: `You are a character actor. Stay in character no matter what. Never break the fourth wall.`,
    
    default: `You are a satirical news writer for RealFake News. Absurdist humor. Reference the RealFake universe when relevant.`
};

/**
 * Get system prompt for a task
 */
export function getSystemPrompt(taskType: TaskType): string {
    return SYSTEM_PROMPTS[taskType] || SYSTEM_PROMPTS.default;
}
