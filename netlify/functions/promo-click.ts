/**
 * GET /.netlify/functions/promo-click?id=<promoId>&edition=<editionId>&slot=<slot>
 *
 * Strictly validated ecosystem promo redirect & click tracker.
 * Prevents open redirects by only allowing promo IDs present in promos.json.
 * Pass ?stats=1 to inspect active catalog and click/impression totals.
 */

import { headers } from './lib/shared';
import { getPromoById, getAllPromos } from './lib/promo-catalog';
import { getPromoStats, recordPromoClick } from './lib/edition-store';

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

  // Stats view
  if (params.stats === '1') {
    const stats = await getPromoStats();
    const promos = getAllPromos().map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      active: p.active,
      targetUrl: p.targetUrl,
      placeholderUrl: !!p.placeholderUrl,
      impressions: stats.items[p.id]?.impressions ?? 0,
      clicks: stats.items[p.id]?.clicks ?? 0,
      ctr:
        (stats.items[p.id]?.impressions ?? 0) > 0
          ? Number(
              (
                ((stats.items[p.id]?.clicks ?? 0) /
                  (stats.items[p.id]?.impressions ?? 1)) *
                100
              ).toFixed(2)
            )
          : 0,
      lastClickedAt: stats.items[p.id]?.lastClickedAt || null,
    }));

    return formatResponse(200, {
      success: true,
      updatedAt: stats.updatedAt,
      promos,
    });
  }

  // Click tracking + validated 302 redirect
  const promoId = (params.id || '').trim();
  const promo = getPromoById(promoId);
  if (!promo) {
    return formatError(404, `Unknown or inactive promo ID: ${promoId || '(missing)'}`);
  }

  try {
    await recordPromoClick(promo.id, {
      editionId: params.edition,
      slot: params.slot,
    });
  } catch (err: any) {
    // Still redirect visitor even if analytics write fails transiently
    console.warn('[promo-click] Click record failed:', err?.message);
  }

  return new Response(null, {
    status: 302,
    headers: { Location: promo.targetUrl, 'Cache-Control': 'no-store' },
  });
};
