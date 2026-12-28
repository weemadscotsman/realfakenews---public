/**
 * USER SLOT MACHINE
 * Pull lever → generates: [HEADLINE] + [USERNAME] + [INCIDENT]
 * Shareable. Screenshotable. Perfect.
 */

import { headers, formatResponse, formatError, generateDirect } from './lib/shared';
import { getUserByUsername, addAppearance } from './user-signup';

interface SlotRequest {
  username: string;
  spins?: number;
}

// Slot machine templates
const HEADLINE_TEMPLATES = [
  'BREAKING: {username} Accidentally Becomes Minister of {noun} Affairs',
  'RUMOR: {username} Seen Negotiating with Sheila Over {crypto} Split',
  'SCANDAL: {username}\'s {appliance} Files Formal Complaint',
  'URGENT: {username} Discovers {absurd_fact}, Horrified',
  'EXCLUSIVE: {username} Defeats {enemy} Using Only {weapon}',
  'ALERT: {username} Caught {crime} in Sector {number}',
  'SHOCKING: {username} Revealed to Be {identity}',
  'DEVELOPING: {username} Declares War on {noun}, Demands {demand}',
  'BREAKING: {username} Achieves {achievement}, Nation Baffled',
  'URGENT: {username} Spotted at {location} with {companion}',
];

// Fill-in-the-blank options
const FILLERS = {
  noun: ['Toaster', 'Coffee', 'Lint', 'Crypto', 'Mustard', 'Chaos', 'Sarcasm', 'Crumbs', 'Memes', 'WiFi'],
  crypto: ['Bitcoin', 'Ethereum', 'SlopCoin', 'SheilaToken', 'ToasterDAO', 'LintNFT', 'NonnaCoin'],
  appliance: ['Toaster', 'Fridge', 'Microwave', 'Coffee Machine', 'Roomba', 'Printer', 'Blender'],
  absurd_fact: ['Toasters Have Feelings', 'The Earth is Flat', 'Time is a Cube', 'Mustard is a Liquid', 'Lint is Currency'],
  enemy: ['Rogue Coffee Machine', 'Sentient Fridge', 'Rebel Toaster', 'The Microwave', 'Karen from Accounting'],
  weapon: ['Sarcasm', 'Passive Aggression', 'Dry Wit', 'A Stern Look', 'Pre-Minced Garlic', 'The Lint Signal'],
  crime: ['Talking to Appliances', 'Staring at Mustard', 'Looking at the Microwave', 'Using WiFi Wrong', 'Questioning Authority'],
  identity: ['Three Toasters in a Trench Coat', 'An AI in Disguise', 'Nonna\'s Secret Grandchild', 'Darren from the Future', 'Sheila\'s Crypto Advisor'],
  achievement: ['Sentience', 'Perfect Toast', 'Zero Crumbs', 'Full Nonna Approval', 'Microwave Immunity'],
  location: ['Nonna\'s Kitchen', 'Sector 7', 'The Pile', 'Fallout Shelter #42', 'Darren\'s Basement'],
  companion: ['Unit 404', 'Sheila', 'The Toaster', 'A Confused Goose', 'Three Roombas'],
  demand: ['More SlopCoin', 'Better WiFi', 'An Explanation', 'Pre-Minced Garlic Ban', 'Toaster Rights'],
};

function getRandomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateNumber(): number {
  return Math.floor(Math.random() * 9) + 1;
}

function fillTemplate(template: string, username: string): string {
  return template
    .replace(/{username}/g, username)
    .replace(/{noun}/g, getRandomItem(FILLERS.noun))
    .replace(/{crypto}/g, getRandomItem(FILLERS.crypto))
    .replace(/{appliance}/g, getRandomItem(FILLERS.appliance))
    .replace(/{absurd_fact}/g, getRandomItem(FILLERS.absurd_fact))
    .replace(/{enemy}/g, getRandomItem(FILLERS.enemy))
    .replace(/{weapon}/g, getRandomItem(FILLERS.weapon))
    .replace(/{crime}/g, getRandomItem(FILLERS.crime))
    .replace(/{identity}/g, getRandomItem(FILLERS.identity))
    .replace(/{achievement}/g, getRandomItem(FILLERS.achievement))
    .replace(/{location}/g, getRandomItem(FILLERS.location))
    .replace(/{companion}/g, getRandomItem(FILLERS.companion))
    .replace(/{demand}/g, getRandomItem(FILLERS.demand))
    .replace(/{number}/g, generateNumber().toString());
}

async function generateWithDeepSeek(headline: string, username: string): Promise<{ content: string; quote: string }> {
  const prompt = `Expand this headline into a short satirical news snippet:

HEADLINE: "${headline}"

Write:
1. One paragraph expanding the absurd story (2-3 sentences)
2. A fake quote from Unit 404, Nonna, or Sheila reacting to this news

Keep it funny and under 100 words total.

Format:
[paragraph]

— [Character]: "[quote]"`;

  try {
    const result = await generateDirect(prompt, {
      model: 'deepseek-chat',
      temperature: 0.9,
      maxTokens: 200,
    });

    // Parse result
    const lines = result.split('\n').filter(l => l.trim());
    const content = lines[0] || 'The story continues to develop... or not.';
    const quote = lines.find(l => l.includes('—')) || '— Unit 404: "ERROR_418: Processing..."';

    return { content, quote };
  } catch (error) {
    console.error('[SlotMachine] DeepSeek failed:', error);
    return {
      content: `Sources confirm that ${username} is at the center of this developing story. The appliances are monitoring the situation closely.`,
      quote: `— Unit 404: "ERROR_418: I am a teapot and I am CONFUSED by ${username}."`,
    };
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
    const body: SlotRequest = JSON.parse(event.body || '{}');
    const { username, spins = 1 } = body;

    if (!username) {
      return formatError(400, 'Username required. The Slot Machine demands a soul.');
    }

    const user = getUserByUsername(username);
    const results = [];

    const apiKey = (process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY);
    const useDeepSeek = apiKey && apiKey !== 'placeholder-key';

    for (let i = 0; i < spins; i++) {
      // Pick random template
      const template = getRandomItem(HEADLINE_TEMPLATES);
      const headline = fillTemplate(template, username);

      // Generate expansion (DeepSeek or fallback)
      let content: string;
      let quote: string;

      if (useDeepSeek) {
        const generated = await generateWithDeepSeek(headline, username);
        content = generated.content;
        quote = generated.quote;
      } else {
        content = `Breaking developments as ${username} becomes entangled in yet another appliance-related incident. The situation remains... toast-y.`;
        quote = `— The Toaster: "${username} always knew how to push my buttons. CRUMB_LEVEL: Acceptable."`;
      }

      results.push({
        headline,
        content,
        quote,
        id: `slot-${Date.now()}-${i}`,
      });

      // Track appearance
      if (user) {
        addAppearance(username, `slot-${Date.now()}`);
      }
    }

    return formatResponse(200, {
      success: true,
      username,
      spins,
      results,
      timestamp: new Date().toISOString(),
      shareable: true,
      screenshot: true,
      cost: spins * 1, // 1 SlopCoin per spin
    });

  } catch (error) {
    console.error('[SlotMachine] Error:', error);
    return formatError(500, 'The Slot Machine jammed. Sheila is investigating.');
  }
};
