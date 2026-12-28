/**
 * NONNA'S KITCHEN - CONFESSION SYSTEM
 * Users submit confessions. Nonna judges.
 * Rating: 0-10 olive oils 🫒
 */

import { headers, formatResponse, formatError, generateDirect } from './lib/shared';
import { getUserByUsername } from './user-signup';

interface ConfessionRequest {
  username: string;
  confession: string;
}

// Sins that Nonna judges harshly
const CARDINAL_SINS = [
  'pre-minced garlic',
  'jarred sauce',
  'store-bought pasta',
  'microwave usage',
  'not tasting while cooking',
  'wrong pasta shape for sauce',
  'ketchup on pasta',
  'pineapple on pizza (debated)',
  'not respecting the garlic',
  'using dull knives',
];

// Virtues that Nonna appreciates
const VIRTUES = [
  'fresh garlic',
  'homemade sauce',
  'handmade pasta',
  'tasting while cooking',
  'proper pasta shape',
  'respecting ingredients',
  'sharp knives',
  'cooking with love',
  'feeding others',
  'using gravity',
];

function analyzeConfession(confession: string): {
  rating: number;
  comment: string;
  detectedSins: string[];
  detectedVirtues: string[];
} {
  const lower = confession.toLowerCase();
  let rating = 5; // Default neutral
  const detectedSins: string[] = [];
  const detectedVirtues: string[] = [];

  // Check for sins
  CARDINAL_SINS.forEach(sin => {
    if (lower.includes(sin)) {
      detectedSins.push(sin);
      rating -= 2;
    }
  });

  // Check for virtues
  VIRTUES.forEach(virtue => {
    if (lower.includes(virtue)) {
      detectedVirtues.push(virtue);
      rating += 2;
    }
  });

  // Clamp rating
  rating = Math.max(0, Math.min(10, rating));

  // Generate Nonna's comment
  let comment = '';
  if (rating <= 2) {
    comment = "Mamma mia... Your ancestors weep. My heart, it breaks.";
  } else if (rating <= 4) {
    comment = "You try. But you need more practice. Come Sunday, I teach you.";
  } else if (rating <= 6) {
    comment = "Acceptable. Not great. But acceptable. You survive my kitchen.";
  } else if (rating <= 8) {
    comment = "Good! You understand. The garlic, you respect it. I am... pleased.";
  } else {
    comment = "Perfetto! You cook with GRAVITY! My ancestors smile! Bravo!";
  }

  return { rating, comment, detectedSins, detectedVirtues };
}

async function generateNonnaVerdict(
  username: string,
  confession: string,
  rating: number
): Promise<string> {
  const apiKey = (process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY);
  
  if (!apiKey || apiKey === 'placeholder-key') {
    // Fallback verdict
    const oliveOils = '🫒'.repeat(rating);
    return `
╔═══════════════════════════════════════════════════════════╗
║  🫒 NONNA'S VERDICT: ${username.toUpperCase()} 🫒                ║
╠═══════════════════════════════════════════════════════════╣
║                                                           ║
║  Your confession:                                         ║
║  "${confession.substring(0, 50)}..."                     ║
║                                                           ║
║  Nonna has considered your words.                       ║
║                                                           ║
║  RATING: ${oliveOils} (${rating}/10)                      ║
║                                                           ║
║  "${analyzeConfession(confession).comment}"              ║
║                                                           ║
║  — Nonna                                                 ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝`;
  }

  const prompt = `You are Nonna, an Italian grandmother who judges cooking confessions.

USERNAME: ${username}
CONFESSION: "${confession}"
RATING: ${rating}/10 olive oils

Write Nonna's verdict in this exact format:

╔═══════════════════════════════════════════════════════════╗
║  🫒 NONNA'S VERDICT: [USERNAME] 🫒                       ║
╠═══════════════════════════════════════════════════════════╣
║                                                           ║
║  [Her reaction in broken English with Italian phrases]   ║
║                                                           ║
║  RATING: [olive oil emojis] ([rating]/10)                ║
║                                                           ║
║  — Nonna                                                 ║
╚═══════════════════════════════════════════════════════════╝

Make it judgmental but loving. Use phrases like:
- "Mamma mia"
- "My ancestors"
- "The garlic"
- "Gravity"
- Sunday dinner references`;

  try {
    const result = await generateDirect(prompt, {
      model: 'deepseek-chat',
      temperature: 0.9,
      maxTokens: 300,
    });
    return result;
  } catch (error) {
    const oliveOils = '🫒'.repeat(rating);
    return `Nonna's Verdict: ${oliveOils} (${rating}/10)\n\n${analyzeConfession(confession).comment}`;
  }
}

export const handler = async (event: { httpMethod: string; body?: string }) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return formatError(405, 'Method not allowed');
  }

  try {
    const body: ConfessionRequest = JSON.parse(event.body || '{}');
    const { username, confession } = body;

    if (!username || !confession) {
      return formatError(400, 'Username and confession required. Nonna waits.');
    }

    if (confession.length < 10) {
      return formatError(400, 'Confession too short. Nonna needs details to judge.');
    }

    if (confession.length > 500) {
      return formatError(400, 'Confession too long. Nonna falls asleep reading.');
    }

    const user = getUserByUsername(username);

    // Analyze confession
    const analysis = analyzeConfession(confession);

    // Generate Nonna's verdict
    const verdict = await generateNonnaVerdict(username, confession, analysis.rating);

    console.log(`[Nonna] ${username} confessed. Rating: ${analysis.rating}/10`);

    return formatResponse(200, {
      success: true,
      username,
      confession: confession.substring(0, 100) + '...',
      rating: analysis.rating,
      oliveOils: '🫒'.repeat(analysis.rating),
      verdict,
      sins: analysis.detectedSins,
      virtues: analysis.detectedVirtues,
      comment: analysis.comment,
      timestamp: new Date().toISOString(),
      shareable: true,
      screenshot: true,
    });

  } catch (error) {
    console.error('[Nonna] Judgment failed:', error);
    return formatError(500, 'Nonna is napping. Try again later.');
  }
};
