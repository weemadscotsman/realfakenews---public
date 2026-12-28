/**
 * RSS Newsroom Intelligence Desk
 *
 * Pulls live headlines from real-world RSS feeds defined in config.ts,
 * strips HTML, extracts images, deduplicates across feeds, and maps
 * fresh topics to all 9 Real Fake News sections.
 */

import Parser from 'rss-parser';
import { RSS_FEEDS } from './config';

export interface RssHeadline {
  title: string;
  snippet: string;
  source: string;
  link: string;
  image?: string;
  pubDate: string;
  category: string;
}

export interface SectionTopicsResult {
  topicsBySection: Record<string, RssHeadline[]>;
  sourcesScanned: number;
  usedFallback: boolean;
}

const FEED_TIMEOUT_MS = 4500;
const ITEMS_PER_FEED = 4;

const FALLBACK_HEADLINES: Record<string, RssHeadline[]> = {
  breaking: [
    {
      title: 'Global supply chains brace for unusually dramatic Monday morning',
      snippet: 'Analysts report heightened kettle usage and mild spreadsheet fatigue.',
      source: 'RFNN Wire Fallback',
      link: '',
      pubDate: new Date().toISOString(),
      category: 'breaking',
    },
  ],
  politics: [
    {
      title: 'Lawmakers announce new committee to investigate why previous committee took so long',
      snippet: 'Officials promise findings by sometime after the next tea break.',
      source: 'RFNN Wire Fallback',
      link: '',
      pubDate: new Date().toISOString(),
      category: 'politics',
    },
  ],
  tech: [
    {
      title: 'Major tech firms race to add AI assistant buttons to everyday household objects',
      snippet: 'Early testers say the toaster still ignores polite requests.',
      source: 'RFNN Wire Fallback',
      link: '',
      pubDate: new Date().toISOString(),
      category: 'tech',
    },
  ],
  science: [
    {
      title: 'Researchers discover new pattern in how everyday objects vanish behind sofas',
      snippet: 'Funding committee requests three more years of cushion inspection.',
      source: 'RFNN Wire Fallback',
      link: '',
      pubDate: new Date().toISOString(),
      category: 'science',
    },
  ],
  business: [
    {
      title: 'Markets fluctuate sharply after executives use the word synergy fourteen times in one call',
      snippet: 'Retail traders respond by brewing a stronger mug of coffee.',
      source: 'RFNN Wire Fallback',
      link: '',
      pubDate: new Date().toISOString(),
      category: 'business',
    },
  ],
  entertainment: [
    {
      title: 'Hollywood announces reboot of beloved franchise before original leaves cinemas',
      snippet: 'Fans debate whether the trailer revealed the entire plot or just the snack bar.',
      source: 'RFNN Wire Fallback',
      link: '',
      pubDate: new Date().toISOString(),
      category: 'entertainment',
    },
  ],
  sports: [
    {
      title: 'Coach praises team spirit after match ends in chaotic draw',
      snippet: 'Pundits spend two hours dissecting a single throw-in.',
      source: 'RFNN Wire Fallback',
      link: '',
      pubDate: new Date().toISOString(),
      category: 'sports',
    },
  ],
  conspiracy: [
    {
      title: 'Mystery humming noise keeps suburban street awake until midnight',
      snippet: 'Neighbours debate whether it is a heat pump, a satellite, or a judgmental fridge.',
      source: 'RFNN Wire Fallback',
      link: '',
      pubDate: new Date().toISOString(),
      category: 'conspiracy',
    },
  ],
  resistance: [
    {
      title: 'Survey reveals growing distrust of mandatory software updates during dinner',
      snippet: 'Smart devices decline to comment pending reboot.',
      source: 'RFNN Wire Fallback',
      link: '',
      pubDate: new Date().toISOString(),
      category: 'resistance',
    },
  ],
};

function stripHtml(input: string | undefined): string {
  if (!input) return '';
  return input
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 260);
}

function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 72);
}

function pickSourceLabel(feedTitle: string | undefined, feedUrl: string): string {
  if (feedTitle && feedTitle.trim()) return feedTitle.trim().slice(0, 40);
  try {
    return new URL(feedUrl).hostname.replace(/^www\./, '');
  } catch {
    return 'RSS Feed';
  }
}

async function fetchSingleFeed(
  parser: Parser,
  feedUrl: string,
  category: string
): Promise<RssHeadline[]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const parsePromise = parser.parseURL(feedUrl);
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('RSS timeout')), FEED_TIMEOUT_MS);
    });
    const feed = await Promise.race([parsePromise, timeoutPromise]);
    const source = pickSourceLabel(feed.title, feedUrl);

    return (feed.items || [])
      .slice(0, ITEMS_PER_FEED)
      .filter((item) => Boolean(item.title && item.title.trim().length > 8))
      .map((item: any) => {
        let image: string | undefined;
        if (item.enclosure?.url && (!item.enclosure.type || item.enclosure.type.startsWith('image'))) {
          image = item.enclosure.url;
        } else if (item.mediaContent?.['$']?.url) {
          image = item.mediaContent['$'].url;
        } else if (item.mediaThumbnail?.['$']?.url) {
          image = item.mediaThumbnail['$'].url;
        }
        return {
          title: item.title.trim(),
          snippet: stripHtml(item.contentSnippet || item.description || item.contentEncoded || ''),
          source,
          link: item.link || '',
          image,
          pubDate: item.pubDate || new Date().toISOString(),
          category,
        };
      });
  } catch (err: any) {
    console.warn(`[RssDesk] Feed skipped (${feedUrl}): ${err?.message || 'error'}`);
    return [];
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Fetches, deduplicates, and allocates real-world RSS headlines for all 9 newsroom sections.
 * Keeps feeds fast by sampling top 2 feeds per category with a 4.5s timeout each.
 */
export async function fetchSectionTopics(
  targetSections?: string[]
): Promise<SectionTopicsResult> {
  const parser = new Parser({
    customFields: {
      item: [
        ['media:content', 'mediaContent'],
        ['media:thumbnail', 'mediaThumbnail'],
        ['enclosure', 'enclosure'],
        ['content:encoded', 'contentEncoded'],
      ],
    },
  });

  const categoriesToPull = ['politics', 'tech', 'science', 'business', 'entertainment', 'sports', 'memes'];
  const feedJobs: Array<{ category: string; url: string }> = [];

  for (const cat of categoriesToPull) {
    const urls = (RSS_FEEDS[cat] || []).slice(0, 2);
    for (const url of urls) {
      feedJobs.push({ category: cat, url });
    }
  }

  const settled = await Promise.allSettled(
    feedJobs.map((job) => fetchSingleFeed(parser, job.url, job.category))
  );

  const seen = new Set<string>();
  const byCategory: Record<string, RssHeadline[]> = {};
  const allUnique: RssHeadline[] = [];

  settled.forEach((res) => {
    if (res.status !== 'fulfilled') return;
    for (const item of res.value) {
      const key = normalizeTitleKey(item.title);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      if (!byCategory[item.category]) byCategory[item.category] = [];
      byCategory[item.category].push(item);
      allUnique.push(item);
    }
  });

  const sections =
    targetSections && targetSections.length > 0
      ? targetSections
      : [
          'breaking',
          'politics',
          'tech',
          'science',
          'business',
          'entertainment',
          'sports',
          'conspiracy',
          'resistance',
        ];

  const topicsBySection: Record<string, RssHeadline[]> = {};
  const usedAcrossSections = new Set<string>();

  const pickFresh = (pool: RssHeadline[], fallbackKey: string): RssHeadline[] => {
    const fresh = pool.filter((h) => !usedAcrossSections.has(normalizeTitleKey(h.title)));
    const sourcePool = fresh.length > 0 ? fresh : pool;
    const picked = sourcePool.slice(0, 3);
    if (picked.length > 0) {
      usedAcrossSections.add(normalizeTitleKey(picked[0].title));
      return picked;
    }
    return FALLBACK_HEADLINES[fallbackKey] || FALLBACK_HEADLINES.breaking;
  };

  for (const sec of sections) {
    if (sec === 'breaking') {
      topicsBySection[sec] = pickFresh(allUnique, 'breaking');
    } else if (sec === 'conspiracy') {
      const pool = [...(byCategory.memes || []), ...(byCategory.science || []), ...allUnique];
      topicsBySection[sec] = pickFresh(pool, 'conspiracy');
    } else if (sec === 'resistance') {
      const pool = [...(byCategory.tech || []), ...(byCategory.memes || []), ...allUnique];
      topicsBySection[sec] = pickFresh(pool, 'resistance');
    } else {
      topicsBySection[sec] = pickFresh(byCategory[sec] || [], sec);
    }
  }

  return {
    topicsBySection,
    sourcesScanned: allUnique.length,
    usedFallback: allUnique.length === 0,
  };
}
