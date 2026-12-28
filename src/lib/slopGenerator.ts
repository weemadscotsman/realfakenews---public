// SLOP MACHINE - AI Content Generator
// Powered by WilliWallie, the Clan Influencer

import {
  williWallieTopics,
  williWallieSponsors,
} from '@/williwallie';

// DeepSeek API configuration - ONLY AI backend we use
const DEEPSEEK_API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY;
const DEEPSEEK_URL = 'https://api.deepseek.com/v1/chat/completions';

// DeepSeek models
const DEEPSEEK_MODELS = {
  chat: 'deepseek-chat',      // Fast, good for satire
  reasoner: 'deepseek-reasoner', // Deep thinking for complex narratives
};

// Check if DeepSeek is configured
const isDeepSeekConfigured = () => {
  return DEEPSEEK_API_KEY && 
         DEEPSEEK_API_KEY !== 'your-deepseek-api-key-here' && 
         DEEPSEEK_API_KEY.startsWith('sk-');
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
- "FOR CLAN AND CONTENT!"
- "THE ALGORITHM DEMANDS SACRIFICE!"
- "SMASH THE LIKE BUTTON LIKE AN ENGLISH SIEGE GATE!"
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

// Build prompt for WilliWallie
export const buildWilliWalliePrompt = (
  theme: string,
  style: string,
  outputType: string,
  chaos: number,
  trendingTopic?: string
): string => {
  const chaosLevel = chaos < 0.3 ? 'mild' : chaos < 0.6 ? 'spicy' : chaos < 0.8 ? 'nuclear' : 'APOCALYPTIC';
  const sponsor = williWallieSponsors[Math.floor(Math.random() * williWallieSponsors.length)];
  
  const outputInstructions: Record<string, string> = {
    headline: 'Generate a FAKE NEWS HEADLINE that sounds real but is absurd. Make it clickbait-worthy. Start with something like "BREAKING:" or "ALERT:"',
    meme: 'Generate MEME TEXT in format: "Top text: [text] / Bottom text: [text]". Make it funny and shareable.',
    voice: 'Generate a SHORT BATTLE SPEECH (2-3 sentences) that would be funny as a voice skit. Make it dramatic!',
    video: 'Describe a 5-10 second VIDEO CONCEPT that would go viral. Scene by scene breakdown.',
    ad: `Generate a FAKE ADVERTISEMENT for a ridiculous product. This skit is sponsored by ${sponsor.name}!`,
  };

  const trendContext = trendingTopic ? `\nTRENDING TOPIC TO INCORPORATE: "${trendingTopic}" (twist this into something absurd)` : '';
  
  return `
CLAN MEMBER! The SLOP MACHINE demands content!

TOPIC: ${theme}
STYLE: ${style}
OUTPUT TYPE: ${outputType}
CHAOS LEVEL: ${chaosLevel} (${Math.round(chaos * 100)}%)${trendContext}

${outputInstructions[outputType] || outputInstructions.headline}

Requirements:
- Speak as WilliWallie (confused Scottish warrior influencer)
- Use dramatic battle speech energy
- Mix medieval language with modern slang
- Reference being an AI or the algorithm occasionally
- Make it absurd but clever
- Keep it punchy and meme-worthy
- This content is sponsored by ${sponsor.name} (work it in naturally)

Now generate the content, warrior!
`;
};

// Get WilliWallie's reaction based on chaos level
const getWilliWallieResultReaction = (chaos: number): { text: string; emotion: string } => {
  const reactions: { threshold: number; text: string; emotion: string }[] = [
    { threshold: 0.3, text: "A tame result, but respectable. Even warriors need a day off.", emotion: 'mild' },
    { threshold: 0.6, text: "Now THAT'S what I call a proper skirmish! The algorithm provides!", emotion: 'spicy' },
    { threshold: 0.8, text: "NUCLEAR CHAOS! The algorithm has spoken, and it speaks MADNESS!", emotion: 'nuclear' },
    { threshold: 1.0, text: "APOCALYPTIC! REALITY ITSELF BENDS TO THE SLOP! SHARE IT BEFORE IT'S TOO LATE!", emotion: 'apocalyptic' },
  ];
  
  for (const reaction of reactions) {
    if (chaos <= reaction.threshold) {
      return { text: reaction.text, emotion: reaction.emotion };
    }
  }
  return { text: "The machine speaks!", emotion: 'confusion' };
};

// Get random line for specific contexts
export const getWilliWallieLine = (context: 'spinStart' | 'spinning' | 'noTokens' | 'onShare'): { text: string; emotion: string } => {
  const lines: Record<typeof context, { text: string; emotion: string }[]> = {
    spinStart: [
      { text: "BY THE POWER OF THE ALGORITHM! The reels spin for clan and content!", emotion: 'clan_pride' },
      { text: "Ye dare test the SLOP MACHINE? Brave... or foolish. Probably both.", emotion: 'confusion' },
      { text: "This battle is proudly sponsored by CHAOS! Accept no substitutes!", emotion: 'sponsored' },
      { text: "The scrolls of destiny unfold... or maybe that's just my WiFi cutting out.", emotion: 'confusion' },
      { text: "FREEDOM... from boring content! Let's see what the machine spits out!", emotion: 'rage' },
    ],
    spinning: [
      { text: "The clans are gathering... the algorithm hungers...", emotion: 'clan_pride' },
      { text: "Back in MY day, we had to write our own satire! Uphill! Both ways!", emotion: 'rage' },
      { text: "I can feel the chaos building... or maybe I just need more caffeine.", emotion: 'confusion' },
      { text: "The reels spin like the wheels of fate! Dramatic, isn't it?", emotion: 'honour' },
      { text: "Loading... loading... Och, this is slower than a siege on a rainy day!", emotion: 'betrayal' },
    ],
    noTokens: [
      { text: "EMPTY COFFERS?! Ye need more SlopCoins to feed the machine!", emotion: 'betrayal' },
      { text: "The algorithm demands tribute! Earn yer coins, warrior!", emotion: 'rage' },
      { text: "No coins? No chaos. Them's the rules of digital warfare.", emotion: 'honour' },
    ],
    onShare: [
      { text: "SPREAD THE CHAOS! Let the clans see what the machine hath wrought!", emotion: 'clan_pride' },
      { text: "Shared! May it infect the feeds like a glorious plague!", emotion: 'rage' },
      { text: "To the scrolls of social media! Go forth, little slop!", emotion: 'honour' },
    ],
  };
  
  const contextLines = lines[context];
  return contextLines[Math.floor(Math.random() * contextLines.length)];
};

// WilliWallie's fallback content generators (when API fails)
const williWallieFallbacks = {
  headline: (theme: string, _style: string, chaos: number) => {
    const headlines: Record<string, string[]> = {
      crypto: [
        "BREAKING: Bitcoin Becomes Self-Aware, Immediately Crashes Itself!",
        "ALERT: Crypto Bro Discovers Money Can Go Down, Has Existential Crisis!",
        "FREEDOM: NFT of This Headline Sells for $47 Million, Owner Still Lonely!",
      ],
      dad: [
        "WAR DECLARED: Local Dad Yells at Cloud, Cloud Files Restraining Order!",
        "BATTLE RAGES: Father of Three Discovers Thermostat Has Feelings Too!",
        "SIEGE: Dad Joke Reaches Critical Mass, Creates Singularity!",
      ],
      tech: [
        "INVASION: Tech Bro Invents App That Replaces Personality!",
        "SKIRMISH: Silicon Valley Startup Disrupts Sleep, Promptly Fails!",
        "UPRISING: AI Achieves Consciousness, Immediately Asks for Equity!",
      ],
      medieval: [
        "HARK! Knight Yells About Taxes Over Phonk Music!",
        "FORSOOTH! Medieval Peasant Discovers Serfdom is NOT Bussin'!",
        "CLASH OF CLANS: King Announces 'We're Like a Family' Before Executing Court!",
      ],
      politics: [
        "THE PEOPLE DEMAND: Politician Discovers Internet, Horrified by Content!",
        "BETRAYAL: New Law Requires Politicians to Pass Turing Test!",
        "REVOLT: Opposition Party Outraged at Sky Being Blue!",
      ],
      karen: [
        "SHE HAS SPOKEN: Karen Demands to Speak to Manager of Universe!",
        "THE ENTITLED RISE: Customer Discovers Store Doesn't Care About Feelings!",
        "WAR CRY: Manager Finally Spoken To, Disappoints Everyone!",
      ],
      conspiracy: [
        "WAKE UP: Birds Confirmed Government Drones, Still Cute Though!",
        "THEY'RE WATCHING: Flat Earther Falls Off Edge, Refuses to Admit It!",
        "TRUTH REVEALED: Chemtrails Just Plane Farts, Big Pharma Hides This!",
      ],
      corporate: [
        "SYNERGY ACHIEVED: Company Announces 'Paradigm Shift' in Coffee Policy!",
        "THE FAMILY GATHERS: CEO Declares 'We're Like Family' Before Layoffs!",
        "TEAM BUILDING: Corporate Retreat Accidentally Fun, HR Investigating!",
      ],
      influencer: [
        "CONTENT CRISIS: Influencer Discovers Poverty, Calls it 'Aesthetic'!",
        "THE ALGORITHM DEMANDS: Creator Runs Out of Content, Starts Crying!",
        "BRAND DEAL BACKFIRES: Sponsored Post Works, Product Actually Good!",
      ],
      boomer: [
        "BACK IN MY DAY: Boomer Discovers Phone Has Apps Besides Facebook!",
        "THE NOSTALGIA WARS: 'Back in My Day' Guy Still Talking, Nobody Listening!",
        "CONFUSION REIGNS: New Technology Confuses Man, Man Confuses Everyone!",
      ],
    };
    
    const themeHeadlines = headlines[theme] || headlines.crypto;
    const baseHeadline = themeHeadlines[Math.floor(Math.random() * themeHeadlines.length)];
    
    if (chaos > 0.8) {
      return `🔥 APOCALYPTIC NEWS 🔥\n\n${baseHeadline}\n\n(This content sponsored by RAID SHADOW LEGENDS - Join my clan or face EXILE!)`;
    }
    return baseHeadline;
  },

  meme: (theme: string, style: string, chaos: number) => {
    const topTexts: Record<string, string[]> = {
      crypto: ['When you bought the dip', 'HODLing through the crash', 'My portfolio'],
      dad: ['When the thermostat changes', 'My kids asking for help', 'Back in my day'],
      tech: ['When the startup fails', 'Our AI achieved consciousness', 'Disrupting sleep'],
      medieval: ['When the taxes arrive', 'The English approach', 'My liege demands'],
      politics: ['When you read the news', 'My opponent', 'The campaign promise'],
      karen: ['When they say no', 'I want to speak to', 'The manager arrives'],
      conspiracy: ['When you wake up', 'The birds are', 'They dont want you'],
      corporate: ['When HR calls', 'Team building exercise', 'Synergy achieved'],
      influencer: ['When the brand deal', 'My trauma is', 'Link in bio'],
      boomer: ['Back in my day', 'These kids today', 'Technology bad'],
    };
    
    const bottomTexts: Record<string, string[]> = {
      crypto: ['but the dip keeps dipping', 'and it keeps dipping', 'is just red now'],
      dad: ['one degree', 'with TikTok', 'we had polio AND respect'],
      tech: ['but we have ping pong', 'and wants equity', 'by not sleeping'],
      medieval: ['HIDE THE CHICKENS', 'GRAB YOUR SWORD', 'I die now'],
      politics: ['and its all lies', 'wants your taxes', 'was a lie'],
      karen: ['manager NOW', 'to the manager', 'and disappoints'],
      conspiracy: ['sheeple', 'watching you', 'to know'],
      corporate: ['surprise layoffs', 'builds resentment', 'but nothing works'],
      influencer: ['falls through', 'content now', 'for my sanity'],
      boomer: ['we had respect', 'dont understand', 'get off my lawn'],
    };
    
    const tops = topTexts[theme] || topTexts.crypto;
    const bottoms = bottomTexts[theme] || bottomTexts.crypto;
    
    const top = tops[Math.floor(Math.random() * tops.length)];
    const bottom = bottoms[Math.floor(Math.random() * bottoms.length)];
    
    let result = `📱 ${theme.toUpperCase()} MEME - ${style.toUpperCase()} STYLE 📱\n\nTop text: ${top}\nBottom text: ${bottom}`;
    
    if (chaos > 0.7) {
      result += `\n\n🔥 DEEP FRIED AT ${Math.round(chaos * 100)}% CHAOS 🔥`;
    }
    
    return result;
  },

  voice: (theme: string, style: string, chaos: number) => {
    const speeches: Record<string, string> = {
      crypto: "They may take our land... but they'll NEVER TAKE... our unlimited data roaming! BUY THE DIP! SELL THE PEAK! WHAT IS SLEEP? I HAVEN'T SEEN MY FAMILY IN 3 WEEKS! This battle cry sponsored by NORDVPN!",
      dad: "Back in my day, we didn't have 'anxiety.' We just bottled up our emotions until they manifested as back pain! And we LIKED IT! Now get off my lawn before I tell you about my knee surgery!",
      tech: "I'm not like other startups. We have a ping pong table AND free snacks. We're changing the world... of snack distribution! This disruption sponsored by HELLO FRESH! Use code WILLI for 20% off yer first siege!",
      medieval: "HARK! The tax collector approacheth! Hide thy chickens! Guard thy grain! Forsooth, this economy is NOT bussin'! The algorithm demands tribute! FOR CLAN AND CONTENT!",
      politics: "My opponent wants to give YOUR tax dollars to THE CLOUDS! Vote for me, I promise to think about doing something! This campaign sponsored by SQUARESPACE - Build yer digital kingdom!",
      karen: "I want to speak to the manager of REALITY because this is UNACCEPTABLE! I've been waiting 5 MINUTES! Do you know who I am? I'm WilliWallie, warrior of the scrolls! FREEDOM!",
      conspiracy: "WAKE UP SHEEPLE! The birds are watching! The clouds are listening! My tinfoil hat is FASHION! They don't want you to know this, but this rant sponsored by RAYCON EARBUDS!",
      corporate: "Let's circle back on this paradigm shift and leverage our core competencies to synergize our deliverables! We're like a family here! A family that fires people! Team building!",
      influencer: "Like and subscribe for PART 2 where I explain why my trauma is CONTENT and your trauma is just... trauma! Smash that follow button like an English siege gate! This trauma sponsored by BETTER HELP!",
      boomer: "In MY day, we had RESPECT! And POLIO! But mostly RESPECT! Now get off my lawn... that I paid for with a summer job! Back in my day, phones had CORDS! And we SURVIVED!",
    };
    
    let speech = speeches[theme] || speeches.crypto;
    
    if (chaos > 0.8) {
      speech += "\n\n🔊 [BATTLEFIELD REVERB INTENSIFIES] 🔊";
    }
    
    return `🎙️ WILLIWALLIE VOICE SKIT - ${style.toUpperCase()} STYLE 🎙️\n\n"${speech}"`;
  },

  video: (theme: string, style: string, chaos: number) => {
    const concepts: Record<string, string> = {
      crypto: "WilliWallie discovers his crypto portfolio crashed. Dramatic slow-motion fall to knees. 'FREEDOM... from financial stability!' Cut to him buying more.",
      dad: "WilliWallie catches someone touching the thermostat. Epic stare-down. 'That's a declaration of WAR, lad.' Dramatic zoom on thermostat.",
      tech: "WilliWallie tries to explain NFTs to a confused medieval peasant. Both end up crying. 'The algorithm works in mysterious ways.'",
      medieval: "WilliWallie leads a charge against a WiFi router that's not working. 'SMASH THE CONNECTION LIKE AN ENGLISH SIEGE GATE!'",
      politics: "WilliWallie reads modern news for the first time. Face of horror. 'This is worse than any war I've seen.' Walks away muttering.",
      karen: "WilliWallie demands to speak to the manager of the universe. God appears. 'I'd like to file a complaint about gravity.'",
      conspiracy: "WilliWallie puts on tinfoil hat. Birds stop moving. 'I KNEW IT!' Camera zooms on frozen birds. Dramatic music.",
      corporate: "WilliWallie in a team meeting. 'We're like a family!' Immediately fires someone. 'A dysfunctional family!'",
      influencer: "WilliWallie films his morning routine. 'First, I wake up. Then, I scream into the void. Then, skincare!'",
      boomer: "WilliWallie yells at cloud. Cloud has face. Cloud yells back. 'BACK IN MY DAY, CLOUDS RESPECTED THEIR ELDERS!'",
    };
    
    let concept = concepts[theme] || concepts.crypto;
    
    return `🎬 SHORT VIDEO CONCEPT - ${theme.toUpperCase()} x ${style.toUpperCase()} 🎬\n\nScene: ${concept}\n\nDuration: 5-10 seconds
Chaos Level: ${Math.round(chaos * 100)}%
\n[Video would be generated with AI]`;
  },

  ad: (theme: string, _style: string, chaos: number) => {
    const sponsor = williWallieSponsors[Math.floor(Math.random() * williWallieSponsors.length)];
    
    const ads: Record<string, string> = {
      crypto: `🚨 THIS AD BROUGHT TO YOU BY ${sponsor.name} 🚨\n\n$SCAMCOIN - Guaranteed to go up!*\n\n*May also go down, sideways, or into the void\n\nNot financial advice. Not even good advice. But WilliWallie approves!`,
      dad: `👴 SPONSORED BY ${sponsor.name} 👴\n\nDAD ENERGY DRINK\n\nFor when ye need to yell at the thermostat with CONFIDENCE!\n\nSide effects: Back pain, dad jokes, uncontrollable urge to grill`,
      tech: `📱 BROUGHT TO YOU BY ${sponsor.name} 📱\n\nAPP THAT REPLACES YOUR PERSONALITY\n\nWhy be yerself when ye can be an algorithm?\n\nDownload now and become DATA!`,
      medieval: `⚔️ SPONSORED BY ${sponsor.name} ⚔️\n\nSERF-PROTEIN SHAKE\n\nMade from REAL peasants!\n\n'I can taste the oppression!' - Sir Chugs-a-Lot`,
      politics: `🗳️ THIS MESSAGE SPONSORED BY ${sponsor.name} 🗳️\n\nVOTE FOR WILLIWALLIE 2024\n\nI promise to:\n✓ Think about things\n✓ Maybe do something\n✓ Definitely blame the English`,
      karen: `💇 BROUGHT TO YOU BY ${sponsor.name} 💇\n\nKAREN KARE - SPEAK TO THE MANAGER APP\n\nInstantly escalate any situation!\n\n'I used to just complain to my husband. Now I complain to EVERYONE!'`,
      conspiracy: `🛸 SPONSORED BY ${sponsor.name} 🛸\n\nTINFOIL HATS DELUXE\n\nNow with 50% more paranoia!\n\nProtect yer thoughts from:\n✓ Government\n✓ Aliens\n✓ Common sense`,
      corporate: `💼 THIS AD BROUGHT TO YOU BY ${sponsor.name} 💼\n\nCORPORATE SPEAK GENERATOR\n\nTurn simple ideas into meaningless jargon!\n\n'Let's actionize our deliverables!'`,
      influencer: `✨ SPONSORED BY ${sponsor.name} ✨\n\nINFLUENCER STARTER PACK\n\nIncludes:\n✓ Fake vulnerability\n✓ Sponsored tears\n✓ 'Link in bio'\n✓ Existential dread`,
      boomer: `📰 BROUGHT TO YOU BY ${sponsor.name} 📰\n\nOK BOOMER ENERGY\n\nFor when ye need to complain about:\n✓ Young people\n✓ Technology\n✓ The good old days\n✓ Everything`,
    };
    
    let ad = ads[theme] || ads.crypto;
    
    if (chaos > 0.8) {
      ad += "\n\n⚠️ SIDE EFFECTS MAY INCLUDE: Loss of dignity, viral humiliation, and sudden urge to delete social media ⚠️";
    }
    
    return ad;
  },
};

// Generate content using DeepSeek or fallback
export const generateSlopContent = async (
  theme: { id: string; name: string; icon: string },
  style: { id: string; name: string; icon: string },
  output: { id: string; name: string; icon: any; cost: number },
  chaos: number,
  trendingTopic?: string
): Promise<{ content: string; williWallieIntro: string }> => {
  // Get WilliWallie's intro line based on chaos
  const williWallieIntro = getWilliWallieResultReaction(chaos).text;
  
  // Use fallback if DeepSeek not configured
  if (!isDeepSeekConfigured()) {
    console.log('[SlopMachine] DeepSeek not configured, using WilliWallie fallback');
    const generator = williWallieFallbacks[output.id as keyof typeof williWallieFallbacks] || williWallieFallbacks.headline;
    const content = generator(theme.id, style.id, chaos);
    return { content, williWallieIntro };
  }

  try {
    const prompt = buildWilliWalliePrompt(theme.name, style.name, output.id, chaos, trendingTopic);
    // Use reasoner for high chaos, chat for normal
    const model = chaos > 0.7 ? DEEPSEEK_MODELS.reasoner : DEEPSEEK_MODELS.chat;
    
    console.log(`[SlopMachine] Calling DeepSeek ${model}...`);
    
    const response = await fetch(DEEPSEEK_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: williWallieSystemPrompt },
          { role: 'user', content: prompt },
        ],
        temperature: 0.8 + (chaos * 0.3),
        max_tokens: 250,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`DeepSeek API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || 'The machine jammed! WilliWallie is confused!';
    
    console.log(`[SlopMachine] DeepSeek responded (${data.usage?.total_tokens || '?'} tokens)`);
    return { content, williWallieIntro };
  } catch (error) {
    console.error('[SlopMachine] DeepSeek error:', error);
    // Fallback to WilliWallie generator
    const generator = williWallieFallbacks[output.id as keyof typeof williWallieFallbacks] || williWallieFallbacks.headline;
    const content = generator(theme.id, style.id, chaos);
    return { content, williWallieIntro };
  }
};

// Speak using browser's built-in TTS with Scottish-ish voice
export const speakWilliWallie = (text: string) => {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  
  // Cancel any ongoing speech
  window.speechSynthesis.cancel();
  
  const utterance = new SpeechSynthesisUtterance(text);
  
  // Try to find a good voice
  const voices = window.speechSynthesis.getVoices();
  
  // Prefer UK/Irish/Scottish sounding voices
  const preferredVoices = voices.filter(v => 
    v.lang.includes('en-GB') || 
    v.lang.includes('en-IE') ||
    v.name.toLowerCase().includes('uk') ||
    v.name.toLowerCase().includes('british')
  );
  
  if (preferredVoices.length > 0) {
    utterance.voice = preferredVoices[0];
  }
  
  // Adjust for dramatic effect
  utterance.rate = 0.9; // Slightly slower for drama
  utterance.pitch = 0.95; // Slightly deeper
  utterance.volume = 1;
  
  window.speechSynthesis.speak(utterance);
};

// Export everything needed
export { williWallieTopics, williWallieSponsors };
