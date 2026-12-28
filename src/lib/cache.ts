/**
 * CACHE SYSTEM
 * 12-hour cache to match newsroom cycle (06:00 and 18:00 GMT)
 * Prevents API abuse and makes satire feel like editorial releases
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

const CACHE_DURATION = 12 * 60 * 60 * 1000; // 12 hours in milliseconds

class SectionCache {
  private cache: Map<string, CacheEntry<any>> = new Map();

  // Generate cache key from section + date
  private getKey(section: string): string {
    const now = new Date();
    const cycle = now.getUTCHours() >= 6 && now.getUTCHours() < 18 ? 'morning' : 'evening';
    const date = now.toISOString().split('T')[0];
    return `${section}-${date}-${cycle}`;
  }

  // Get cached data if valid
  get<T>(section: string): T | null {
    const key = this.getKey(section);
    const entry = this.cache.get(key);

    if (!entry) return null;

    // Check if expired
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    console.log(`[Cache] Hit for ${section} (expires in ${Math.floor((entry.expiresAt - Date.now()) / 1000 / 60)} min)`);
    return entry.data as T;
  }

  // Store data with 12-hour expiry
  set<T>(section: string, data: T): void {
    const key = this.getKey(section);
    const now = Date.now();
    
    this.cache.set(key, {
      data,
      timestamp: now,
      expiresAt: now + CACHE_DURATION,
    });

    console.log(`[Cache] Stored ${section} for 12 hours`);
  }

  // Force refresh (clear cache for section)
  invalidate(section: string): void {
    const key = this.getKey(section);
    this.cache.delete(key);
    console.log(`[Cache] Invalidated ${section}`);
  }

  // Clear all cache
  clear(): void {
    this.cache.clear();
    console.log('[Cache] Cleared all');
  }

  // Get cache status for debugging
  getStatus(): { section: string; expiresIn: number }[] {
    const now = Date.now();
    return Array.from(this.cache.entries()).map(([key, entry]) => ({
      section: key,
      expiresIn: Math.floor((entry.expiresAt - now) / 1000 / 60), // minutes
    }));
  }
}

// Singleton instance
export const sectionCache = new SectionCache();

// Cache wrapper for async functions
export async function withCache<T>(
  section: string,
  generator: () => Promise<T>,
  forceRefresh = false
): Promise<T> {
  // Try cache first
  if (!forceRefresh) {
    const cached = sectionCache.get<T>(section);
    if (cached) return cached;
  }

  // Generate fresh content
  console.log(`[Cache] Miss for ${section}, generating...`);
  const data = await generator();
  
  // Store in cache
  sectionCache.set(section, data);
  
  return data;
}

// Schedule cache invalidation at newsroom cycle times
export function scheduleCacheInvalidation(): void {
  const now = new Date();
  const next6AM = new Date(now);
  next6AM.setUTCHours(6, 0, 0, 0);
  if (next6AM <= now) next6AM.setUTCDate(next6AM.getUTCDate() + 1);
  
  const next6PM = new Date(now);
  next6PM.setUTCHours(18, 0, 0, 0);
  if (next6PM <= now) next6PM.setUTCDate(next6PM.getUTCDate() + 1);
  
  const nextCycle = next6AM < next6PM ? next6AM : next6PM;
  const timeUntil = nextCycle.getTime() - now.getTime();
  
  console.log(`[Cache] Next invalidation scheduled for ${nextCycle.toISOString()} (${Math.floor(timeUntil / 1000 / 60)} min)`);
  
  setTimeout(() => {
    console.log('[Cache] Newsroom cycle triggered - clearing cache');
    sectionCache.clear();
    scheduleCacheInvalidation(); // Schedule next one
  }, timeUntil);
}
