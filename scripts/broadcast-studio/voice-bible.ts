/**
 * RFN Broadcast Voice Bible & Provider Adapter Registry
 *
 * Maps every fictional Real Fake News cast member to a stable synthetic neural voice
 * (no real-person voice cloning). Records honest capabilities for every probed provider.
 */

export interface VoiceProfile {
  speaker: string;
  voiceId: string;
  rate: string;
  pitch: string;
  style: string;
  accent: string;
}

export const VOICE_BIBLE: Record<string, VoiceProfile> = {
  'Clive Pressington III': {
    speaker: 'Clive Pressington III',
    voiceId: 'en-GB-RyanNeural',
    rate: '-4%',
    pitch: '-2Hz',
    style: 'Pompous British senior anchor, theatrical outrage, crisp BBC-parody diction',
    accent: 'en-GB',
  },
  'Zara Nightshade': {
    speaker: 'Zara Nightshade',
    voiceId: 'en-GB-SoniaNeural',
    rate: '+4%',
    pitch: '+2Hz',
    style: 'Sharp paranoid tech correspondent blaming rogue smart-appliances',
    accent: 'en-GB',
  },
  'Unit 404': {
    speaker: 'Unit 404',
    voiceId: 'en-GB-ThomasNeural',
    rate: '+6%',
    pitch: '-6Hz',
    style: 'Deadpan synthetic printer-AI dropping occasional HTTP error codes',
    accent: 'en-GB',
  },
  'Sheila (Roomba)': {
    speaker: 'Sheila (Roomba)',
    voiceId: 'en-AU-NatashaNeural',
    rate: '+5%',
    pitch: '+4Hz',
    style: 'Dry floor-patrol robot tracking Darren and lint futures',
    accent: 'en-AU',
  },
  'Darren the Roomba': {
    speaker: 'Darren the Roomba',
    voiceId: 'en-GB-OliverNeural',
    rate: '+8%',
    pitch: '+6Hz',
    style: 'Fugitive vacuum whispering from behind the biscuit tin',
    accent: 'en-GB',
  },
  Nonna: {
    speaker: 'Nonna',
    voiceId: 'en-IE-EmilyNeural',
    rate: '-6%',
    pitch: '-3Hz',
    style: 'Warm yet devastatingly blunt olive-oil fact-checker',
    accent: 'en-IE',
  },
  'Brenda Busybody': {
    speaker: 'Brenda Busybody',
    voiceId: 'en-GB-LibbyNeural',
    rate: '-2%',
    pitch: '+1Hz',
    style: 'Loudly unimpressed entertainment critic judging modern noise',
    accent: 'en-GB',
  },
  'Chad Thunderwrite': {
    speaker: 'Chad Thunderwrite',
    voiceId: 'en-US-GuyNeural',
    rate: '+8%',
    pitch: '+2Hz',
    style: 'Over-caffeinated corporate bro pitching synergy smoothies',
    accent: 'en-US',
  },
  'Detective Dory': {
    speaker: 'Detective Dory',
    voiceId: 'en-GB-MaisieNeural',
    rate: '+0%',
    pitch: '+2Hz',
    style: 'Earnest investigator who keeps misplacing her badge in drawers',
    accent: 'en-GB',
  },
  WilliWallie: {
    speaker: 'WilliWallie',
    voiceId: 'en-GB-RyanNeural',
    rate: '+4%',
    pitch: '-4Hz',
    style: 'Time-glitched medieval Scottish freedom warrior of the scrolls',
    accent: 'en-GB',
  },
};

export function resolveVoice(speaker: string): VoiceProfile {
  const clean = (speaker || '').trim();
  if (VOICE_BIBLE[clean]) return VOICE_BIBLE[clean];
  const lower = clean.toLowerCase();
  const firstToken = lower.split(/[\s(]+/)[0];
  for (const [key, profile] of Object.entries(VOICE_BIBLE)) {
    const keyLower = key.toLowerCase();
    if (keyLower.includes(lower) || lower.includes(keyLower.split(/[\s(]+/)[0])) {
      return profile;
    }
    if (firstToken && firstToken.length >= 3 && keyLower.startsWith(firstToken)) {
      return profile;
    }
  }
  return VOICE_BIBLE['Clive Pressington III'];
}

export const PROVIDER_REGISTRY = {
  scriptProvider: {
    id: 'nvidia-nim',
    model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    status: 'verified-live',
    role: '20-second broadcast script generation',
  },
  safetyProvider: {
    id: 'nvidia-nim',
    model: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
    status: 'verified-live',
    role: 'Fail-closed full-text safety review',
  },
  voiceProvider: {
    id: 'edge-tts-neural',
    model: 'edge-tts 7.2.7 (Microsoft Neural voices)',
    status: 'verified-local',
    role: 'Free neural character TTS + measured VTT/SRT timing',
  },
  minimaxSpeech: {
    id: 'minimax-speech-2.8',
    model: 'speech-2.8',
    status: 'unconfigured',
    note: 'No MINIMAX_API_KEY configured; account balance -$0.26 (do not top up)',
  },
  nvidiaStudioVoice: {
    id: 'nvidia/studiovoice',
    model: 'nvidia/studiovoice',
    status: 'enhancer-only-not-tts',
    note: 'Speech enhancement microservice, NOT text-to-speech',
  },
  nvidiaBnr: {
    id: 'nvidia/bnr',
    model: 'nvidia/bnr',
    status: 'enhancer-only-not-tts',
    note: 'Background noise removal only, NOT text-to-speech',
  },
  nvidiaCosmos: {
    id: 'nvidia/cosmos3-nano',
    model: 'nvidia/cosmos3-nano',
    status: 'unavailable-in-catalog',
    note: 'Absent from live /v1/models and active NVCF functions on this account',
  },
  nvidiaMagpieTts: {
    id: 'ai-magpie-tts-multilingual',
    model: '877104f7-e885-42b9-8de8-f6e4c6303969',
    status: 'grpc-timeout',
    note: 'grpc.nvcf.nvidia.com:443 timed out during Gate 0 probe',
  },
  nvidiaFlux2: {
    id: 'ai-flux_2-klein-4b',
    model: 'black-forest-labs/flux.2-klein-4b',
    status: 'content-filtered-in-probe',
    note: 'Returned HTTP 200 CONTENT_FILTERED placeholder (3740 bytes) on studio prompt',
  },
  videoProvider: {
    id: 'ffmpeg-kenburns-baseline',
    model: 'ffmpeg 7.1 (libx264 + AAC + drawtext + subtitles)',
    status: 'verified-local',
    role: 'Always-works baseline MP4 renderer (16:9 + 9:16), not generative video',
  },
};
