import { Link } from 'react-router-dom';
import { GitBranch, ExternalLink, Star, ShieldCheck, AlertTriangle, Code2, Scale, ArrowRight } from 'lucide-react';
import { useNewsroom } from '@/context/NewsroomContext';
import type { GitGossItem } from '@/types/newsroom';

interface GitGossDeskProps {
  compact?: boolean;
  filterBucket?: 'all' | 'eddie-repo' | 'trending-oss';
}

function GitGossCard({ item }: { item: GitGossItem }) {
  const { verifiedFact: fact, satire } = item;
  const pushedDate = fact.pushedAt ? fact.pushedAt.slice(0, 10) : 'recent';

  return (
    <article className="rounded-xl overflow-hidden border border-gray-800 bg-gray-950 text-white shadow-lg flex flex-col">
      {/* LAYER 1: VERIFIED GIT RECEIPT */}
      <div className="p-4 bg-emerald-950/40 border-b border-emerald-800/60">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-900/70 text-emerald-300 border border-emerald-600/50 text-[10px] font-mono font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3 h-3" />
              Verified Git Receipt
            </span>
            <span className="px-2 py-0.5 rounded bg-gray-900 text-gray-300 text-[10px] font-mono uppercase">
              {item.bucket === 'eddie-repo' ? "Eddie's Public Repo" : 'Trending OSS'}
            </span>
          </div>
          <a
            href={fact.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-mono text-emerald-300 hover:text-emerald-200 underline underline-offset-2"
          >
            {fact.repoFullName}
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <p className="text-xs text-gray-300 mb-3 line-clamp-2">{fact.description}</p>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono mb-2">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/50 text-amber-300 border border-amber-700/40">
            <Star className="w-3 h-3" /> {fact.stars.toLocaleString()}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/50 text-cyan-300 border border-cyan-700/40">
            <Code2 className="w-3 h-3" /> {fact.language}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/50 text-gray-300 border border-gray-700">
            <Scale className="w-3 h-3" /> {fact.license}
          </span>
          {fact.isVerifiedRelease ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-green-900/70 text-green-300 border border-green-600/60 font-bold">
              VERIFIED RELEASE {fact.latestReleaseTag}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-600/60 font-bold">
              <AlertTriangle className="w-3 h-3" /> UNRELEASED COMMIT
            </span>
          )}
        </div>

        <p className="text-[11px] font-mono text-emerald-200/90 bg-black/40 rounded px-2.5 py-1.5 border border-emerald-900/60">
          {fact.activitySummary} <span className="text-gray-500">({pushedDate})</span>
        </p>
      </div>

      {/* LAYER 2: GIT-GOSS™ SATIRICAL ROAST */}
      <div className="p-4 flex-1 flex flex-col justify-between bg-gradient-to-br from-purple-950/40 via-gray-950 to-red-950/30">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-950/80 text-red-300 border border-red-700/60 text-[10px] font-mono font-black uppercase tracking-wider">
              GIT-GOSS™ Satirical Roast
            </span>
            <span className="text-xs font-mono text-purple-300">
              {satire.anchorAvatar} {satire.anchor}
            </span>
          </div>

          <h3 className="text-lg font-black leading-snug text-white mb-2">{satire.headline}</h3>
          <p className="text-sm text-gray-300 leading-relaxed mb-3">{satire.roast}</p>

          {satire.castReactions.length > 0 && (
            <div className="space-y-1.5 mb-3">
              {satire.castReactions.map((r, i) => (
                <div
                  key={`${item.id}-rx-${i}`}
                  className="text-xs font-mono bg-white/5 border border-white/10 rounded px-2.5 py-1.5 text-gray-200"
                >
                  <span className="font-bold text-amber-300 mr-1.5">
                    {r.avatar} {r.character}:
                  </span>
                  “{r.line}”
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="text-[10px] font-mono text-gray-400 border-t border-white/10 pt-2">
          {satire.disclaimer}
        </p>
      </div>
    </article>
  );
}

export function GitGossDesk({ compact = true, filterBucket = 'all' }: GitGossDeskProps) {
  const { edition } = useNewsroom();
  const allItems = Array.isArray(edition?.gitGoss) ? edition.gitGoss : [];
  const filtered =
    filterBucket === 'all' ? allItems : allItems.filter((item) => item.bucket === filterBucket);
  const displayItems = compact ? filtered.slice(0, 4) : filtered;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="bg-gray-950 rounded-2xl border-2 border-emerald-700/60 overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-gray-900 via-emerald-950/60 to-purple-950/60 border-b border-gray-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <GitBranch className="w-5 h-5 text-emerald-400" />
              <span className="text-xs font-mono uppercase tracking-widest text-emerald-400 font-bold">
                GitHub Intelligence Desk
              </span>
              <span className="px-2 py-0.5 rounded bg-purple-900/70 text-purple-200 text-[10px] font-mono font-bold uppercase">
                REAL FACTS · FAKE BANTER
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              GIT-GOSS™
            </h2>
            <p className="text-sm text-gray-300 font-mono mt-0.5">
              “We pull your commits. Then we pull your reputation apart.”
            </p>
          </div>

          {compact && (
            <Link
              to="/git-goss"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold transition-colors"
            >
              Open Full Desk
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>

        {/* Cards */}
        <div className="p-6">
          {displayItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-700 bg-gray-900/60 p-8 text-center">
              <GitBranch className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-white font-bold mb-1">
                {allItems.length === 0
                  ? 'Next GIT-GOSS™ crawl runs with the next scheduled edition.'
                  : 'No repositories match this filter yet.'}
              </p>
              <p className="text-xs text-gray-400 font-mono max-w-xl mx-auto">
                Real GitHub API facts (releases, commits, licences, stars) stay strictly separated
                from satirical commentary. Local-only PURPCLAW is never confused with public GitHub repos.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {displayItems.map((item) => (
                <GitGossCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default GitGossDesk;
