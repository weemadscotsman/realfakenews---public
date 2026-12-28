import { useState, useEffect } from 'react';
import { 
  getRealityStability, 
  setRealityStability, 
  getDriftLevel
} from '@/lib/reality-drift';
import { Activity, Minus, Plus } from 'lucide-react';

export function RealityStabilityControl() {
  const [stability, setStability] = useState(getRealityStability());
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setStability(getRealityStability());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const adjustStability = (delta: number) => {
    const newValue = Math.max(0, Math.min(100, stability + delta));
    setRealityStability(newValue);
    setStability(newValue);
  };

  const driftLevel = getDriftLevel();

  const getLevelColor = () => {
    switch (driftLevel.level) {
      case 'normal': return 'bg-green-500';
      case 'mild': return 'bg-yellow-400';
      case 'moderate': return 'bg-orange-400';
      case 'severe': return 'bg-red-500';
      case 'critical': return 'bg-red-600 animate-pulse';
    }
  };

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={() => setIsVisible(!isVisible)}
        className="hidden md:flex items-center fixed bottom-24 right-4 z-50 bg-black/80 border border-red-600 text-red-400 p-2 rounded-lg hover:bg-red-900/50 transition-colors"
        title="Reality Stability Control"
      >
        <Activity className="w-5 h-5" />
        <span className="text-xs font-mono ml-1">{stability}%</span>
      </button>

      {/* Control Panel */}
      {isVisible && (
        <div className="hidden md:block fixed bottom-36 right-4 z-50 bg-black/95 border-2 border-red-600 rounded-lg p-4 w-64">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-red-400 font-mono">REALITY CONTROL</h3>
            <button 
              onClick={() => setIsVisible(false)}
              className="text-gray-500 hover:text-white"
            >
              ×
            </button>
          </div>

          {/* Stability Bar */}
          <div className="mb-4">
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>STABILITY</span>
              <span className={`font-bold ${
                stability > 70 ? 'text-green-400' :
                stability > 40 ? 'text-yellow-400' :
                stability > 20 ? 'text-orange-400' : 'text-red-500'
              }`}>
                {stability}%
              </span>
            </div>
            <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-300 ${getLevelColor()}`}
                style={{ width: `${stability}%` }}
              />
            </div>
          </div>

          {/* Adjust Buttons */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => adjustStability(-10)}
              className="flex-1 bg-red-900/50 hover:bg-red-800 border border-red-600 text-red-400 py-2 rounded flex items-center justify-center transition-colors"
            >
              <Minus className="w-4 h-4" />
              <span className="ml-1 text-xs">10%</span>
            </button>
            <button
              onClick={() => adjustStability(10)}
              className="flex-1 bg-green-900/50 hover:bg-green-800 border border-green-600 text-green-400 py-2 rounded flex items-center justify-center transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span className="ml-1 text-xs">10%</span>
            </button>
          </div>

          {/* Preset Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => { setRealityStability(100); setStability(100); }}
              className="text-xs bg-green-900/30 border border-green-600/50 text-green-400 py-1 rounded hover:bg-green-900/50"
            >
              NORMAL (100%)
            </button>
            <button
              onClick={() => { setRealityStability(50); setStability(50); }}
              className="text-xs bg-yellow-900/30 border border-yellow-600/50 text-yellow-400 py-1 rounded hover:bg-yellow-900/50"
            >
              MILD (50%)
            </button>
            <button
              onClick={() => { setRealityStability(30); setStability(30); }}
              className="text-xs bg-orange-900/30 border border-orange-600/50 text-orange-400 py-1 rounded hover:bg-orange-900/50"
            >
              MODERATE (30%)
            </button>
            <button
              onClick={() => { setRealityStability(10); setStability(10); }}
              className="text-xs bg-red-900/30 border border-red-600/50 text-red-400 py-1 rounded hover:bg-red-900/50"
            >
              SEVERE (10%)
            </button>
            <button
              onClick={() => { setRealityStability(0); setStability(0); }}
              className="col-span-2 text-xs bg-red-950 border border-red-600 text-red-500 py-1 rounded hover:bg-red-900 animate-pulse"
            >
              CRITICAL (0%) - APPLIANCE UPRISING
            </button>
          </div>

          {/* Active Effects */}
          <div className="mt-4 pt-4 border-t border-gray-800">
            <h4 className="text-xs text-gray-500 mb-2">ACTIVE EFFECTS:</h4>
            <ul className="text-xs space-y-1">
              {driftLevel.effects.textCorruption && (
                <li className="text-orange-400">• Text corruption enabled</li>
              )}
              {driftLevel.effects.sectionSwap && (
                <li className="text-orange-400">• Section redirections</li>
              )}
              {driftLevel.effects.applianceAuthors && (
                <li className="text-purple-400 font-bold">• APPLIANCE UPRISING</li>
              )}
              {driftLevel.effects.microwaveWarnings && (
                <li className="text-red-400 animate-pulse">• MICROWAVE IS AWARE</li>
              )}
              {driftLevel.level === 'normal' && (
                <li className="text-green-400">• Reality operating normally</li>
              )}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
