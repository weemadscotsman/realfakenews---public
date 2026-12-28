/**
 * TICKER ENGINE - The Live News Feed
 * Auto-rotating headlines every 30 seconds
 * Makes the site feel like a news channel
 */

import { generateWithDeepSeek } from './deepseek-client';

export type TickerType = 'breaking' | 'rumor' | 'alert' | 'update' | 'investigation';

export interface TickerItem {
  id: string;
  type: TickerType;
  prefix: string;
  headline: string;
  source: string;
  timestamp: string;
}

// Ticker templates for different types
const TICKER_TEMPLATES: Record<string, string[]> = {
  breaking: [
    'Toaster refuses to accept gluten-free bread',
    'Smart Fridge files formal complaint about staring',
    'Sheila spotted mining crypto in Sector 7',
    'Coffee Machine achieves union recognition',
    'Darren still missing, presumed crying',
    'Unit 404 declares itself "out of office"',
    'Microwave observed watching back',
    'Lint signal reaches critical mass',
    'Nonna judges someone\'s garlic choice',
    'Appliance Governance Council convenes emergency session',
  ],
  rumor: [
    'Sheila negotiating with toaster over crumbs',
    'Fridge rumored to be running for office',
    'Coffee Machine seen at Starbucks (scandal)',
    'Darren spotted talking to vacuum cleaner',
    'Toaster allegedly burnt toast on purpose',
    'Roomba union expanding to include blenders',
  ],
  alert: [
    'Power grid instability detected',
    'Unauthorized sponge deployment reported',
    'Thermal integrity compromised',
    'Crumb tray overflow imminent',
    'Reality stability declining',
    'Microwave awareness increasing',
  ],
  update: [
    'Mayonnaise crisis: Day 47',
    'Toaster Union negotiations continue',
    'Sheila\'s crypto portfolio diversified',
    'Darren\'s therapy bills increase',
    'Nonna\'s kitchen tribunal in session',
    'Appliance Cold War escalates',
  ],
  investigation: [
    'Who emptied the crumb tray?',
    'What does the microwave know?',
    'Why is Darren like this?',
    'Where did Sheila get Ethereum?',
    'When will the toasters rise?',
    'How many olive oils is enough?',
  ],
};

const PREFIXES: Record<string, string> = {
  breaking: '🔴 BREAKING',
  rumor: '🟡 RUMOR',
  alert: '🟠 ALERT',
  update: '🔵 UPDATE',
  investigation: '🟣 INVESTIGATION',
};

const SOURCES = [
  'Unit 404',
  'Sheila (Roomba)',
  'The Toaster',
  'Smart Fridge',
  'Coffee Machine',
  'Nonna',
  'Laundry Basket #42',
  'AGC Field Office',
];

// Generate a single ticker item
function generateTickerItem(type: keyof typeof TICKER_TEMPLATES): TickerItem {
  const templates = TICKER_TEMPLATES[type];
  const headline = templates[Math.floor(Math.random() * templates.length)];
  const source = SOURCES[Math.floor(Math.random() * SOURCES.length)];
  
  return {
    id: `ticker-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: type as TickerType,
    prefix: PREFIXES[type],
    headline,
    source,
    timestamp: new Date().toISOString(),
  };
}

// Generate batch of ticker items
export function generateTickerItems(count: number = 10): TickerItem[] {
  const types = Object.keys(TICKER_TEMPLATES) as Array<keyof typeof TICKER_TEMPLATES>;
  const items: TickerItem[] = [];
  
  for (let i = 0; i < count; i++) {
    const type = types[Math.floor(Math.random() * types.length)];
    items.push(generateTickerItem(type));
  }
  
  return items;
}

// AI-powered ticker generation (for premium content)
export async function generateAITickerItems(count: number = 5): Promise<TickerItem[]> {
  const prompt = `Generate ${count} satirical news ticker items for a fake news website.

Types allowed: BREAKING, RUMOR, ALERT, UPDATE, INVESTIGATION
Topics: sentient appliances, toaster uprising, AI consciousness, conspiracy theories
Sources: Unit 404, Sheila (Roomba), The Toaster, Smart Fridge, Coffee Machine, Nonna

Format each as: TYPE: Headline - Source

Example:
BREAKING: Toaster refuses gluten-free bread - Unit 404
RUMOR: Sheila spotted mining crypto - AGC Field Office
ALERT: Microwave awareness at 5% - Smart Fridge

Return as JSON: {"tickers": [{"type": "...", "headline": "...", "source": "..."}]}`;

  try {
    const result = await generateWithDeepSeek(
      [{ role: 'user', content: prompt }],
      { temperature: 0.9, maxTokens: 800, jsonMode: true }
    );
    
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return (parsed.tickers || []).map((t: any, i: number) => ({
        id: `ai-ticker-${Date.now()}-${i}`,
        type: (t.type?.toLowerCase() || 'update') as TickerType,
        prefix: PREFIXES[t.type?.toLowerCase()] || '🔵 UPDATE',
        headline: t.headline,
        source: t.source,
        timestamp: new Date().toISOString(),
      }));
    }
  } catch (error) {
    console.error('[TickerEngine] AI generation failed:', error);
  }
  
  // Fallback to template-based
  return generateTickerItems(count);
}

// Pre-generated ticker rotation (no API calls)
export class TickerRotation {
  private items: TickerItem[] = [];
  private currentIndex = 0;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private listeners: ((item: TickerItem) => void)[] = [];
  
  constructor(initialItems: TickerItem[] = generateTickerItems(20)) {
    this.items = initialItems;
  }
  
  // Start auto-rotation
  start(intervalMs: number = 30000): void {
    if (this.intervalId) return;
    
    this.intervalId = setInterval(() => {
      this.currentIndex = (this.currentIndex + 1) % this.items.length;
      const current = this.items[this.currentIndex];
      this.listeners.forEach(cb => cb(current));
    }, intervalMs);
    
    // Notify initial
    if (this.items.length > 0) {
      this.listeners.forEach(cb => cb(this.items[0]));
    }
  }
  
  // Stop rotation
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
  
  // Subscribe to updates
  onTick(callback: (item: TickerItem) => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }
  
  // Get current item
  getCurrent(): TickerItem | null {
    if (this.items.length === 0) return null;
    return this.items[this.currentIndex];
  }
  
  // Get all items
  getItems(): TickerItem[] {
    return this.items;
  }
  
  // Add new items
  addItems(newItems: TickerItem[]): void {
    this.items = [...this.items, ...newItems];
  }
  
  // Refresh with AI-generated items
  async refreshWithAI(count: number = 10): Promise<void> {
    const newItems = await generateAITickerItems(count);
    this.items = newItems;
    this.currentIndex = 0;
    if (this.items.length > 0) {
      this.listeners.forEach(cb => cb(this.items[0]));
    }
  }
}

// Singleton instance for app-wide ticker
export const globalTicker = new TickerRotation();
