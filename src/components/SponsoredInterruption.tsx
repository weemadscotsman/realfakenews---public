import { ExternalLink, Megaphone } from 'lucide-react';
import { useRealityLayer } from '@/hooks/useRealityLayer';
import type { SponsoredBreak } from '@/types/newsroom';

interface SponsoredInterruptionProps {
  promo: SponsoredBreak | null;
  compact?: boolean;
}

/**
 * Clearly labelled broadcast ad break promoting the PURP / PERP ecosystem.
 * Styled distinctly from editorial news cards so promotions are never mistaken
 * for real reporting.
 */
export function SponsoredInterruption({ promo, compact = false }: SponsoredInterruptionProps) {
  const isRealityRevealed = useRealityLayer();

  if (!promo) return null;

  return (
    <div className={compact ? 'my-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6'}>
      <aside
        aria-label={`Sponsored promotion for ${promo.name}`}
        className={`relative rounded-xl border-2 border-dashed p-5 sm:p-6 transition-all ${
          isRealityRevealed
            ? 'bg-zinc-950 border-amber-500/70 text-amber-100'
            : 'bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border-amber-500 text-gray-900 shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                isRealityRevealed
                  ? 'bg-amber-500 text-black'
                  : 'bg-black text-amber-300'
              }`}
            >
              <Megaphone className="w-3 h-3" />
              SPONSORED INTERRUPTION
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                isRealityRevealed
                  ? 'bg-amber-950 text-amber-300 border border-amber-700'
                  : 'bg-amber-200/80 text-amber-950'
              }`}
            >
              {promo.category}
            </span>
          </div>
          <span
            className={`text-[10px] font-mono uppercase tracking-wider ${
              isRealityRevealed ? 'text-amber-400/80' : 'text-amber-900/70'
            }`}
          >
            {promo.disclosure}
          </span>
        </div>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <p
              className={`text-base sm:text-lg font-bold leading-snug ${
                isRealityRevealed ? 'text-amber-100' : 'text-gray-900'
              }`}
            >
              “{promo.pitch}”
            </p>
            <p
              className={`text-xs sm:text-sm ${
                isRealityRevealed ? 'text-amber-300/80' : 'text-gray-700'
              }`}
            >
              <strong className="font-black">{promo.name}</strong> — {promo.tagline}
            </p>
          </div>

          <div className="shrink-0">
            <a
              href={promo.clickUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-black uppercase tracking-wide transition-transform hover:-translate-y-0.5 ${
                isRealityRevealed
                  ? 'bg-amber-500 hover:bg-amber-400 text-black'
                  : 'bg-black hover:bg-gray-800 text-amber-300 shadow'
              }`}
            >
              {promo.ctaText}
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
}
