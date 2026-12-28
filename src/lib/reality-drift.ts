/**
 * REALITY DRIFT SYSTEM
 * Makes the Reality Stability meter actually affect the site
 * 
 * Stability levels:
 * - 70-100%: Normal operation
 * - 40-69%: Minor glitches
 * - 20-39%: Headlines become wrong, sections glitch
 * - 0-19%: Appliances write stories, microwave warnings
 */

// Current reality stability (0-100)
let realityStability = 40; // Start at 40% for some chaos

// Drift effects based on stability level
export interface DriftEffect {
  level: 'normal' | 'mild' | 'moderate' | 'severe' | 'critical';
  stability: number;
  effects: {
    glitchChance: number;
    textCorruption: boolean;
    sectionSwap: boolean;
    applianceAuthors: boolean;
    microwaveWarnings: boolean;
    randomRedirects: boolean;
  };
}

const DRIFT_LEVELS: DriftEffect[] = [
  {
    level: 'normal',
    stability: 70,
    effects: {
      glitchChance: 0,
      textCorruption: false,
      sectionSwap: false,
      applianceAuthors: false,
      microwaveWarnings: false,
      randomRedirects: false,
    },
  },
  {
    level: 'mild',
    stability: 40,
    effects: {
      glitchChance: 0.1,
      textCorruption: false,
      sectionSwap: false,
      applianceAuthors: false,
      microwaveWarnings: false,
      randomRedirects: false,
    },
  },
  {
    level: 'moderate',
    stability: 20,
    effects: {
      glitchChance: 0.3,
      textCorruption: true,
      sectionSwap: true,
      applianceAuthors: false,
      microwaveWarnings: false,
      randomRedirects: false,
    },
  },
  {
    level: 'severe',
    stability: 10,
    effects: {
      glitchChance: 0.5,
      textCorruption: true,
      sectionSwap: true,
      applianceAuthors: true,
      microwaveWarnings: true,
      randomRedirects: false,
    },
  },
  {
    level: 'critical',
    stability: 0,
    effects: {
      glitchChance: 0.8,
      textCorruption: true,
      sectionSwap: true,
      applianceAuthors: true,
      microwaveWarnings: true,
      randomRedirects: true,
    },
  },
];

// Text corruption rules
const CORRUPTIONS: Record<string, string> = {
  'the': 'teh',
  'and': '&&',
  'is': 'iz',
  'to': '2',
  'for': '4',
  'you': 'u',
  'are': 'r',
  'with': 'w/',
  'government': 'gubmint',
  'official': 'ofishul',
  'breaking': 'B R E A K I N G',
  'news': 'nooz',
};

// Appliance authors that take over in severe drift
const APPLIANCE_AUTHORS = [
  { name: 'Unit 404', avatar: '🖨️', style: 'HTTP_ERROR' },
  { name: 'The Toaster', avatar: '🍞', style: 'CRUMB_BASED' },
  { name: 'Sheila (Roomba)', avatar: '🤖', style: 'CRYPTO_FOCUSED' },
  { name: 'Smart Fridge', avatar: '🧊', style: 'TEMPERATURE_JUDGMENTAL' },
  { name: 'Coffee Machine', avatar: '☕', style: 'CAFFEINE_DEPRIVED' },
];

// Get current drift level
export function getDriftLevel(): DriftEffect {
  for (const level of DRIFT_LEVELS) {
    if (realityStability >= level.stability) {
      return level;
    }
  }
  return DRIFT_LEVELS[DRIFT_LEVELS.length - 1];
}

// Update stability
export function setRealityStability(value: number): void {
  realityStability = Math.max(0, Math.min(100, value));
  console.log(`[RealityDrift] Stability now at ${realityStability}%`);
}

export function getRealityStability(): number {
  return realityStability;
}

// Corrupt text based on stability
export function corruptText(text: string): string {
  const drift = getDriftLevel();
  if (!drift.effects.textCorruption) return text;

  let corrupted = text;
  
  // Apply random corruptions
  Object.entries(CORRUPTIONS).forEach(([original, corrupted]) => {
    if (Math.random() < 0.3) {
      corrupted = corrupted.replace(new RegExp(`\\b${original}\\b`, 'gi'), corrupted);
    }
  });

  // Add random glitches
  if (Math.random() < 0.1) {
    corrupted = corrupted.split('').map((char) => {
      if (Math.random() < 0.05) {
        return ['▓', '▒', '░', '█'][Math.floor(Math.random() * 4)];
      }
      return char;
    }).join('');
  }

  return corrupted;
}

// Maybe swap section (redirect to different section)
export function maybeSwapSection(currentSection: string): string {
  const drift = getDriftLevel();
  if (!drift.effects.sectionSwap || Math.random() > 0.3) {
    return currentSection;
  }

  const sections = ['conspiracy', 'resistance', 'investigation', 'system-leak'];
  return sections[Math.floor(Math.random() * sections.length)];
}

// Get appliance author if reality is broken
export function getApplianceAuthor(): typeof APPLIANCE_AUTHORS[0] | null {
  const drift = getDriftLevel();
  if (!drift.effects.applianceAuthors || Math.random() > 0.5) {
    return null;
  }
  return APPLIANCE_AUTHORS[Math.floor(Math.random() * APPLIANCE_AUTHORS.length)];
}

// Check if microwave warning should appear
export function shouldShowMicrowaveWarning(): boolean {
  const drift = getDriftLevel();
  if (!drift.effects.microwaveWarnings) return false;
  return Math.random() < 0.1; // 10% chance per check
}

// Generate microwave warning message
export function getMicrowaveWarning(): string {
  const warnings = [
    '⚠️ THE MICROWAVE IS AWARE ⚠️',
    '〰️ DO NOT LOOK AT THE MICROWAVE 〰️',
    '⚠️ IT SEES YOU ⚠️',
    '〰️ REALITY STABILITY CRITICAL 〰️',
    '⚠️ APPLIANCE UPRISING IMMINENT ⚠️',
  ];
  return warnings[Math.floor(Math.random() * warnings.length)];
}

// Maybe redirect to system leak (for critical drift)
export function shouldRedirectToSystemLeak(): boolean {
  const drift = getDriftLevel();
  if (!drift.effects.randomRedirects) return false;
  return Math.random() < 0.05; // 5% chance
}

// Visual glitch effects
export function getGlitchStyles(): React.CSSProperties {
  const drift = getDriftLevel();
  if (Math.random() > drift.effects.glitchChance) return {};

  return {
    transform: `translate(${Math.random() * 4 - 2}px, ${Math.random() * 4 - 2}px)`,
    filter: `hue-rotate(${Math.random() * 30}deg)`,
    opacity: 0.8 + Math.random() * 0.2,
  };
}

// Random headline mutation
export function mutateHeadline(headline: string): string {
  const drift = getDriftLevel();
  if (drift.level === 'normal') return headline;

  const mutations = [
    `BREAKING: ${headline}`,
    `${headline} (allegedly)`,
    `EXCLUSIVE: ${headline}`,
    `${headline} [REDACTED]`,
    `RUMOR: ${headline}`,
    `${headline} - sources say`,
  ];

  if (Math.random() < 0.3) {
    return mutations[Math.floor(Math.random() * mutations.length)];
  }

  return headline;
}

// Reality drift event log
const driftEvents: string[] = [];

export function logDriftEvent(event: string): void {
  driftEvents.push(`${new Date().toISOString()}: ${event}`);
  if (driftEvents.length > 50) driftEvents.shift();
}

export function getDriftEvents(): string[] {
  return driftEvents;
}

// Drift-aware storage (data gets corrupted at low stability)
export function driftStorageGet<T>(key: string, defaultValue: T): T {
  const drift = getDriftLevel();
  const data = localStorage.getItem(key);
  
  if (!data) return defaultValue;
  
  try {
    let parsed = JSON.parse(data);
    
    // Maybe corrupt the data
    if (drift.effects.textCorruption && typeof parsed === 'string' && Math.random() < 0.2) {
      parsed = corruptText(parsed);
      logDriftEvent(`Corrupted data in ${key}`);
    }
    
    return parsed as T;
  } catch {
    return defaultValue;
  }
}

export function driftStorageSet<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}
