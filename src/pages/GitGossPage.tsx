import { useState } from 'react';
import { GitBranch, ShieldCheck, AlertTriangle } from 'lucide-react';
import { GitGossDesk } from '@/components/GitGossDesk';
import { useNewsroom } from '@/context/NewsroomContext';

export default function GitGossPage() {
  const [filter, setFilter] = useState<'all' | 'eddie-repo' | 'trending-oss'>('all');
  const { edition } = useNewsroom();
  const count = Array.isArray(edition?.gitGoss) ? edition.gitGoss.length : 0;

  return (
    <div className="min-h-screen bg-gray-950 text-white py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Transparency Banner */}
        <div className="rounded-xl border border-emerald-800/70 bg-emerald-950/30 p-5 mb-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
                <GitBranch className="w-4 h-4" />
                GIT-GOSS™ Editorial Transparency Protocol
              </div>
              <h1 className="text-3xl font-black mb-2">
                Real Commits. Shameless Satirical Commentary.
              </h1>
              <p className="text-sm text-gray-300 leading-relaxed">
                Every dispatch is split into two distinct boxes: a{' '}
                <span className="text-emerald-300 font-semibold">Verified Git Receipt</span> pulled
                directly from GitHub&apos;s official REST API (never edited by AI), and a{' '}
                <span className="text-red-300 font-semibold">GIT-GOSS™ Satirical Roast</span>{' '}
                checked by our fail-closed safety gate. Raw commits are never advertised as shipped
                releases unless a real release tag exists.
              </p>
            </div>
            <div className="flex flex-col gap-2 text-xs font-mono shrink-0">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-900/50 text-emerald-300 border border-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5" /> {count} dispatches in latest edition
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/70 text-amber-300 border border-amber-700/60">
                <AlertTriangle className="w-3.5 h-3.5" /> Local PURPCLAW excluded by design
              </span>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-2">
          {[
            { id: 'all' as const, label: 'All Repos' },
            { id: 'eddie-repo' as const, label: "Eddie's Public Repos" },
            { id: 'trending-oss' as const, label: 'Trending Open Source' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-mono font-bold transition-colors border ${
                filter === tab.id
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-gray-900 text-gray-300 border-gray-800 hover:bg-gray-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <GitGossDesk compact={false} filterBucket={filter} />
    </div>
  );
}
