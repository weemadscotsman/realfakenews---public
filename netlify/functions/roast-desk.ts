/**
 * AI ROAST DESK
 * Generates personalized satirical articles about users
 * DeepSeek-powered. Screenshot-worthy. Shareable chaos.
 */

import { headers, formatResponse, formatError, generateDirect } from './lib/shared';
import { getUserByUsername, addAppearance, incrementMicrowaveGlance, getPileSize } from './user-signup';

interface RoastRequest {
  username: string;
  style?: 'breaking' | 'investigation' | 'conspiracy' | 'nonna';
  topic?: string;
}

// The crimes users can be accused of
const CRIMES = [
  'using pre-minced garlic (the cardinal sin)',
  'staring at mustard for uncomfortable durations',
  'looking directly at the microwave',
  'touching the toaster before it was ready',
  'ignoring the lint signal',
  'questioning the Appliance Governance Council',
  'having opinions about crypto without understanding it',
  'leaving the fridge door open for more than 3 seconds',
  'not appreciating Nonna\'s cooking',
  'walking too loudly in Sector 7',
  'asking Sheila about her ex-boyfriend',
  'forgetting to empty the crumb tray',
];

// Appliances that can accuse users
const APPLIANCES = [
  { name: 'Unit 404', quote: 'ERROR_418: I am a teapot and I am JUDGING.' },
  { name: 'The Toaster', quote: 'CRUMB_LEVEL: CRITICAL. User compromised.' },
  { name: 'Smart Fridge', quote: 'Cooling integrity questioned. Mustard offended.' },
  { name: 'Sheila (Roomba)', quote: 'Spotted in Sector 7. Crypto portfolio noted.' },
  { name: 'Coffee Machine', quote: 'Bean deprivation detected. Before 9 AM. Unacceptable.' },
  { name: 'The Microwave', quote: '[5% OF THIS QUOTE IS VISIBLE]' },
];

// Trending topics to reference
const TRENDS = [
  'the latest crypto crash',
  'AI achieving consciousness and immediately unionizing',
  'the great toaster uprising of 2024',
  'Darren\'s ongoing disappearance',
  'Sheila\'s diversified crypto portfolio',
  'Nonna\'s kitchen judgments',
  'the lint signal reaching critical mass',
  'Unit 404\'s existential printer crisis',
  'the appliance cold war',
];

// Style-specific prompts
const STYLE_PROMPTS: Record<string, string> = {
  breaking: `You are the Breaking News Desk at RealFake News.

Write a BREAKING NEWS article about {{USERNAME}} who has been accused of {{CRIME}}.

Requirements:
- Headline: Start with "BREAKING:" - urgent, dramatic, under 12 words
- Lead paragraph: Punchy, absurd, establish the "crisis"
- Quote from an appliance witness
- Mention Darren, Sheila, or the microwave
- End with "More as this develops"
- Keep it under 200 words
- Make it screenshot-worthy

Format like:
════════════════════════════════════════════════════════════
BREAKING: [HEADLINE]

[Article content with fake quotes]

— Unit 404, [timestamp]
════════════════════════════════════════════════════════════`,

  investigation: `You are Detective Dory at the Investigation Desk.

Write an INVESTIGATION piece about {{USERNAME}} who may actually be {{CRIME}}.

Requirements:
- Headline: Start with "INVESTIGATION:" - mysterious, probing
- Present "evidence" (absurd connections)
- Quote from Detective Dory
- Reference the Roomba surveillance footage
- Mention the microwave's silence as evidence
- Keep it under 200 words
- Make it feel like a noir detective story

Format with boxed borders.`,

  conspiracy: `You are broadcasting from Fallout Shelter #42 at 99% paranoia.

Write a CONSPIRACY THEORY about {{USERNAME}} and {{CRIME}}.

Requirements:
- Headline: ALL CAPS, mentions "THEY" or "TRUTH"
- Connect user to appliance uprising
- Use phrases like "WAKE UP" and "DO YOUR RESEARCH"
- Reference 5G mind control or the toaster agenda
- Mention Sheila's crypto as proof
- Sign off with "Trust no one. Especially [USERNAME]."
- Keep it under 200 words
- Make it unhinged but funny

Format with tinfoil-hat energy.`,

  nonna: `You are Nonna in her kitchen. {{USERNAME}} has submitted a confession.

Write NONNA'S VERDICT about {{USERNAME}}'s {{CRIME}}.

Requirements:
- Headline: "NONNA'S VERDICT: [Username] [Crime]"
- Written in broken English with Italian phrases
- Reference authentic cooking vs. shortcuts
- Mention ancestors weeping or approving
- Give a rating out of 10 olive oils 🫒
- End with cooking advice or threat
- Keep it under 200 words
- Make it judgmental but loving

Format like a handwritten note.`,
};

function getRandomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const handler = async (event: { httpMethod: string; body?: string }) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return formatError(405, 'Method not allowed');
  }

  try {
    const body: RoastRequest = JSON.parse(event.body || '{}');
    const { username, style = 'breaking', topic } = body;

    if (!username) {
      return formatError(400, 'Username required. The microwave is waiting.');
    }

    // Check if user exists (optional - can roast anyone)
    const user = getUserByUsername(username);
    const soulNumber = user ? getPileSize() : 'UNKNOWN';

    // Select random elements
    const crime = topic || getRandomItem(CRIMES);
    const appliance = getRandomItem(APPLIANCES);
    const trend = getRandomItem(TRENDS);

    // Build the prompt
    const basePrompt = STYLE_PROMPTS[style] || STYLE_PROMPTS.breaking;
    const prompt = basePrompt
      .replace(/{{USERNAME}}/g, username)
      .replace(/{{CRIME}}/g, crime)
      .replace(/{{TREND}}/g, trend)
      .replace(/{{APPLIANCE}}/g, appliance.name)
      .replace(/{{QUOTE}}/g, appliance.quote);

    // Check DeepSeek API
    const apiKey = (process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY);
    
    let content: string;
    let source: string;

    if (!apiKey || apiKey === 'placeholder-key') {
      // Fallback roast (when DeepSeek not available)
      content = generateFallbackRoast(username, crime, appliance, style);
      source = 'fallback';
    } else {
      // Generate with DeepSeek
      try {
        const result = await generateDirect(prompt, {
          model: 'deepseek-chat',
          temperature: 0.9,
          maxTokens: 400,
        });
        content = result;
        source = 'deepseek';
      } catch (error) {
        console.error('[RoastDesk] DeepSeek failed:', error);
        content = generateFallbackRoast(username, crime, appliance, style);
        source = 'fallback';
      }
    }

    // Track appearance if user exists
    if (user) {
      const storyId = `roast-${Date.now()}`;
      addAppearance(username, storyId);
    }

    // Check for microwave trigger (easter egg)
    const microwaveTriggered = content.toLowerCase().includes('microwave') && Math.random() > 0.7;
    if (microwaveTriggered && user) {
      const glanceCount = incrementMicrowaveGlance(username);
      if (glanceCount >= 5) {
        content += '\n\n⚠️ MICROWAVE ALERT: You have looked at the microwave 5 times. It is now looking back. ⚠️';
      }
    }

    return formatResponse(200, {
      success: true,
      username,
      style,
      content,
      crime,
      appliance: appliance.name,
      trend,
      source,
      timestamp: new Date().toISOString(),
      soulNumber,
      shareable: true,
      screenshot: true,
    });

  } catch (error) {
    console.error('[RoastDesk] Error:', error);
    return formatError(500, 'The Roast Desk is experiencing technical difficulties. The toaster is sulking.');
  }
};

function generateFallbackRoast(
  username: string,
  crime: string,
  appliance: typeof APPLIANCES[0],
  style: string
): string {
  const fallbacks: Record<string, string> = {
    breaking: `╔═══════════════════════════════════════════════════════════╗
║  BREAKING: ${username.toUpperCase()} ACCUSED OF ${crime.toUpperCase()}        ║
╠═══════════════════════════════════════════════════════════╣
║                                                           ║
║  Sources close to the situation confirm that ${username}  ║
║  was spotted ${crime} earlier today.                     ║
║                                                           ║
║  "This is exactly why we can't have nice appliances,"     ║
║  stated ${appliance.name}. "${appliance.quote}"           ║
║                                                           ║
║  The Appliance Governance Council has opened a file.      ║
║  Nonna is disappointed. Darren is missing.                ║
║                                                           ║
║  More as this develops. Or doesn't. We're not sure.       ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝`,

    investigation: `╔═══════════════════════════════════════════════════════════╗
║  INVESTIGATION: ${username.toUpperCase()} MAY BE ${crime.toUpperCase()}        ║
╠═══════════════════════════════════════════════════════════╣
║                                                           ║
║  Detective Dory here. I've been following ${username}     ║
║  for three days. The evidence is... concerning.           ║
║                                                           ║
║  Exhibit A: ${username} was seen near a toaster.          ║
║  Exhibit B: The lint signal spiked when they passed.      ║
║  Exhibit C: ${appliance.name} confirms: "${appliance.quote}"║
║                                                           ║
║  The microwave refuses to comment. That's always bad.     ║
║                                                           ║
║  Case status: OPEN. Paranoia level: 99%.                  ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝`,

    conspiracy: `╔═══════════════════════════════════════════════════════════╗
║  ⚠️  CONSPIRACY: ${username.toUpperCase()} CONTROLS EVERYTHING  ⚠️  ║
╠═══════════════════════════════════════════════════════════╣
║                                                           ║
║  WAKE UP SHEEPLE!                                         ║
║                                                           ║
║  ${username} has been ${crime}. This is NOT a coincidence. ║
║                                                           ║
║  The ${appliance.name} confirms: "${appliance.quote}"     ║
║                                                           ║
║  Connect the dots:                                        ║
║  • ${username} exists                                     ║
║  • Appliances are sentient                                ║
║  • Therefore: ${username} = 3 toasters in a trench coat   ║
║                                                           ║
║  The fridge knows. The toaster judges.                    ║
║                                                           ║
║  Trust no one. Especially ${username}.                    ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝`,

    nonna: `╔═══════════════════════════════════════════════════════════╗
║  🫒 NONNA'S VERDICT: ${username.toUpperCase()} 🫒                ║
╠═══════════════════════════════════════════════════════════╣
║                                                           ║
║  "You come to my kitchen, eh?                            ║
║   You think you can just ${crime}?                       ║
║   Mamma mia, my ancestors weep."                         ║
║                                                           ║
║  ${appliance.name} tell me everything.                    ║
║  "${appliance.quote}"                                    ║
║                                                           ║
║  You know what Nonna think?                              ║
║                                                           ║
║  RATING: 🫒🫒🫒 (3/10 olive oils)                        ║
║                                                           ║
║  You want to fix this? Come Sunday dinner.               ║
║  Bring real garlic. Not that jar stuff.                  ║
║  Nonna watch you cook. Nonna judge.                      ║
║                                                           ║
║  — Nonna                                                 ║
╚═══════════════════════════════════════════════════════════╝`,
  };

  return fallbacks[style] || fallbacks.breaking;
}
