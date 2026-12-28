import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';

// Konami code: ↑ ↑ ↓ ↓ ← → ← → B A
const KONAMI_CODE = [
  'ArrowUp', 'ArrowUp',
  'ArrowDown', 'ArrowDown',
  'ArrowLeft', 'ArrowRight',
  'ArrowLeft', 'ArrowRight',
  'b', 'a'
];

// Other secret codes
const SECRET_CODES: Record<string, string[]> = {
  'CHAOS': ['c', 'h', 'a', 'o', 's'],
  'RAGE': ['r', 'a', 'g', 'e'],
  'SPOOKY': ['s', 'p', 'o', 'o', 'k', 'y'],
  'HELP': ['h', 'e', 'l', 'p'],
  'MONEY': ['m', 'o', 'n', 'e', 'y'],
  'GOOP': ['g', 'o', 'o', 'p'],
  'DARREN': ['d', 'a', 'r', 'r', 'e', 'n'],
};

interface ChaosState {
  konami: boolean;
  chaos: boolean;
  rage: boolean;
  spooky: boolean;
  help: boolean;
  money: boolean;
  goop: boolean;
  darren: boolean;
}

export const useSecretChaos = () => {
  const [, setKeyBuffer] = useState<string[]>([]);
  const [chaosState, setChaosState] = useState<ChaosState>({
    konami: false,
    chaos: false,
    rage: false,
    spooky: false,
    help: false,
    money: false,
    goop: false,
    darren: false,
  });

  const activateChaos = useCallback((type: keyof ChaosState) => {
    setChaosState(prev => ({ ...prev, [type]: true }));
    
    const messages: Record<string, { title: string; desc: string }> = {
      konami: { 
        title: '🎮 KONAMI CODE ACTIVATED', 
        desc: '30 lives? No. Just chaos. You get chaos.' 
      },
      chaos: { 
        title: '🔥 CHAOS MODE ENGAGED', 
        desc: 'Reality is now optional. Good luck.' 
      },
      rage: { 
        title: '😤 RAGE MODE ACTIVATED', 
        desc: 'Everything is angry now. Including the text.' 
      },
      spooky: { 
        title: '👻 SPOOKY MODE ENGAGED', 
        desc: 'The website is haunted. By your poor life choices.' 
      },
      help: { 
        title: '🆘 HELP MODE ACTIVATED', 
        desc: 'You typed help. That\'s concerning. You okay?' 
      },
      money: { 
        title: '💰 MONEY MODE ENGAGED', 
        desc: 'If only typing MONEY made you rich. It doesn\'t. Sorry.' 
      },
      goop: {
        title: '🌀 GOOP MODE ACTIVATED',
        desc: 'The pile grows. Reality thins. GOOP GOOP GOOP.'
      },
      darren: {
        title: '👁️ DARREN MODE ACTIVATED',
        desc: 'He sees you. He sees everything. Welcome to the surveillance.'
      },
    };

    const msg = messages[type];
    toast.success(msg.title, { description: msg.desc });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      
      setKeyBuffer(prev => {
        const newBuffer = [...prev, key].slice(-15);
        
        // Check Konami code
        if (newBuffer.slice(-10).join(',') === KONAMI_CODE.join(',').toLowerCase()) {
          if (!chaosState.konami) {
            activateChaos('konami');
          }
        }
        
        // Check other codes
        Object.entries(SECRET_CODES).forEach(([code, sequence]) => {
          if (newBuffer.slice(-sequence.length).join('') === sequence.join('')) {
            if (!chaosState[code as keyof ChaosState]) {
              activateChaos(code as keyof ChaosState);
            }
          }
        });
        
        return newBuffer;
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [chaosState, activateChaos]);

  const resetChaos = () => {
    setChaosState({
      konami: false,
      chaos: false,
      rage: false,
      spooky: false,
      help: false,
      money: false,
      goop: false,
      darren: false,
    });
    setKeyBuffer([]);
    toast.info('Chaos reset. Reality restored. For now.');
  };

  return { chaosState, resetChaos };
};

// Visual chaos effects component
export const ChaosEffects = ({ chaosState }: { chaosState: ChaosState }) => {
  if (!Object.values(chaosState).some(Boolean)) return null;

  return (
    <>
      {/* Konami Effect - Rainbow everything */}
      {chaosState.konami && (
        <style>{`
          * {
            animation: konami-rainbow 2s infinite !important;
          }
          @keyframes konami-rainbow {
            0% { filter: hue-rotate(0deg); }
            100% { filter: hue-rotate(360deg); }
          }
        `}</style>
      )}

      {/* Chaos Effect - Everything shakes */}
      {chaosState.chaos && (
        <style>{`
          body {
            animation: chaos-shake 0.1s infinite !important;
          }
          @keyframes chaos-shake {
            0%, 100% { transform: translate(0, 0); }
            25% { transform: translate(-2px, 2px); }
            50% { transform: translate(2px, -2px); }
            75% { transform: translate(-2px, -2px); }
          }
        `}</style>
      )}

      {/* Rage Effect - Red tint and angry */}
      {chaosState.rage && (
        <style>{`
          * {
            color: #ff0000 !important;
            text-transform: uppercase !important;
            font-weight: bold !important;
          }
          body {
            background: #330000 !important;
          }
        `}</style>
      )}

      {/* Spooky Effect - Dark and ghostly */}
      {chaosState.spooky && (
        <>
          <div className="fixed inset-0 pointer-events-none z-50">
            {[...Array(10)].map((_, i) => (
              <div
                key={i}
                className="absolute text-4xl opacity-20 animate-float"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 5}s`,
                }}
              >
                👻
              </div>
            ))}
          </div>
          <style>{`
            @keyframes float {
              0%, 100% { transform: translateY(0); }
              50% { transform: translateY(-20px); }
            }
            .animate-float {
              animation: float 3s ease-in-out infinite;
            }
            body {
              filter: grayscale(0.5) brightness(0.7) !important;
            }
          `}</style>
        </>
      )}

      {/* Help Effect - Everything looks concerned */}
      {chaosState.help && (
        <div className="hidden md:block fixed bottom-4 left-4 z-50 bg-blue-600 text-white p-4 rounded-xl animate-bounce">
          <p className="font-bold">You typed HELP. We're concerned.</p>
          <p className="text-sm">National Suicide Prevention: 988</p>
        </div>
      )}

      {/* Money Effect - Dollar signs everywhere */}
      {chaosState.money && (
        <>
          <div className="fixed inset-0 pointer-events-none z-40 overflow-hidden">
            {[...Array(20)].map((_, i) => (
              <div
                key={i}
                className="absolute text-2xl text-green-500 animate-fall"
                style={{
                  left: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 3}s`,
                  animationDuration: `${2 + Math.random() * 2}s`,
                }}
              >
                💸
              </div>
            ))}
          </div>
          <style>{`
            @keyframes fall {
              0% { transform: translateY(-100px); opacity: 1; }
              100% { transform: translateY(100vh); opacity: 0; }
            }
            .animate-fall {
              animation: fall linear infinite;
            }
          `}</style>
        </>
      )}

      {/* Goop Effect */}
      {chaosState.goop && (
        <style>{`
          body {
            background: linear-gradient(45deg, #1a0a2e, #16213e, #0f3460) !important;
            animation: goop-pulse 4s infinite !important;
          }
          @keyframes goop-pulse {
            0%, 100% { filter: hue-rotate(0deg) saturate(1); }
            50% { filter: hue-rotate(30deg) saturate(1.5); }
          }
        `}</style>
      )}

      {/* Darren Effect - Surveillance mode */}
      {chaosState.darren && (
        <>
          <div className="fixed inset-0 pointer-events-none z-50 opacity-10">
            <div className="absolute inset-0" style={{
              background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,255,0,0.1) 2px, rgba(0,255,0,0.1) 4px)'
            }} />
          </div>
          <style>{`
            body {
              cursor: crosshair !important;
            }
            *:hover {
              outline: 1px solid rgba(0,255,0,0.3) !important;
            }
          `}</style>
        </>
      )}
    </>
  );
};

// Secret chaos control panel
export const ChaosControlPanel = ({ 
  chaosState, 
  resetChaos 
}: { 
  chaosState: ChaosState; 
  resetChaos: () => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!Object.values(chaosState).some(Boolean)) return null;

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="hidden md:block fixed top-20 right-4 z-50 bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-full shadow-lg transition-all"
      >
        🔮
      </button>

      {/* Control panel */}
      {isOpen && (
        <div className="hidden md:block fixed top-32 right-4 z-50 bg-black/90 border border-purple-500 rounded-xl p-4 w-64">
          <h3 className="text-purple-400 font-bold mb-3">Chaos Control</h3>
          
          <div className="space-y-2 mb-4">
            {Object.entries(chaosState).map(([key, active]) => (
              active && (
                <div key={key} className="flex items-center gap-2 text-sm">
                  <span className="text-green-400">✓</span>
                  <span className="text-white capitalize">{key} Mode</span>
                </div>
              )
            ))}
          </div>

          <button
            onClick={resetChaos}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-lg transition-colors"
          >
            Reset All Chaos
          </button>

          <p className="text-xs text-gray-500 mt-3">
            Secret codes: KONAMI, CHAOS, RAGE, SPOOKY, HELP, MONEY, GOOP, DARREN
          </p>
        </div>
      )}
    </>
  );
};

export default { useSecretChaos, ChaosEffects, ChaosControlPanel };
