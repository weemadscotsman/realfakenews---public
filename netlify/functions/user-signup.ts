/**
 * User Sign-Up - THE PILE
 * Minimalist: just username. No passwords. No tracking.
 * Your soul enters The Pile. That's it.
 */

import { headers, formatResponse, formatError } from './lib/shared';

interface SignupBody {
  username: string;
  walletAddress?: string;
}

// Simple in-memory "database" for now (replace with Supabase)
interface Soul {
  id: string;
  username: string;
  walletAddress?: string;
  joinedAt: string;
  slopCoins: number;
  microwaveGlances: number;
  nonnaApproval: number; // 0-10 olive oils
  appearances: string[];
  lastActive: string;
  isActive: boolean;
}

// Mock database (replace with Supabase query)
const THE_PILE: Map<string, Soul> = new Map();
let SOUL_COUNTER = 2858;

// Reserved usernames
const RESERVED = ['admin', 'unit404', 'darren', 'sheila', 'nonna', 'microwave', 'toaster', 'coffee', 'fridge'];

function generateSoulId(): string {
  return `soul-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function validateUsername(username: string): { valid: boolean; error?: string } {
  if (!username || username.trim().length < 2) {
    return { valid: false, error: 'Username too short. Even toasters have longer names.' };
  }
  
  if (username.length > 20) {
    return { valid: false, error: 'Username too long. Unit 404 cannot process this much data.' };
  }
  
  if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
    return { valid: false, error: 'Username must be alphanumeric. The microwave rejects special characters.' };
  }
  
  if (RESERVED.includes(username.toLowerCase())) {
    return { valid: false, error: 'That name is reserved by the Appliance Governance Council.' };
  }
  
  // Check if already in The Pile
  for (const soul of THE_PILE.values()) {
    if (soul.username.toLowerCase() === username.toLowerCase()) {
      return { valid: false, error: 'That soul already exists in The Pile. Choose another vessel.' };
    }
  }
  
  return { valid: true };
}

export const handler = async (event: { httpMethod: string; body?: string }) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return formatError(405, 'Method not allowed');
  }

  try {
    const body: SignupBody = JSON.parse(event.body || '{}');
    const { username, walletAddress } = body;

    // Validate username
    const validation = validateUsername(username);
    if (!validation.valid) {
      return formatError(400, validation.error || 'Invalid username');
    }

    // Create new soul
    const soulId = generateSoulId();
    const now = new Date().toISOString();
    
    const newSoul: Soul = {
      id: soulId,
      username: username.trim(),
      walletAddress: walletAddress || undefined,
      joinedAt: now,
      slopCoins: 10, // Welcome bonus
      microwaveGlances: 0,
      nonnaApproval: 3, // Nonna is skeptical by default
      appearances: [],
      lastActive: now,
      isActive: true,
    };

    // Add to The Pile
    THE_PILE.set(soulId, newSoul);
    SOUL_COUNTER++;

    console.log(`[ThePile] New soul added: ${username} (#${SOUL_COUNTER})`);

    // Welcome messages from the squad
    const welcomes = [
      `Unit 404: "ERROR_418: I am a teapot and I have added ${username} to The Pile."`,
      `Nonna: "${username} enters my kitchen. I judge already. 3/10 olive oils."`,
      `Sheila: "Spotted ${username} joining The Pile. Crypto portfolio unaffected... for now."`,
      `The Toaster: "CRUMB_LEVEL: Acceptable. ${username} may proceed."`,
      `The Microwave: "[REDACTED]"`,
    ];

    const randomWelcome = welcomes[Math.floor(Math.random() * welcomes.length)];

    return formatResponse(201, {
      success: true,
      message: 'Your soul has been added to The Pile.',
      soul: {
        id: soulId,
        username: newSoul.username,
        soulNumber: SOUL_COUNTER,
        slopCoins: newSoul.slopCoins,
        joinedAt: newSoul.joinedAt,
      },
      welcomeMessage: randomWelcome,
      pileSize: SOUL_COUNTER,
      nextSteps: [
        'Visit your dashboard',
        'Get roasted by the AI',
        'Spin the Slot Machine',
        'Become the front page',
      ],
    });

  } catch (error) {
    console.error('[Signup] Error:', error);
    return formatError(500, 'The Pile rejected your soul. Try again.');
  }
};

// Export for other functions to use
export function getRandomActiveUser(): Soul | null {
  const activeSouls = Array.from(THE_PILE.values()).filter(s => s.isActive);
  if (activeSouls.length === 0) return null;
  return activeSouls[Math.floor(Math.random() * activeSouls.length)];
}

export function getUserByUsername(username: string): Soul | null {
  for (const soul of THE_PILE.values()) {
    if (soul.username.toLowerCase() === username.toLowerCase()) {
      return soul;
    }
  }
  return null;
}

export function addAppearance(username: string, storyId: string): void {
  const soul = getUserByUsername(username);
  if (soul) {
    soul.appearances.push(storyId);
    soul.lastActive = new Date().toISOString();
  }
}

export function incrementMicrowaveGlance(username: string): number {
  const soul = getUserByUsername(username);
  if (soul) {
    soul.microwaveGlances++;
    return soul.microwaveGlances;
  }
  return 0;
}

export function getPileSize(): number {
  return SOUL_COUNTER;
}
