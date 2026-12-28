import { useEffect, useState } from 'react';
import { 
  getRealityStability, 
  getDriftLevel, 
  shouldShowMicrowaveWarning,
  getMicrowaveWarning,
  type DriftEffect 
} from '@/lib/reality-drift';
import { Activity, AlertTriangle, Zap } from 'lucide-react';

export function RealityDriftOverlay() {
  const [stability, setStability] = useState(getRealityStability());
  const [driftLevel, setDriftLevel] = useState<DriftEffect>(getDriftLevel());
  const [showWarning, setShowWarning] = useState(false);
  const [warningText, setWarningText] = useState('');
  const [glitchActive, setGlitchActive] = useState(false);

  useEffect(() => {
    // Update stability periodically
    const interval = setInterval(() => {
      const current = getRealityStability();
      setStability(current);
      setDriftLevel(getDriftLevel());

      // Check for microwave warnings at low stability
      if (shouldShowMicrowaveWarning()) {
        setWarningText(getMicrowaveWarning());
        setShowWarning(true);
        setTimeout(() => setShowWarning(false), 3000);
      }

      // Random glitch effect
      if (Math.random() < 0.05) {
        setGlitchActive(true);
        setTimeout(() => setGlitchActive(false), 200);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // Don't show anything at normal stability
  if (driftLevel.level === 'normal') return null;

  const getLevelColor = () => {
    switch (driftLevel.level) {
      case 'mild': return 'text-yellow-400';
      case 'moderate': return 'text-orange-400';
      case 'severe': return 'text-red-500';
      case 'critical': return 'text-red-600 animate-pulse';
      default: return 'text-gray-400';
    }
  };

  return (
    <>
      {/* Reality Drift Status */}
      <div 
        className={`hidden md:block fixed top-20 right-4 z-50 pointer-events-none transition-all duration-200 ${
          glitchActive ? 'translate-x-1' : ''
        }`}
      >
        <div className={`bg-black/90 border-2 border-red-600 rounded-lg p-3 ${glitchActive ? 'opacity-80' : 'opacity-95'}`}>
          <div className="flex items-center gap-2 mb-2">
            <Activity className={`w-4 h-4 ${getLevelColor()}`} />
            <span className="text-xs font-mono text-gray-400 uppercase">Reality Drift</span>
          </div>
          
          <div className="flex items-center gap-2">
            <span className={`text-2xl font-bold font-mono ${getLevelColor()}`}>
              {stability}%
            </span>
            <span className={`text-xs uppercase ${getLevelColor()}`}>
              {driftLevel.level}
            </span>
          </div>

          {/* Active effects */}
          <div className="mt-2 space-y-1">
            {driftLevel.effects.textCorruption && (
              <div className="flex items-center gap-1 text-xs text-orange-400">
                <AlertTriangle className="w-3 h-3" />
                <span>Text corruption active</span>
              </div>
            )}
            {driftLevel.effects.applianceAuthors && (
              <div className="flex items-center gap-1 text-xs text-purple-400">
                <Zap className="w-3 h-3" />
                <span>Appliance uprising</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Microwave Warning Overlay */}
      {showWarning && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none">
          <div className="bg-red-600/90 text-white px-8 py-6 rounded-lg animate-pulse border-4 border-yellow-400">
            <div className="text-center">
              <div className="text-4xl mb-2">〰️</div>
              <div className="text-xl font-bold font-mono">{warningText}</div>
            </div>
          </div>
        </div>
      )}

      {/* Glitch overlay effect for severe/critical */}
      {(driftLevel.level === 'severe' || driftLevel.level === 'critical') && (
        <div 
          className="fixed inset-0 pointer-events-none z-40"
          style={{
            background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,0,0,0.03) 2px, rgba(255,0,0,0.03) 4px)',
          }}
        />
      )}
    </>
  );
}
