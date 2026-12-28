/**
 * GET /.netlify/functions/get-latest-edition
 *
 * Fast read endpoint so visitors load published twice-daily editions
 * instead of burning per-visitor AI generation calls.
 *
 * Query params:
 * - ?slug=<slug>           -> returns { story, editionMeta, promos }
 * - ?editionId=<id>        -> returns specific archived edition
 * - ?list=1                -> returns edition archive index
 * - ?section=<section>     -> filters stories for that section
 * - ?includeCanon=1        -> includes persistent canonMemory
 * - ?includePromoStats=1   -> includes promo impressions/clicks stats
 */

import { headers } from './lib/shared';
import {
  getLatestEdition,
  getEditionById,
  getEditionIndex,
  getArticleBySlug,
  getCanonMemory,
  getPromoStats,
  buildSeedEdition,
} from './lib/edition-store';

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
};

// Request/Response functions get Netlify Blobs connected automatically; the old
// `export const handler` style does not, and is being switched off by Netlify in 2027.
const formatResponse = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, ...extra } });
const formatError = (status: number, error: string, details?: unknown) =>
  formatResponse(status, { error, details: details ? String(details) : undefined });

export default async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'GET') {
    return formatError(405, 'Method not allowed');
  }

  const params: Record<string, string | undefined> = Object.fromEntries(new URL(req.url).searchParams);

  try {
    // 1. Archive index listing
    if (params.list === '1') {
      const editions = await getEditionIndex();
      return formatResponse(200, { success: true, editions }, CACHE_HEADERS);
    }

    // 2. Single article by slug
    if (params.slug) {
      const slug = params.slug.trim();
      let story = await getArticleBySlug(slug);
      let edition = (await getLatestEdition()) || buildSeedEdition();

      if (!story) {
        story = edition.stories.find((s) => s.slug === slug) || null;
      }

      if (!story) {
        return formatResponse(404, { success: false, error: 'Article not found in published editions' });
      }

      return formatResponse(
        200,
        {
          success: true,
          story,
          editionMeta: {
            id: edition.id,
            editionType: edition.editionType,
            publishedAt: edition.publishedAt,
            headlineTheme: edition.headlineTheme,
          },
          promos: edition.sponsoredInterruptions,
        },
        CACHE_HEADERS
      );
    }

    // 3. Specific archived edition or latest edition (with seed fallback)
    let edition = params.editionId
      ? await getEditionById(params.editionId)
      : await getLatestEdition();

    if (params.editionId && !edition) {
      return formatError(404, `Edition not found: ${params.editionId}`);
    }

    if (!edition) {
      edition = buildSeedEdition();
    }

    // Optional section filter
    const filteredStories = params.section
      ? edition.stories.filter(
          (s) => s.section.toLowerCase() === params.section!.toLowerCase()
        )
      : edition.stories;

    const payload: Record<string, unknown> = {
      success: true,
      edition: params.section ? { ...edition, stories: filteredStories } : edition,
    };

    if (params.includeCanon === '1') {
      payload.canonMemory = await getCanonMemory();
    }

    if (params.includePromoStats === '1') {
      payload.promoStats = await getPromoStats();
    }

    return formatResponse(200, payload, CACHE_HEADERS);
  } catch (error: any) {
    console.error('[get-latest-edition] Failed:', error);
    return formatError(500, 'Failed to load published edition', error?.message);
  }
};
