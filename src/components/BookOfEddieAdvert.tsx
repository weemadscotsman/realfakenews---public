import { BookOpen, ExternalLink, Megaphone } from 'lucide-react';
import { useRealityLayer } from '@/hooks/useRealityLayer';
import { useNewsroom } from '@/context/NewsroomContext';

interface BookOfEddieAdvertProps {
  slot?: string;
  compact?: boolean;
}

function trackedUrl(promoId: string, editionId: string, slot: string): string {
  const params = new URLSearchParams({
    id: promoId,
    edition: editionId,
    slot,
  });
  return `/.netlify/functions/promo-click?${params.toString()}`;
}

/**
 * Clearly labelled advert for the four live Amazon UK listings of The Book of Eddie.
 * Leads with Volume One, then offers Volume Two as the next read. Every link routes
 * through promo-click so each advert's clicks are counted individually.
 */
export function BookOfEddieAdvert({ slot = 'home-lead', compact = false }: BookOfEddieAdvertProps) {
  const isRealityRevealed = useRealityLayer();
  const { edition } = useNewsroom();
  const editionId = edition?.id || 'site';

  const cardClass = isRealityRevealed
    ? 'bg-zinc-900/90 border-amber-500/40 text-amber-50'
    : 'bg-white border-amber-300 text-gray-900 shadow-sm';

  const secondaryBtnClass = isRealityRevealed
    ? 'border border-amber-500/60 text-amber-200 hover:bg-amber-950/60'
    : 'border border-gray-900 text-gray-900 hover:bg-amber-100';

  const primaryBtnClass = isRealityRevealed
    ? 'bg-amber-500 hover:bg-amber-400 text-black'
    : 'bg-black hover:bg-gray-800 text-amber-300';

  return (
    <div className={compact ? 'my-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6'}>
      <aside
        aria-label="Advert: The Book of Eddie on Amazon UK"
        className={`relative w-full overflow-hidden rounded-2xl border-2 border-dashed p-4 sm:p-6 transition-all ${
          isRealityRevealed
            ? 'bg-zinc-950 border-amber-500/70 text-amber-100'
            : 'bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 border-amber-500 text-gray-900 shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                isRealityRevealed ? 'bg-amber-500 text-black' : 'bg-black text-amber-300'
              }`}
            >
              <Megaphone className="w-3 h-3 shrink-0" />
              ADVERT
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                isRealityRevealed
                  ? 'bg-amber-950 text-amber-300 border border-amber-700'
                  : 'bg-amber-200/80 text-amber-950'
              }`}
            >
              THE BOOK OF EDDIE · AMAZON UK
            </span>
          </div>
          <span
            className={`text-[10px] font-mono uppercase tracking-wider ${
              isRealityRevealed ? 'text-amber-400/80' : 'text-amber-900/70'
            }`}
          >
            ADVERT · CLEARLY SEPARATE FROM NEWS SATIRE
          </span>
        </div>

        <div className="space-y-1 mb-5">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight leading-tight">
            Amazon Now Selling Two Volumes of Evidence
          </h2>
          <p
            className={`text-xs sm:text-sm max-w-3xl ${
              isRealityRevealed ? 'text-amber-300/85' : 'text-gray-700'
            }`}
          >
            Edinburgh Father Attempts Minor Television Repair. Start with{' '}
            <strong>Volume One</strong>, then continue straight into{' '}
            <strong>Volume Two</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${cardClass}`}>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-600">
                  Start Here · Volume One
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black leading-snug">
                The Book of Eddie — Volume One
              </h3>
              <p
                className={`text-xs sm:text-sm ${
                  isRealityRevealed ? 'text-amber-200/80' : 'text-gray-600'
                }`}
              >
                A Completely Unnecessary Biography of a Man Who Just Wanted to Fix His Son&apos;s Telly
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <a
                href={trackedUrl('book-of-eddie-vol1-kindle', editionId, `${slot}-vol1-kindle`)}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-black uppercase tracking-wide transition-transform hover:-translate-y-0.5 ${primaryBtnClass}`}
              >
                Kindle · £3.99
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href={trackedUrl('book-of-eddie-vol1-paperback', editionId, `${slot}-vol1-paperback`)}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-black uppercase tracking-wide transition-transform hover:-translate-y-0.5 ${secondaryBtnClass}`}
              >
                Paperback · £7.99
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>

          <div className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${cardClass}`}>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-600">
                  Next Read · Volume Two
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black leading-snug">
                The Book of Eddie — Volume Two
              </h3>
              <p
                className={`text-xs sm:text-sm ${
                  isRealityRevealed ? 'text-amber-200/80' : 'text-gray-600'
                }`}
              >
                Nobody Said I Couldn&apos;t — pick up where Volume One leaves off.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <a
                href={trackedUrl('book-of-eddie-vol2-kindle', editionId, `${slot}-vol2-kindle`)}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-black uppercase tracking-wide transition-transform hover:-translate-y-0.5 ${primaryBtnClass}`}
              >
                Kindle · £3.99
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href={trackedUrl('book-of-eddie-vol2-paperback', editionId, `${slot}-vol2-paperback`)}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-black uppercase tracking-wide transition-transform hover:-translate-y-0.5 ${secondaryBtnClass}`}
              >
                Paperback · £7.99
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
