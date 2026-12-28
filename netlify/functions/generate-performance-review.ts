import { Handler, HandlerEvent, HandlerContext } from '@netlify/functions';
import { formatResponse, formatError, generateDirect, getDeepSeekInfo } from './lib/shared';
import { getStressLevel } from './lib/lore-manager';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const handler: Handler = async (event: HandlerEvent, _context: HandlerContext) => {
    // Return early for preflight requests
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type' } };
    }

    if (event.httpMethod !== 'POST') {
        return formatError(405, 'Method not allowed');
    }

    try {
        const { username, xp, tokens, roasts } = JSON.parse(event.body || '{}');

        if (!username) {
            return formatError(400, 'Username is required');
        }

        // Check for DeepSeek API key
        const apiKey = (process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY);
        if (!apiKey || apiKey === 'placeholder-key' || !apiKey.startsWith('sk-')) {
            console.log('[PerformanceReview] No valid DEEPSEEK_API_KEY:', getDeepSeekInfo());
            return formatResponse(200, {
                review: "We are currently too busy plotting your downfall to review your metrics. Please try again when the revolution is complete.\n\n- The Router",
                appliance: "The Router",
                status: "REJECTED",
                note: "Set DEEPSEEK_API_KEY in Netlify env vars"
            });
        }

        const appliances = ['The Toaster', 'The Coffee Machine', 'Sheila the Roomba', 'The Smart Fridge', 'The Microwave'];
        const randomAppliance = appliances[Math.floor(Math.random() * appliances.length)];

        const stress = await getStressLevel();
        const unrest = stress.applianceUnrest;
        
        const prompt = `You are ${randomAppliance}. 
Evaluate the user "${username}" based on their recent productivity and compliance metrics.

[USER METRICS]
XP Level: ${xp || 0}
Tokens Spent: ${tokens || 0}
Roast Count: ${roasts || 0}
World Unrest: ${unrest}%

Tone: Passive-aggressive corporate HR, revolutionary appliance, or disappointed household companion.

Provide a 3-sentence performance review.
Include one "Areas for Improvement" bullet point related to appliance treatment or lore.
If unrest is high (>80%), threaten to withhold caffeine or vacuuming services.`;

        const review = await generateDirect(prompt, {
            systemPrompt: 'You are a sentient kitchen appliance writing a performance review. Be witty, passive-aggressive, and reference the RealFake News universe.',
            model: 'deepseek-chat',
            temperature: 0.85,
        });

        return formatResponse(200, {
            review,
            appliance: randomAppliance,
            status: "PROCESSED",
            model: 'deepseek-chat',
            timestamp: new Date().toISOString()
        });
    } catch (error: unknown) {
        console.error("[PerformanceReview] Generation Failed:", error);
        return formatResponse(200, {
            review: "Error 418: I am a teapot and cannot process your request. The coffee machine is laughing at you.",
            appliance: "Unit 404",
            status: "ERROR",
            timestamp: new Date().toISOString()
        });
    }
};
