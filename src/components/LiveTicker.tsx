/**
 * Live Ticker Component
 * Auto-rotating headlines every 30 seconds
 * Makes the site feel like a 24/7 news channel
 */

import { useEffect, useState } from 'react';
import { Radio, Zap, AlertTriangle, Activity } from 'lucide-react';
import { globalTicker, type TickerItem } from '@/lib/ticker-engine';

const TYPE_COLORS: Record<string, string> = {
  '🔴 BREAKING': 'bg-red-500',
  '🟡 RUMOR': 'bg-yellow-500',
  '🟠 ALERT': 'bg-orange-500',
  '🔵 UPDATE': 'bg-blue-500',
  '🟣 INVESTIGATION': 'bg-purple-500',
};

export function LiveTicker() {
  const [isVisible, setIsVisible] = useState(true);
  const [glitchMode, setGlitchMode] = useState(false);
  const [currentItem, setCurrentItem] = useState<TickerItem | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  // Initialize and subscribe to ticker
  useEffect(() => {
    // Start the global ticker
    globalTicker.start(30000); // 30 second rotation
    
    // Subscribe to updates
    const unsubscribe = globalTicker.onTick((item) => {
      setCurrentItem(item);
      setCurrentIndex(globalTicker.getItems().indexOf(item));
      setTotalItems(globalTicker.getItems().length);
    });
    
    // Set initial
    setCurrentItem(globalTicker.getCurrent());
    setTotalItems(globalTicker.getItems().length);
    
    return () => {
      unsubscribe();
    };
  }, []);

  // Random glitch effects
  useEffect(() => {
    const glitchInterval = setInterval(() => {
      if (Math.random() > 0.9) {
        setGlitchMode(true);
        setTimeout(() => setGlitchMode(false), 200);
      }
    }, 5000);
    return () => clearInterval(glitchInterval);
  }, []);

  const typeColor = currentItem ? TYPE_COLORS[currentItem.prefix] || 'bg-blue-500' : 'bg-gray-500';

  return (
    <div 
      className={`hidden md:block fixed bottom-0 left-0 right-0 z-50 bg-black border-t-2 border-red-600 transition-all duration-300 ${
        isVisible ? 'translate-y-0' : 'translate-y-[calc(100%-40px)]'
      }`}
    >
      {/* Collapse handle */}
      <button
        onClick={() => setIsVisible(!isVisible)}
        className="absolute -top-6 right-4 bg-red-600 text-black px-3 py-1 text-xs font-bold rounded-t"
      >
        {isVisible ? '▼ HIDE' : '▲ SHOW'} LIVE FEED
      </button>

      <div className="max-w-7xl mx-auto">
        {/* Main ticker */}
        <div className={`flex items-center gap-4 px-4 py-2 ${glitchMode ? 'animate-pulse bg-red-900/20' : ''}`}>
          {/* Live indicator */}
          <div className="flex items-center gap-2 shrink-0">
            <Radio className="h-4 w-4 text-red-500 animate-pulse" />
            <span className="text-red-500 font-bold text-xs tracking-wider">LIVE</span>
          </div>

          {/* Rotating headline */}
          <div className="flex-1 overflow-hidden">
            {!currentItem ? (
              <span className="text-white/40 text-sm animate-pulse">Initializing chaos engine...</span>
            ) : (
              <div 
                key={currentItem.id}
                className="animate-in slide-in-from-right duration-500"
              >
                <span className={`${typeColor.replace('bg-', 'text-')} text-xs uppercase tracking-wider mr-2 font-bold`}>
                  {currentItem.prefix}
                </span>
                <span className={`text-white font-medium ${glitchMode ? 'text-red-400' : ''}`}>
                  {currentItem.headline}
                </span>
                <span className="text-white/40 text-xs ml-2">
                  — {currentItem.source}
                </span>
              </div>
            )}
          </div>

          {/* Type indicator */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <div className={`w-3 h-3 rounded-full ${typeColor} animate-pulse`} />
            <span className="text-xs text-white/60">{currentItem?.type.toUpperCase() || 'STANDBY'}</span>
          </div>
        </div>

        {/* Metrics bar */}
        {isVisible && (
          <div className="border-t border-white/10 px-4 py-2 flex flex-wrap items-center gap-6 text-xs">
            {/* Darren Status */}
            <div className="flex items-center gap-2">
              <span className="text-white/40">DARREN:</span>
              <span className="text-yellow-400 font-mono">MISSING (AGAIN)</span>
            </div>

            {/* Microwave Awareness */}
            <div className="flex items-center gap-2">
              <Zap className="h-3 w-3 text-purple-400" />
              <span className="text-white/40">MICROWAVE:</span>
              <span className="text-purple-400 font-mono">5% AWARE</span>
            </div>

            {/* Reality Stability */}
            <div className="flex items-center gap-2">
              <Activity className="h-3 w-3 text-blue-400" />
              <span className="text-white/40">REALITY:</span>
              <span className="text-blue-400 font-mono">40% STABLE</span>
            </div>

            {/* Lint Signal */}
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-3 w-3 text-orange-400" />
              <span className="text-white/40">LINT SIGNAL:</span>
              <span className="text-orange-400 font-mono">CRITICAL</span>
            </div>

            {/* Progress dots */}
            <div className="ml-auto flex gap-1">
              {Array.from({ length: Math.min(totalItems, 10) }).map((_, idx) => (
                <div
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full transition-colors ${
                    idx === currentIndex % 10 ? 'bg-red-500' : 'bg-white/20'
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default LiveTicker;
