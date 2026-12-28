import { LiveNewsBroadcast } from '@/components/LiveNewsBroadcast';
import { Radio, ShieldCheck, Video } from 'lucide-react';

export default function LiveTvPage() {
  return (
    <div className="min-h-screen bg-black text-white py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-2">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-800 pb-4">
          <div>
            <div className="inline-flex items-center gap-2 text-red-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              Broadcast Preview · 2 Rendered Masters + On-Demand Clips
            </div>
            <h1 className="text-3xl font-black">RFNN Broadcast Studio</h1>
            <p className="text-sm text-gray-400 mt-1">
              Watch our 2 rendered neural-voiced MP4 masters or roll through on-demand satirical news
              clips in HD canvas. Export `.webm` clips locally while we scale up our full channel buffer.
            </p>
          </div>
          <div className="flex flex-col gap-1.5 text-xs font-mono">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-950/70 text-green-300 border border-green-800">
              <ShieldCheck className="w-3.5 h-3.5" /> Every clip safety-checked fail-closed
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-950/70 text-purple-300 border border-purple-800">
              <Video className="w-3.5 h-3.5" /> Native WebM recorder (16:9 · 30fps)
            </span>
          </div>
        </div>
      </div>

      <LiveNewsBroadcast standalone />
    </div>
  );
}
