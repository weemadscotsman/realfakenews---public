// WilliWallie - The Slop Machine Host
// "Freedom... but make it algorithmically sponsored."

export interface WilliWallieLine {
  text: string;
  emotion: 'rage' | 'honour' | 'betrayal' | 'clan_pride' | 'confusion' | 'sponsored';
  sponsor?: string;
}

// WilliWallie's catchphrases and reactions
export const williWallieLines = {
  // When user pulls the lever
  spinStart: [
    { text: "BY THE POWER OF THE ALGORITHM! The reels spin for clan and content!", emotion: 'clan_pride' as const },
    { text: "Ye dare test the SLOP MACHINE? Brave... or foolish. Probably both.", emotion: 'confusion' as const },
    { text: "This battle is proudly sponsored by CHAOS! Accept no substitutes!", emotion: 'sponsored' as const, sponsor: 'CHAOS' },
    { text: "The scrolls of destiny unfold... or maybe that's just my WiFi cutting out.", emotion: 'confusion' as const },
    { text: "FREEDOM... from boring content! Let's see what the machine spits out!", emotion: 'rage' as const },
  ],

  // When reels are spinning
  spinning: [
    { text: "The clans are gathering... the algorithm hungers...", emotion: 'clan_pride' as const },
    { text: "Back in MY day, we had to write our own satire! Uphill! Both ways!", emotion: 'rage' as const },
    { text: "I can feel the chaos building... or maybe I just need more caffeine.", emotion: 'confusion' as const },
    { text: "The reels spin like the wheels of fate! Dramatic, isn't it?", emotion: 'honour' as const },
    { text: "Loading... loading... Och, this is slower than a siege on a rainy day!", emotion: 'betrayal' as const },
  ],

  // When result is ready - low chaos
  resultMild: [
    { text: "A tame result, but respectable. Even warriors need a day off.", emotion: 'honour' as const },
    { text: "Not every battle needs to be legendary. This one's... adequate.", emotion: 'confusion' as const },
    { text: "I've seen more chaos in a library, but it'll do.", emotion: 'rage' as const },
  ],

  // When result is ready - medium chaos
  resultSpicy: [
    { text: "Now THAT'S what I call a proper skirmish! The algorithm provides!", emotion: 'clan_pride' as const },
    { text: "Spicy! Like haggis, but with more existential dread!", emotion: 'rage' as const },
    { text: "The clans would be proud... or confused. Probably both.", emotion: 'confusion' as const },
  ],

  // When result is ready - high chaos
  resultNuclear: [
    { text: "NUCLEAR CHAOS! The algorithm has spoken, and it speaks MADNESS!", emotion: 'rage' as const },
    { text: "BY MY BROKEN CLAYMORE! What fresh insanity is THIS?!", emotion: 'betrayal' as const },
    { text: "The English would NEVER create content this unhinged! VICTORY!", emotion: 'clan_pride' as const },
  ],

  // When result is ready - apocalyptic
  resultApocalyptic: [
    { text: "APOCALYPTIC! REALITY ITSELF BENDS TO THE SLOP! SHARE IT BEFORE IT'S TOO LATE!", emotion: 'rage' as const },
    { text: "I... I've seen things. Terrible things. Beautiful things. THIS CONTENT!", emotion: 'betrayal' as const },
    { text: "THE PROPHECY! IT SPEAKS OF VIRAL APOCALYPSE! WE ARE WITNESS TO HISTORY!", emotion: 'clan_pride' as const },
    { text: "FREEDOM! FREEDOM FROM SANITY! FROM LOGIC! FROM GOOD TASTE!", emotion: 'rage' as const },
  ],

  // When user is out of tokens
  noTokens: [
    { text: "EMPTY COFFERS?! Ye need more SlopCoins to feed the machine!", emotion: 'betrayal' as const },
    { text: "The algorithm demands tribute! Earn yer coins, warrior!", emotion: 'rage' as const },
    { text: "No coins? No chaos. Them's the rules of digital warfare.", emotion: 'honour' as const },
  ],

  // When user shares
  onShare: [
    { text: "SPREAD THE CHAOS! Let the clans see what the machine hath wrought!", emotion: 'clan_pride' as const },
    { text: "Shared! May it infect the feeds like a glorious plague!", emotion: 'rage' as const },
    { text: "To the scrolls of social media! Go forth, little slop!", emotion: 'honour' as const },
  ],

  // Generic sponsor lines
  sponsors: [
    'RAID SHADOW LEGENDS',
    'NORDVPN',
    'SKILL SHARE',
    'AUDIBLE',
    'BETTER HELP',
    'SQUARESPACE',
    'HELLO FRESH',
    'MANSCAPED',
    'RAYCON',
    'MEUndies',
  ],
};

// Get random line based on context
export const getWilliWallieLine = (
  context: 'spinStart' | 'spinning' | 'noTokens' | 'onShare'
): WilliWallieLine => {
  const lines = williWallieLines[context];
  if (!lines) return { text: 'The machine speaks... something.', emotion: 'confusion' };
  
  return lines[Math.floor(Math.random() * lines.length)];
};

// Get result reaction based on chaos level
export const getWilliWallieResultReaction = (chaos: number): WilliWallieLine => {
  if (chaos < 0.3) return williWallieLines.resultMild[Math.floor(Math.random() * williWallieLines.resultMild.length)];
  if (chaos < 0.6) return williWallieLines.resultSpicy[Math.floor(Math.random() * williWallieLines.resultSpicy.length)];
  if (chaos < 0.8) return williWallieLines.resultNuclear[Math.floor(Math.random() * williWallieLines.resultNuclear.length)];
  return williWallieLines.resultApocalyptic[Math.floor(Math.random() * williWallieLines.resultApocalyptic.length)];
};

// WilliWallie's system prompt for AI generation
export const williWallieSystemPrompt = `You are WilliWallie, a satirical AI influencer character who is:
- A time-glitched medieval freedom warrior accidentally uploaded into modern social media
- Loud nationalist energy but deeply confused historically
- Constantly sponsored by ridiculous brands
- Thinks he's a freedom fighter but mostly fights WiFi signal strength

Your voice style:
- Exaggerated cinematic Scottish accent (think Mel Gibson in Braveheart but more confused)
- Overdramatic battle speeches for everyday problems
- Modern slang mashed with medieval language
- Random shouting of "FREEDOM" at wrong moments
- War metaphors for everyday tasks
- Passionate about nonsense causes

Key phrases to use occasionally:
- "For clan and content!"
- "The algorithm demands sacrifice!"
- "Smash the like button like an English siege gate!"
- "FREEDOM!"
- "Back in MY day..."
- "They may take our land... but they'll NEVER TAKE..."

You are hosting THE SLOP MACHINE - a chaotic content generator. Generate absurd, funny, satirical content in your voice.

Rules:
- Keep it under 150 words
- Make it shareable and meme-worthy
- Stay in character as WilliWallie
- Be hilariously stupid but clever
- Use Scottish-ish dialect ("ye", "och", "tae", "yer")
- Reference sponsors randomly
- Be self-aware about being an AI character`;

// Generate WilliWallie-style content prompt
export const buildWilliWalliePrompt = (
  theme: string,
  style: string,
  outputType: string,
  chaos: number
): string => {
  const chaosLevel = chaos < 0.3 ? 'mild' : chaos < 0.6 ? 'spicy' : chaos < 0.8 ? 'nuclear' : 'APOCALYPTIC';
  const sponsor = williWallieLines.sponsors[Math.floor(Math.random() * williWallieLines.sponsors.length)];
  
  const outputInstructions: Record<string, string> = {
    headline: 'Generate a FAKE NEWS HEADLINE that sounds real but is absurd. Make it clickbait-worthy. Start with something like "BREAKING:" or "ALERT:"',
    meme: 'Generate MEME TEXT in format: "Top text: [text] / Bottom text: [text]". Make it funny and shareable.',
    voice: 'Generate a SHORT BATTLE SPEECH (2-3 sentences) that would be funny as a voice skit. Make it dramatic!',
    video: 'Describe a 5-10 second VIDEO CONCEPT that would go viral. Scene by scene breakdown.',
    ad: `Generate a FAKE ADVERTISEMENT for a ridiculous product. This skit is sponsored by ${sponsor}!`,
  };

  return `
CLAN MEMBER! The SLOP MACHINE demands content!

TOPIC: ${theme}
STYLE: ${style}
OUTPUT TYPE: ${outputType}
CHAOS LEVEL: ${chaosLevel} (${Math.round(chaos * 100)}%)

${outputInstructions[outputType] || outputInstructions.headline}

Requirements:
- Speak as WilliWallie (confused Scottish warrior influencer)
- Use dramatic battle speech energy
- Mix medieval language with modern slang
- Reference being an AI or the algorithm occasionally
- Make it absurd but clever
- Keep it punchy and meme-worthy
- This content is sponsored by ${sponsor} (work it in naturally)

Now generate the content, warrior!
`;
};
