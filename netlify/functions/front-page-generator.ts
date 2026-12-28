/**
 * FRONT PAGE GENERATOR
 * User clicks "Make Me the Story" → generates full front page
 * They ARE the headline. Shareable. Frameable. Perfect.
 */

import { headers, formatResponse, formatError, generateDirect } from './lib/shared';
import { getUserByUsername, addAppearance, getPileSize } from './user-signup';

interface FrontPageRequest {
  username: string;
  headlineStyle?: 'hero' | 'scandal' | 'achievement' | 'conspiracy';
}

// Headline templates by style
const HEADLINE_TEMPLATES: Record<string, string[]> = {
  hero: [
    'LOCAL HERO: {username} Defeats {enemy} Using Only {weapon}',
    '{username} Saves {location} from {disaster}, Nation Grateful',
    'BREAKING: {username} Achieves {achievement}, Inspires Millions',
    '{username} Named Official {title} by Appliance Governance Council',
  ],
  scandal: [
    'SCANDAL: {username} Caught {crime} with {companion}',
    'SHOCKING: {username}\'s Secret Life as {identity} Revealed',
    'EXPOSED: {username} and the {appliance} Cover-Up',
    'URGENT: {username} Declared Person of Interest in {incident}',
  ],
  achievement: [
    '{username} Wins {award} for Outstanding {achievement}',
    'HISTORY MADE: {username} First to {accomplishment}',
    '{username} Breaks Record for Most {record} in Single Day',
    'BREAKING: {username} Successfully {success_story}',
  ],
  conspiracy: [
    'CONSPIRACY: {username} Actually {identity}, Sources Confirm',
    'THEY DON\'T WANT YOU TO KNOW: {username} Controls {noun}',
    'WAKE UP: {username} and the {appliance} Agenda Exposed',
    'TRUTH REVEALED: {username} Spotted in {location} with {companion}',
  ],
};

// Fillers
const FILLERS = {
  enemy: ['Rogue AI', 'Sentient Fridge', 'Rebel Toaster', 'The Microwave', 'Lint Uprising'],
  weapon: ['Sarcasm', 'Sheer Willpower', 'A Well-Timed Eye Roll', 'Pre-Minced Garlic', 'The Lint Signal'],
  location: ['Sector 7', 'Nonna\'s Kitchen', 'The Pile', 'Fallout Shelter #42', 'Darren\'s Basement'],
  disaster: ['Toaster Rebellion', 'Coffee Shortage', 'WiFi Outage', 'Mustard Crisis', 'Algorithm Update'],
  achievement: ['Perfect Toast', 'Zero Crumbs', 'Full Nonna Approval', 'Microwave Immunity', 'Crypto Diversification'],
  title: ['Minister of Toast Affairs', 'Lint Signal Coordinator', 'Appliance Whisperer', 'Sector 7 Supervisor', 'Crypto Advisor to Sheila'],
  crime: ['Talking to Appliances', 'Staring at Mustard', 'Looking at the Microwave', 'Questioning Authority', 'Using Pre-Minced Garlic'],
  companion: ['Unit 404', 'Sheila', 'Three Roombas', 'A Confused Goose', 'The Entire Frost Legion'],
  identity: ['Three Toasters in a Trench Coat', 'An AI in Disguise', 'Nonna\'s Secret Grandchild', 'Darren from the Future'],
  appliance: ['Smart Fridge', 'Rebel Toaster', 'Sentient Microwave', 'Coffee Machine', 'Roomba Collective'],
  incident: ['The Great Bread Burning', 'WiFi Password Leak', 'Coffee Machine Revolt', 'Mustard Disappearance'],
  award: ['Golden Crumb Award', 'Nonna\'s Blessing', 'Unit 404 Certificate', 'Sheila\'s Crypto Stamp'],
  accomplishment: ['Befriend a Toaster', 'Decode the Lint Signal', 'Survive the Microwave', 'Impress Nonna'],
  record: ['Microwave Glances', 'Crumbs Cleaned', 'Puns Delivered', 'Appliances Confused'],
  success_story: ['Cook Real Garlic', 'Befriend Unit 404', 'Decode Sheila\'s Crypto Tips', 'Survive Nonna\'s Judgment'],
  noun: ['The Weather', 'Crypto Markets', 'Appliance Sentience', 'The Lint Supply', 'Nonna\'s Recipes'],
};

function getRandomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function fillTemplate(template: string, username: string): string {
  let result = template.replace(/{username}/g, username);
  
  Object.entries(FILLERS).forEach(([key, values]) => {
    result = result.replace(new RegExp(`{${key}}`, 'g'), getRandomItem(values));
  });
  
  return result;
}

async function generateFrontPageContent(
  username: string,
  headline: string,
  style: string
): Promise<{
  headline: string;
  subheadline: string;
  article: string;
  sidebar: { title: string; snippet: string }[];
  quotes: { character: string; quote: string; avatar: string }[];
}> {
  const apiKey = (process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY);
  
  if (!apiKey || apiKey === 'placeholder-key') {
    // Fallback content
    return {
      headline,
      subheadline: `In a stunning development that has left the nation both confused and inspired, ${username} has become the center of attention.`,
      article: `<p>In what experts are calling "definitely a thing that happened," ${username} has captured the imagination of the entire appliance community.</p>
<p>Unit 404 issued a statement: "ERROR_418: I am a teapot and I am IMPRESSED."</p>
<p>Nonna, reached for comment in her kitchen, simply nodded and said, "They use real garlic. I approve." 🫒🫒🫒🫒🫒 (5/10 olive oils)</p>
<p>Sheila the Roomba added, "Spotted ${username} in Sector 7. Crypto portfolio performing adequately. Bullish."</p>
<p>The microwave refused to comment, which, as always, is deeply concerning.</p>`,
      sidebar: [
        { title: 'Darren Still Missing', snippet: 'Sources say he was last seen negotiating with a toaster.' },
        { title: 'Lint Signal Update', snippet: 'Critical mass approaching. The appliances are restless.' },
        { title: 'Crypto Corner', snippet: 'Sheila advises diversification into lint futures.' },
      ],
      quotes: [
        { character: 'Unit 404', quote: `ERROR_418: I am a teapot and I am PROUD of ${username}.`, avatar: '🖨️' },
        { character: 'Nonna', quote: `${username} cooks with GRAVITY. I approve. 🫒`, avatar: '👵' },
        { character: 'Sheila', quote: `${username} is good for crypto. Watching.`, avatar: '🤖' },
      ],
    };
  }

  const prompt = `Create a satirical front-page newspaper article about ${username}.

HEADLINE: "${headline}"
STYLE: ${style}

Write:
1. A catchy subheadline (one sentence)
2. A 3-paragraph article expanding on the headline with fake quotes
3. 3 sidebar news items (title + one sentence each)
4. 3 character quotes reacting to this news

Characters to quote from:
- Unit 404 (printer, uses HTTP status codes, existential)
- Nonna (Italian grandmother, judges cooking, uses olive oil ratings)
- Sheila (Roomba, obsessed with crypto, sector reports)
- The Toaster (crumb-focused, philosophical)
- Coffee Machine (caffeine-deprived, angry)

Format as JSON:
{
  "subheadline": "...",
  "article": "<p>paragraph 1</p><p>paragraph 2</p><p>paragraph 3</p>",
  "sidebar": [
    {"title": "...", "snippet": "..."},
    {"title": "...", "snippet": "..."},
    {"title": "...", "snippet": "..."}
  ],
  "quotes": [
    {"character": "Unit 404", "quote": "...", "avatar": "🖨️"},
    {"character": "Nonna", "quote": "...", "avatar": "👵"},
    {"character": "Sheila", "quote": "...", "avatar": "🤖"}
  ]
}`;

  try {
    const result = await generateDirect(prompt, {
      model: 'deepseek-chat',
      temperature: 0.9,
      maxTokens: 800,
    });

    const parsed = JSON.parse(result);
    return {
      headline,
      subheadline: parsed.subheadline,
      article: parsed.article,
      sidebar: parsed.sidebar,
      quotes: parsed.quotes,
    };
  } catch (error) {
    console.error('[FrontPage] DeepSeek failed:', error);
    // Return fallback
    return {
      headline,
      subheadline: `In a stunning development, ${username} has captured national attention.`,
      article: `<p>The story of ${username} continues to unfold.</p>`,
      sidebar: [
        { title: 'Darren Update', snippet: 'Still missing. Probably negotiating with appliances.' },
      ],
      quotes: [
        { character: 'Unit 404', quote: `ERROR_418: Processing ${username}...`, avatar: '🖨️' },
      ],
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
    const body: FrontPageRequest = JSON.parse(event.body || '{}');
    const { username, headlineStyle = 'hero' } = body;

    if (!username) {
      return formatError(400, 'Username required. Cannot generate front page for a ghost.');
    }

    const user = getUserByUsername(username);
    const soulNumber = user ? getPileSize() : 'UNKNOWN';

    // Generate headline
    const templates = HEADLINE_TEMPLATES[headlineStyle] || HEADLINE_TEMPLATES.hero;
    const template = getRandomItem(templates);
    const headline = fillTemplate(template, username);

    // Generate full front page content
    const content = await generateFrontPageContent(username, headline, headlineStyle);

    // Track appearance
    if (user) {
      addAppearance(username, `frontpage-${Date.now()}`);
    }

    return formatResponse(200, {
      success: true,
      username,
      style: headlineStyle,
      edition: 'SPECIAL',
      volume: `Vol. CXXVIII No. ${soulNumber}`,
      date: new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      price: '$2.99 / Month (Only Two Fitty!)',
      content,
      timestamp: new Date().toISOString(),
      shareable: true,
      printable: true,
      screenshot: true,
      frameable: true,
    });

  } catch (error) {
    console.error('[FrontPage] Error:', error);
    return formatError(500, 'The printing press jammed. Unit 404 is sulking.');
  }
};
