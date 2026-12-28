import { MessageCircle, Flame, Sparkles } from 'lucide-react';
import { useNewsroom } from '@/context/NewsroomContext';
import { useRealityLayer } from '@/hooks/useRealityLayer';

/**
 * Newsroom Tea Circle & Persistent Canon Threads
 *
 * Shows the fictional cast arguing over the current edition and highlights
 * ongoing storylines that escalate from Morning to Evening editions.
 */
export function NewsroomTeaCircle() {
  const { castDebates, canonMemory, edition } = useNewsroom();
  const isRealityRevealed = useRealityLayer();

  const threads = canonMemory?.activeThreads || edition?.canonSnapshot || [];
  if (castDebates.length === 0 && threads.length === 0) return null;

  return (
    <section
      className={`py-10 border-y-2 ${
        isRealityRevealed
          ? 'bg-zinc-950 border-green-900'
          : 'bg-gradient-to-b from-slate-900 to-slate-950 border-red-600 text-white'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-amber-400 mb-1">
              <MessageCircle className="w-4 h-4" />
              Newsroom Tea Circle &amp; Continuity Desk
            </div>
            <h2
              className={`text-2xl sm:text-3xl font-black ${
                isRealityRevealed ? 'text-green-400 font-mono uppercase' : 'text-white'
              }`}
            >
              {isRealityRevealed
                ? '> INTERNAL_GOSSIP_STREAM'
                : 'What the Cast Is Arguing About Right Now'}
            </h2>
          </div>
          {edition && (
            <span className="text-xs font-mono text-gray-400">
              Edition: {edition.headlineTheme}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Cast Sitcom Debates */}
          <div className="lg:col-span-7 space-y-4">
            {castDebates.slice(0, 3).map((debate) => (
              <div
                key={debate.id}
                className={`rounded-xl border p-5 ${
                  isRealityRevealed
                    ? 'bg-black border-green-800'
                    : 'bg-white/5 border-white/10 backdrop-blur'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-400 mb-3">
                  <Sparkles className="w-3.5 h-3.5" />
                  Hot Desk Debate
                </div>
                <h3 className="text-lg font-bold text-white mb-4">{debate.topic}</h3>

                <div className="space-y-3">
                  {debate.participants.map((p, idx) => (
                    <div
                      key={`${debate.id}-${idx}`}
                      className="flex items-start gap-3 text-sm"
                    >
                      <span className="text-xl leading-none mt-0.5 shrink-0" aria-hidden="true">
                        {p.avatar}
                      </span>
                      <div className="bg-black/30 rounded-lg px-3 py-2 flex-1 border border-white/5">
                        <span className="font-bold text-amber-300 mr-2">{p.character}:</span>
                        <span className="text-gray-200">{p.line}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 text-xs font-mono text-gray-300">
                  <span className="text-amber-400 font-bold uppercase mr-1">Verdict:</span>
                  {debate.verdict}
                </div>
              </div>
            ))}
          </div>

          {/* Right: Ongoing Canon Memory Threads */}
          <div className="lg:col-span-5">
            <div
              className={`rounded-xl border p-5 h-full ${
                isRealityRevealed
                  ? 'bg-black border-green-800'
                  : 'bg-white/5 border-amber-500/30'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-amber-400 mb-4">
                <Flame className="w-4 h-4" />
                Ongoing Canon Threads
              </div>
              <div className="space-y-3">
                {threads.slice(0, 5).map((thread) => (
                  <div
                    key={thread.id}
                    className="rounded-lg bg-black/35 border border-white/10 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className="font-bold text-sm text-white">{thread.title}</h4>
                      <span className="shrink-0 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-red-600/80 text-white">
                        Escalation #{thread.escalationCount}
                      </span>
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed mb-2">
                      {thread.summary}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {thread.characters.slice(0, 4).map((c) => (
                        <span
                          key={c}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-gray-200"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
