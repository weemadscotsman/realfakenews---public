/**
 * Editable Ecosystem Promo Catalog & Rotation Helper
 *
 * Imports promos.json statically so Netlify esbuild bundles it cleanly
 * without runtime filesystem path issues.
 */

import rawPromos from '../data/promos.json';

export interface PromoItem {
  id: string;
  name: string;
  category: string;
  tagline: string;
  defaultPitch: string;
  ctaText: string;
  targetUrl: string;
  badge: string;
  active: boolean;
  weight: number;
  placeholderUrl?: boolean;
  todo?: string;
}

export interface SponsoredBreak {
  promoId: string;
  slot: string;
  name: string;
  category: string;
  badge: string;
  tagline: string;
  pitch: string;
  ctaText: string;
  clickUrl: string;
  targetUrl: string;
  disclosure: string;
  placeholderUrl?: boolean;
}

export interface PromoStatsSnapshot {
  updatedAt: string;
  /** Editions already counted as impressions. */
  countedEditions?: string[];
  items: Record<
    string,
    {
      impressions: number;
      clicks: number;
      lastClickedAt?: string;
    }
  >;
}

const PROMOS = rawPromos as PromoItem[];

export function getAllPromos(): PromoItem[] {
  return PROMOS;
}

export function getActivePromos(): PromoItem[] {
  return PROMOS.filter((p) => p.active);
}

export function getPromoById(id: string): PromoItem | undefined {
  return PROMOS.find((p) => p.id === id && p.active);
}

export function buildTrackedClickUrl(promoId: string, editionId: string, slot: string): string {
  const params = new URLSearchParams({
    id: promoId,
    edition: editionId,
    slot,
  });
  return `/.netlify/functions/promo-click?${params.toString()}`;
}

/**
 * Selects N distinct active promos, favoring higher-weight items that have
 * received fewer impressions so every product in the ecosystem rotates fairly.
 */
export function selectPromosForEdition(
  count: number,
  stats?: PromoStatsSnapshot | null
): PromoItem[] {
  const active = getActivePromos();
  if (active.length === 0) return [];

  const scored = active.map((promo) => {
    const impressions = stats?.items?.[promo.id]?.impressions ?? 0;
    const clicks = stats?.items?.[promo.id]?.clicks ?? 0;
    const weight = Math.max(1, promo.weight || 1);
    const ctrBonus = impressions >= 5 ? Math.min(0.4, clicks / impressions) : 0.15;
    // Lower score = higher priority to show next
    const priorityScore = (impressions + 1) / weight - ctrBonus + Math.random() * 0.6;
    return { promo, priorityScore };
  });

  scored.sort((a, b) => a.priorityScore - b.priorityScore);
  return scored.slice(0, Math.min(count, scored.length)).map((s) => s.promo);
}

export function buildSponsoredBreak(
  promo: PromoItem,
  editionId: string,
  slot: string,
  customPitch?: string
): SponsoredBreak {
  return {
    promoId: promo.id,
    slot,
    name: promo.name,
    category: promo.category,
    badge: promo.badge || 'SPONSORED INTERRUPTION',
    tagline: promo.tagline,
    pitch: (customPitch && customPitch.trim().length > 15 ? customPitch.trim() : promo.defaultPitch),
    ctaText: promo.ctaText,
    clickUrl: buildTrackedClickUrl(promo.id, editionId, slot),
    targetUrl: promo.targetUrl,
    disclosure: 'AD · PURP ECOSYSTEM PROMOTION (clearly separate from news satire)',
    placeholderUrl: promo.placeholderUrl,
  };
}
