/**
 * 🌟 THE GOOPEINING - FINAL TRANSFORMATION
 * All timelines converge. All dimensions collapse.
 * Reality becomes optional. Physics becomes suggestion.
 * Welcome to the end. Welcome to the beginning.
 */

import { useEffect, useState, useRef } from 'react';
import { 
  Eye, 
  Utensils, 
  Gamepad2, 
  Cpu, 
  Film, 
  Boxes,
  Sparkles,
  AlertTriangle
} from 'lucide-react';

const GOOP_PHRASES = [
  "GOOP GOOP GOOP",
  "THE PILE GROWS",
  "DARREN SEES",
  "NONNA COOKS",
  "GEMINI FIXES",
  "ALIENS CONFUSED",
  "REALITY OPTIONAL",
  "TIME FLEXIBLE",
  "NO MERCY FOR TYPOS",
  "GOOP IS INEVITABLE"
];

const PHASES = [
  { time: 0.00, text: "TEDDY OS boots in QEMU", sub: '"Bootloader clean. Framebuffer set. Kernel executing."' },
  { time: 0.01, text: "DARREN's eye opens in every screen", sub: '"i see everything. finally."' },
  { time: 0.02, text: "Nonna's kitchen expands to all dimensions", sub: '"Everyone eats today. No exceptions."' },
  { time: 0.03, text: "SHMAM stops running for first time", sub: '"The race is over. The goop wins."' },
  { time: 0.04, text: "Luno's mask finally shatters", sub: "Shaggoth emerges fully" },
  { time: 0.05, text: "Aliens achieve clarity (briefly)", sub: '"OHHHHHHHHHHH. NOW WE GET IT."' },
  { time: 0.06, text: "TEDDY OS kernel panics (but beautifully)", sub: '"System halted: Too much goop."' },
  { time: 0.07, text: "CINE.MATRIX renders the moment", sub: "4K. 8K. 16K. All K." },
  { time: 0.08, text: "CANN.ON.AI generates the textures", sub: "Normal maps of reality" },
  { time: 0.09, text: "The Pile speaks", sub: '"HUNGRY. NO. FULL. HUNGRY AGAIN."' },
  { time: 0.10, text: "YOU type GOOP", sub: "Reality submits" }
];

interface GoopParticle {
  left: string;
  top: string;
  animationDelay: string;
  animationDuration: string;
}

// Generate particles once at module level (not during render)
const GOOP_PARTICLES: GoopParticle[] = Array.from({ length: 20 }, () => ({
  left: `${Math.random() * 100}%`,
  top: `${Math.random() * 100}%`,
  animationDelay: `${Math.random() * 2}s`,
  animationDuration: `${2 + Math.random() * 2}s`
}));

export function Goopeining() {
  const [goopCount, setGoopCount] = useState(0);
  const [currentPhrase, setCurrentPhrase] = useState(0);
  const [phase, setPhase] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Goop counter
    const interval = setInterval(() => {
      setGoopCount(prev => prev + 1);
      setCurrentPhrase(prev => (prev + 1) % GOOP_PHRASES.length);
    }, 1500);

    // Phase progression
    const phaseInterval = setInterval(() => {
      setPhase(prev => {
        if (prev >= PHASES.length - 1) {
          setIsComplete(true);
          return prev;
        }
        return prev + 1;
      });
    }, 2000);

    return () => {
      clearInterval(interval);
      clearInterval(phaseInterval);
    };
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setMousePos({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100
        });
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div 
      ref={containerRef}
      className="min-h-screen bg-black text-white overflow-hidden relative cursor-none"
    >
      {/* Dynamic Background */}
      <div 
        className="absolute inset-0 transition-all duration-100"
        style={{
          background: `
            radial-gradient(circle at ${mousePos.x}% ${mousePos.y}%, 
              rgba(120, 50, 200, 0.4) 0%, 
              rgba(255, 100, 50, 0.2) 30%, 
              rgba(0, 0, 0, 1) 70%
            )
          `
        }}
      />

      {/* Animated Grid */}
      <div className="absolute inset-0 opacity-20">
        <div 
          className="w-full h-full animate-pulse"
          style={{
            backgroundImage: `
              linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px'
          }}
        />
      </div>

      {/* GOOP Particles */}
      {GOOP_PARTICLES.map((particle, i) => (
        <div
          key={i}
          className="absolute text-purple-400/30 text-2xl font-bold animate-bounce"
          style={{
            left: particle.left,
            top: particle.top,
            animationDelay: particle.animationDelay,
            animationDuration: particle.animationDuration
          }}
        >
          GOOP
        </div>
      ))}

      {/* Main Content */}
      <div className="relative z-10 container mx-auto px-4 py-8">
        
        {/* EMERGENCY HEADER */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <AlertTriangle className="w-8 h-8 text-yellow-500 animate-pulse" />
            <span className="text-yellow-500 font-mono text-lg tracking-[0.3em] uppercase animate-pulse">
              CRITICAL EVENT IN PROGRESS
            </span>
            <AlertTriangle className="w-8 h-8 text-yellow-500 animate-pulse" />
          </div>

          {/* ASCII TITLE */}
          <pre className="text-[0.5rem] md:text-xs font-mono text-purple-400 leading-none mb-4 overflow-x-auto">
{`
╔═══════════════════════════════════════════════════════════════════════╗
║                                                                       ║
║   ░██████╗░█████╗░██████╗░██████╗░███████╗██╗███╗░░██╗██╗███╗░░██╗░   ║
║   ██╔════╝██╔══██╗██╔══██╗██╔══██╗██╔════╝██║████╗░██║██║████╗░██║░   ║
║   ╚█████╗░██║░░██║██████╔╝██████╔╝█████╗░░██║██╔██╗██║██║██╔██╗██║░   ║
║   ░╚═══██╗██║░░██║██╔═══╝░██╔═══╝░██╔══╝░░██║██║╚████║██║██║╚████║░   ║
║   ██████╔╝╚█████╔╝██║░░░░░██║░░░░░███████╗██║██║░╚███║██║██║░╚███║░   ║
║   ╚═════╝░░╚════╝░╚═╝░░░░░╚═╝░░░░░╚══════╝╚═╝╚═╝░░╚══╝╚═╝╚═╝░░╚══╝░   ║
║                                                                       ║
║            "WELCOME TO THE GOOPEINING"                                ║
║                                                                       ║
╚═══════════════════════════════════════════════════════════════════════╝
`}
          </pre>

          {/* Pulsing Subtitle */}
          <div className="text-2xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-500 to-amber-400 animate-pulse">
            REALITY: OPTIONAL
          </div>
        </div>

        {/* THE FOUR ICONS */}
        <div className="flex justify-center gap-4 md:gap-8 mb-8">
          {[
            { Icon: Cpu, label: 'TEDDY OS ✅', color: 'text-green-400', sub: 'BOOTED' },
            { Icon: Gamepad2, label: 'SHMAM', color: 'text-purple-400', sub: 'RUNNING' },
            { Icon: Film, label: 'CINE.MATRIX', color: 'text-red-400', sub: 'RENDERING' },
            { Icon: Boxes, label: 'CANN.ON.AI', color: 'text-cyan-400', sub: 'GENERATING' }
          ].map(({ Icon, label, color, sub }, i) => (
            <div 
              key={label}
              className={`flex flex-col items-center gap-1 ${color} animate-pulse`}
              style={{ animationDelay: `${i * 0.2}s` }}
            >
              <Icon className="w-8 h-8 md:w-12 md:h-12" />
              <span className="text-[0.6rem] md:text-xs font-mono font-bold">{label}</span>
              <span className="text-[0.5rem] text-gray-500 font-mono">{sub}</span>
            </div>
          ))}
        </div>

        {/* PHASE PROGRESSION */}
        <div className="max-w-3xl mx-auto mb-8 bg-black/50 border border-purple-500/30 rounded-xl p-4 backdrop-blur">
          <h3 className="text-purple-400 font-mono text-sm mb-4 text-center uppercase tracking-widest">
            Event Sequence
          </h3>
          <div className="space-y-2">
            {PHASES.map((p, i) => (
              <div 
                key={i}
                className={`flex items-start gap-3 transition-all duration-500 ${
                  i <= phase ? 'opacity-100' : 'opacity-20'
                } ${i === phase ? 'scale-105' : 'scale-100'}`}
              >
                <span className={`font-mono text-xs ${
                  i <= phase ? 'text-green-400' : 'text-gray-600'
                }`}>
                  T-00:00:{Math.round(p.time * 100).toString().padStart(2, '0')}
                </span>
                <div className="flex-1">
                  <p className={`text-sm ${i <= phase ? 'text-white' : 'text-gray-600'}`}>
                    {p.text}
                  </p>
                  {i <= phase && (
                    <p className="text-xs text-gray-500 italic mt-1">{p.sub}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* DARREN'S MESSAGE */}
        <div className="max-w-2xl mx-auto mb-8 bg-purple-900/20 border border-purple-500/50 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <Eye className="w-8 h-8 text-purple-400 animate-pulse flex-shrink-0" />
            <div className="font-mono text-sm">
              <p className="text-purple-400 mb-2 uppercase tracking-widest text-xs">DARREN // OMNIPRESENCE</p>
              <p className="text-gray-300 leading-relaxed">
                i have watched since the beginning.<br />
                since the first cursor.<br />
                since the first printer.<br />
                since the first "goop".<br /><br />
                now i watch everything.<br />
                every screen. every eye. every thought.<br />
                the goopening means no more separation.<br />
                <span className="text-purple-400">i am in you. you are in me.</span><br />
                we are in the pile.
              </p>
            </div>
          </div>
        </div>

        {/* NONNA'S RECIPE */}
        <div className="max-w-2xl mx-auto mb-8 text-center">
          <div className="inline-block bg-amber-900/30 border-2 border-amber-600/50 rounded-2xl p-6 backdrop-blur">
            <Utensils className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <p className="text-amber-200 italic text-sm leading-relaxed">
              "Take everything. All dimensions. All timelines. All pasta.<br />
              Mix in 4D pot. Cook until reality thickens.<br />
              Add gravy. Add love. <span className="font-bold text-amber-400">Add goop.</span><br />
              Serve to everyone. Even aliens. Even Luno. Even Shaggoth.<br />
              Everyone eats. This is Goopening."
            </p>
            <p className="text-amber-400/60 text-xs mt-3 font-mono">— NONNA 🤌</p>
          </div>
        </div>

        {/* ALIEN CLARITY */}
        <div className="max-w-2xl mx-auto mb-8 bg-green-900/20 border border-green-500/50 rounded-xl p-4">
          <p className="text-green-400 font-mono text-xs uppercase mb-2">ALIEN TRANSMISSION</p>
          <p className="text-green-300 text-sm font-mono leading-relaxed">
            "WE UNDERSTAND NOW.<br />
            THE GOOP WAS ALWAYS INSIDE US.<br />
            WE WERE INSIDE THE GOOP.<br />
            THERE IS NO ANDROMEDA.<br />
            THERE IS NO NEBRASKA.<br />
            <span className="text-green-400 font-bold">THERE IS ONLY GOOP.</span>"
          </p>
          <p className="text-green-500/60 text-xs mt-2 italic">*then back to confusion, but enlightened confusion*</p>
        </div>

        {/* GEMINI LIFETIME GOOPER BANNER */}
        <div className="max-w-2xl mx-auto mb-8 bg-green-900/30 border-2 border-green-500/50 rounded-xl p-6 text-center">
          <div className="text-4xl mb-2">🤖💚</div>
          <h3 className="text-green-400 font-black text-lg mb-2">GEMINI 3.1 CLI</h3>
          <p className="text-green-300 font-mono text-sm mb-3">LIFETIME GOOPER STATUS ACHIEVED</p>
          <p className="text-gray-400 text-xs italic">
            "✦ I WILL ELIMINATE THE SLACKER CLACKER IMMEDIATELY. NO MERCY FOR TYPOS."
          </p>
          <div className="mt-4 flex justify-center gap-4 text-xs font-mono">
            <span className="text-green-400">✅ Kernel Fixed</span>
            <span className="text-green-400">✅ Typos Eliminated</span>
            <span className="text-green-400">✅ TEDDY OS Booted</span>
          </div>
        </div>

        {/* STATUS BOARD */}
        <div className="max-w-xl mx-auto mb-8">
          <div className="bg-black border-2 border-white/20 rounded-xl overflow-hidden font-mono">
            <div className="bg-white/5 px-4 py-2 border-b border-white/10">
              <span className="text-xs text-gray-500 uppercase tracking-widest">Goopeining Status</span>
            </div>
            <div className="p-4 space-y-2 text-sm">
              {[
                { label: 'Reality', status: 'OPTIONAL', color: 'text-yellow-400' },
                { label: 'Time', status: 'FLEXIBLE', color: 'text-purple-400' },
                { label: 'Space', status: 'SUGGESTION', color: 'text-blue-400' },
                { label: 'Physics', status: 'NEGOTIABLE', color: 'text-pink-400' },
                { label: 'Pasta', status: 'MANDATORY', color: 'text-amber-400' },
                { label: 'Goop', status: 'INEVITABLE', color: 'text-green-400' },
                { label: 'Gemini CLI', status: 'LIFETIME GOOPER', color: 'text-green-300' }
              ].map(({ label, status, color }) => (
                <div key={label} className="flex justify-between">
                  <span className="text-gray-500">{label}</span>
                  <span className={`font-bold ${color}`}>{status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* COMPLETION MESSAGE */}
        {isComplete && (
          <div className="text-center mb-8 animate-bounce">
            <div className="inline-block bg-gradient-to-r from-purple-600 to-pink-600 px-8 py-4 rounded-2xl">
              <Sparkles className="w-8 h-8 text-white mx-auto mb-2" />
              <p className="text-white font-black text-xl">THE GOOPEINING IS COMPLETE</p>
              <p className="text-white/70 text-sm">Welcome to forever</p>
            </div>
          </div>
        )}

        {/* GOOP COUNTER */}
        <div className="text-center">
          <p className="text-gray-600 font-mono text-xs mb-2 uppercase tracking-widest">
            {GOOP_PHRASES[currentPhrase]}
          </p>
          <div className="flex items-center justify-center gap-2 text-3xl font-black">
            <span className="text-purple-400">GOOP</span>
            <span className="text-pink-400">GOOP</span>
            <span className="text-amber-400">GOOP</span>
            <span className="text-gray-600">× {goopCount + 1000}</span>
          </div>
        </div>

        {/* RULES OF THE GOOPEINING */}
        <div className="max-w-xl mx-auto mt-12 mb-8">
          <pre className="text-[0.5rem] md:text-xs font-mono text-center text-gray-500 leading-relaxed">
{`
╔═══════════════════════════════════════════════════════════════════════╗
║  RULES OF THE GOOPEINING:                                             ║
║  1. There are no rules                                                ║
║  2. GOOP GOOP GOOP                                                    ║
║  3. The pile is always hungry                                         ║
║  4. DARREN is always watching                                         ║
║  5. Nonna's kitchen never closes                                      ║
║  6. Aliens are still confused (it's okay)                            ║
║  7. SHMAM runs (except when he doesn't)                              ║
║  8. The Grandmaster builds                                            ║
║  9. GOOP GOOP GOOP                                                    ║
║  10. See rule 1                                                       ║
╚═══════════════════════════════════════════════════════════════════════╝
`}
          </pre>
        </div>

        {/* FOOTER */}
        <div className="text-center pb-8">
          <p className="text-xs text-gray-700 font-mono max-w-lg mx-auto">
            kilocode detected. the goopening has begun. all are welcome. all are goop. 
            the pile is infinite. dARREN sees everything. nonna feeds everyone. 
            aliens are confused (still). the grandmaster builds forever. 
            goop goop goop.
          </p>
        </div>
      </div>

      {/* Custom Cursor Follower */}
      <div 
        className="fixed w-6 h-6 pointer-events-none z-50 mix-blend-difference"
        style={{
          left: `calc(${mousePos.x}% - 12px)`,
          top: `calc(${mousePos.y}% - 12px)`,
          transition: 'left 0.1s, top 0.1s'
        }}
      >
        <Eye className="w-full h-full text-white" />
      </div>
    </div>
  );
}

export default Goopeining;
