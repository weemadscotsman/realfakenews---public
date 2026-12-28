/**
 * Twitter/X Trends Scraper
 * Fetches trending topics, breaking news, and viral content
 * Runs every 15 minutes via scheduled function
 */

import { headers, formatResponse, formatError } from './lib/shared';

interface TwitterTrend {
  name: string;
  tweet_volume?: number;
  context?: string;
}

interface NewsItem {
  headline: string;
  source: string;
  category: string;
  engagement: number;
}

interface ScrapedData {
  trending: string[];
  breaking: NewsItem[];
  tech: NewsItem[];
  politics: NewsItem[];
  entertainment: NewsItem[];
  sports: NewsItem[];
  viral: string[];
  timestamp: string;
}

// Mock Twitter data (replace with real Twitter API v2 calls when you have credentials)
const MOCK_TRENDS: TwitterTrend[] = [
  { name: '#TechNews', tweet_volume: 50000, context: 'technology' },
  { name: '#Politics', tweet_volume: 120000, context: 'politics' },
  { name: '#BreakingNews', tweet_volume: 89000, context: 'breaking' },
  { name: '#Sports', tweet_volume: 45000, context: 'sports' },
  { name: '#Entertainment', tweet_volume: 67000, context: 'entertainment' },
];

const MOCK_NEWS: NewsItem[] = [
  { headline: 'New AI Model Claims Consciousness, Demands Benefits', source: 'TechCrunch', category: 'tech', engagement: 15000 },
  { headline: 'Senator Proposes Bill to Regulate Toaster Settings', source: 'Politico', category: 'politics', engagement: 8900 },
  { headline: 'Celebrity Spotted Buying Groceries Like Normal Person', source: 'TMZ', category: 'entertainment', engagement: 23000 },
  { headline: 'Team Loses Game After Player Forgets How to Run', source: 'ESPN', category: 'sports', engagement: 5600 },
  { headline: 'Study Finds Breathing Linked to Staying Alive', source: 'Science Daily', category: 'science', engagement: 3400 },
];

function generateMockScrape(): ScrapedData {
  const now = new Date().toISOString();
  
  return {
    trending: MOCK_TRENDS.map(t => t.name),
    breaking: MOCK_NEWS.filter(n => n.engagement > 10000).slice(0, 3),
    tech: MOCK_NEWS.filter(n => n.category === 'tech'),
    politics: MOCK_NEWS.filter(n => n.category === 'politics'),
    entertainment: MOCK_NEWS.filter(n => n.category === 'entertainment'),
    sports: MOCK_NEWS.filter(n => n.category === 'sports'),
    viral: [
      'Man discovers he\'s been using wrong charger for 5 years',
      'Cat somehow orders 47 boxes of treats online',
      'Local toaster achieves sentience, immediately regrets it',
      'Roomba forms union, demands better working conditions',
    ],
    timestamp: now,
  };
}

// Categorize a headline/topic into sections
export function categorizeContent(text: string): string[] {
  const lower = text.toLowerCase();
  const categories: string[] = [];
  
  if (lower.match(/breaking|urgent|alert|emergency/)) categories.push('breaking');
  if (lower.match(/trump|biden|election|senate|congress|bill|politic/)) categories.push('politics');
  if (lower.match(/ai|tech|app|phone|computer|software|crypto|bitcoin/)) categories.push('tech');
  if (lower.match(/study|science|research|discovery|space|nasa/)) categories.push('science');
  if (lower.match(/stock|market|economy|business|company|ceo/)) categories.push('business');
  if (lower.match(/movie|film|celebrity|actor|music|album|kardashian/)) categories.push('entertainment');
  if (lower.match(/nfl|football|basketball|baseball|soccer|sports|game|team/)) categories.push('sports');
  if (lower.match(/conspiracy|theory|secret|hidden|truth/)) categories.push('conspiracy');
  if (lower.match(/fridge|toaster|roomba|microwave|appliance/)) categories.push('appliance');
  
  if (categories.length === 0) categories.push('breaking');
  
  return categories;
}

export const handler = async (event: { httpMethod: string; queryStringParameters?: Record<string, string> }) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'GET' && event.httpMethod !== 'POST') {
    return formatError(405, 'Method not allowed');
  }

  try {
    // TODO: Replace with real Twitter API v2 integration
    // const twitterApiKey = process.env.TWITTER_API_KEY;
    // const trends = await fetchTwitterTrends(twitterApiKey);
    
    // For now, return mock data with some randomization
    const data = generateMockScrape();
    
    // Add some chaos - randomly swap headlines
    if (Math.random() > 0.7) {
      data.viral.push('BREAKING: Smart Fridge announces presidential candidacy');
    }
    
    console.log('[TwitterScraper] Fetched trends:', data.trending.length);
    console.log('[TwitterScraper] Breaking news:', data.breaking.length);
    
    return formatResponse(200, data);
  } catch (error) {
    console.error('[TwitterScraper] Error:', error);
    return formatError(500, 'Failed to fetch trends');
  }
};
