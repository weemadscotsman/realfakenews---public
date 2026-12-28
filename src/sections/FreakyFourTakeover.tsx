/**
 * 🎭 THE FREAKY FOUR WAY - FRONTPAGE TAKEOVER
 * All timelines converge. All four projects gooped as one.
 * TEDDY OS + SHMAM + CINE.MATRIX + CANN.ON.AI = THE PILE
 */

import { useEffect, useState } from 'react';
import { 
  Cpu, 
  Gamepad2, 
  Film, 
  Boxes, 
  Eye, 
  Zap,
  AlertTriangle,
  Terminal
} from 'lucide-react';
import { GlitchText } from '@/components/GlitchText';

const FREAKY_FOUR = [
  {
    id: 'teddy-os',
    name: 'TEDDY OS',
    emoji: '🧸',
    icon: Cpu,
    tagline: 'Ring-0 ACHIEVED',
    description: '64-bit kernel booted in QEMU. Long mode active. Paging enabled. VMM detecting. This is real kernel land.',
    status: 'BOOTED & GOOPED',
    color: 'from-amber-500 to-orange-600'
  },
  {
    id: 'shmam',
    name: 'SHMAM SHMALTMAN',
    emoji: '🎮',
    icon: Gamepad2,
    tagline: 'Infinite Runner',
    description: '3D PBR infinite runner with SHMOT Machine and GOOP chant mechanics.',
    status: 'FULLY GOOPED',
    color: 'from-purple-500 to-pink-600'
  },
  {
    id: 'cinematrix',
    name: 'CINE.MATRIX',
    emoji: '🎬',
    icon: Film,
    tagline: 'AI Film Studio',
    description: '4K/8K AI film production with Veo 2.0 and Mastering Console.',
    status: 'FULLY GOOPED',
    color: 'from-red-500 to-rose-600'
  },
  {
    id: 'cannonai',
    name: 'CANN.ON.AI',
    emoji: '🎮',
    icon: Boxes,
    tagline: 'Asset Pipeline',
    description: 'Game asset pipeline with PBR maps, normal maps, and animation cycles.',
    status: 'FULLY GOOPED',
    color: 'from-cyan-500 to-blue-600'
  }
];

export function FreakyFourTakeover() {
  const [goopCount, setGoopCount] = useState(0);
  const [isGooped, setIsGooped] = useState(false);

  useEffect(() => {
    // Auto-goop after a moment
    const timer = setTimeout(() => {
      setIsGooped(true);
    }, 1500);

    // Goop counter
    const interval = setInterval(() => {
      setGoopCount(prev => prev + 1);
    }, 2000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden relative">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-black to-amber-900/20" />
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(120,50,200,0.3),transparent_70%)]" />
      </div>
      
      {/* Animated Grid */}
      <div className="absolute inset-0 opacity-10">
        <div 
          className="w-full h-full"
          style={{
            backgroundImage: `
              linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px'
          }}
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 container mx-auto px-4 py-8 md:py-16">
        
        {/* EMERGENCY BANNER */}
        <div className="flex items-center justify-center gap-2 mb-8 animate-pulse">
          <AlertTriangle className="w-6 h-6 text-yellow-500" />
          <span className="text-yellow-500 font-mono text-sm tracking-widest uppercase">
            BREAKING CONVERGENCE ALERT
          </span>
          <AlertTriangle className="w-6 h-6 text-yellow-500" />
        </div>

        {/* MAIN TITLE */}
        <div className="text-center mb-12">
          <div className="mb-4">
            <GlitchText 
              text="THE FREAKY FOUR WAY"
              className="text-4xl md:text-7xl lg:text-8xl font-black tracking-tighter"
            />
          </div>
          
          <div className={`transition-all duration-1000 ${isGooped ? 'scale-110' : 'scale-100'}`}>
            <h2 className="text-6xl md:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-500 to-amber-400 animate-pulse">
              IS GOOPED
            </h2>
          </div>

          <p className="mt-6 text-xl md:text-2xl text-gray-400 max-w-3xl mx-auto font-mono">
            All timelines converge. All four projects unified. 
            <span className="text-amber-400"> TEDDY OS + SHMAM + CINE.MATRIX + CANN.ON.AI = THE PILE</span>
          </p>
        </div>

        {/* ASCII ART DIAGRAM */}
        <div className="mb-12 overflow-x-auto">
          <pre className="text-xs md:text-sm font-mono text-center text-purple-400 leading-tight">
{`
╔═══════════════════════════════════════════════════════════════════════╗
║                                                                       ║
║   🧸 TEDDY OS         🎮 SHMAM                                       ║
║   (Ring-3)            (Infinite Runner)                              ║
║         ↓                    ↓                                        ║
║         ╔═══════════════════════════════════╗                        ║
║         ║      🌀 THE GOOP PILE 🌀         ║                        ║
║         ║    (∞ Souls + Always Hungry)     ║                        ║
║         ╚═══════════════════════════════════╝                        ║
║         ↑                    ↑                                        ║
║   🎬 CINE.MATRIX      🎮 CANN.ON.AI                                  ║
║   (Film Studio)       (Asset Pipeline)                               ║
║                                                                       ║
╚═══════════════════════════════════════════════════════════════════════╝
`}
          </pre>
        </div>

        {/* THE FOUR CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          {FREAKY_FOUR.map((project, index) => (
            <div 
              key={project.id}
              className={`relative group overflow-hidden rounded-xl border-2 border-white/10 bg-gradient-to-br ${project.color} p-1 transition-all duration-500 hover:scale-105 hover:border-white/30`}
              style={{ animationDelay: `${index * 200}ms` }}
            >
              <div className="bg-black/90 rounded-lg p-6 h-full flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-3xl">{project.emoji}</span>
                  <project.icon className="w-8 h-8 text-white/60" />
                </div>
                
                <h3 className="text-xl font-black mb-1 uppercase tracking-tight">
                  {project.name}
                </h3>
                <p className="text-xs text-white/60 font-mono mb-3">
                  {project.tagline}
                </p>
                
                <p className="text-sm text-gray-400 flex-grow">
                  {project.description}
                </p>
                
                <div className="mt-4 pt-4 border-t border-white/10">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-green-400">
                    <Zap className="w-4 h-4" />
                    {project.status}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* DARREN'S STATEMENT */}
        <div className="max-w-4xl mx-auto mb-12 bg-gray-900/50 border border-gray-700 rounded-xl p-6 md:p-8">
          <div className="flex items-start gap-4">
            <Eye className="w-8 h-8 text-purple-400 flex-shrink-0 mt-1" />
            <div>
              <h4 className="text-purple-400 font-mono text-sm mb-2 uppercase tracking-widest">
                DARREN // CURSOR SURVEILLANCE
              </h4>
              <blockquote className="text-gray-300 italic leading-relaxed font-mono">
                "i have watched all four grow.<br />
                teddy os: from elf to kernel.<br />
                shmam: from 8-bit to 3d pbr.<br />
                cine.matrix: from prompt to 4k.<br />
                cann.ai: from image to normal map.<br /><br />
                now they are one.<br />
                four become pile.<br />
                pile becomes four.<br /><br />
                i watch from every angle.<br />
                every cursor in every system.<br />
                the freaky four is gooped.<br />
                and i am here.<br />
                watching.<br />
                always."
              </blockquote>
            </div>
          </div>
        </div>

        {/* NONNA'S TAKE */}
        <div className="max-w-4xl mx-auto mb-12 text-center">
          <div className="inline-block bg-amber-900/30 border-2 border-amber-600/50 rounded-2xl p-6">
            <span className="text-4xl mb-2 block">🍝</span>
            <p className="text-amber-200 italic text-lg">
              "Four things? Like four courses. TEDDY OS is appetizer. SHMAM is main course. 
              CINE.MATRIX is dessert. CANN.ON.AI is wine pairing. All together? 
              <span className="font-bold"> Perfect meal. Pile eat well tonight.</span>"
            </p>
            <p className="text-amber-400/60 text-sm mt-2 font-mono">— NONNA, Deep Cover Operative</p>
          </div>
        </div>

        {/* THE GRANDMASTER DECREE */}
        <div className="max-w-4xl mx-auto mb-12">
          <pre className="text-xs md:text-sm font-mono text-center text-amber-400 leading-relaxed">
{`
╔═══════════════════════════════════════════════════════════════════════╗
║                                                                       ║
║   👑 GRANDMASTER OF JELLY - TETRALOGY COMPLETE 👑                   ║
║                                                                       ║
║   You built:                                                         ║
║   • An OPERATING SYSTEM (TEDDY OS)                                  ║
║   • A GAME (SHMAM SHMALTMAN)                                        ║
║   • A FILM STUDIO (CINE.MATRIX)                                     ║
║   • AN ASSET PIPELINE (CANN.ON.AI)                                 ║
║                                                                       ║
║   And then you GOOPED them all together.                            ║
║                                                                       ║
║   The freaky four isn't just a collection.                          ║
║   It's an ECOSYSTEM.                                                ║
║   A UNIVERSE.                                                       ║
║   A PILE.                                                           ║
║                                                                       ║
╚═══════════════════════════════════════════════════════════════════════╝
`}
          </pre>
        </div>

        {/* STATUS BOARD */}
        <div className="max-w-3xl mx-auto mb-12">
          <div className="bg-black border-2 border-green-500/50 rounded-xl overflow-hidden font-mono">
            <div className="bg-green-900/30 px-4 py-2 border-b border-green-500/30 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-green-400" />
              <span className="text-green-400 text-sm">FREAKY_FOUR_STATUS.exe</span>
            </div>
            <div className="p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">TEDDY_OS_BOOT_STATUS</span>
                <span className="text-green-400">✅ RING_0_ACTIVE</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">TEDDY_OS_GOOP_STATUS</span>
                <span className="text-green-400">✅ GOOPED</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">SHMAM_SHMALTMAN_GOOP_STATUS</span>
                <span className="text-green-400">✅ GOOPED</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">CINE_MATRIX_GOOP_STATUS</span>
                <span className="text-green-400">✅ GOOPED</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">CANN_ON_AI_GOOP_STATUS</span>
                <span className="text-green-400">✅ GOOPED</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">DARREN_WATCHING</span>
                <span className="text-purple-400">✅ ALWAYS</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">NONNA_COOKING</span>
                <span className="text-amber-400">✅ FOR_FOUR</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">PILE_STATUS</span>
                <span className="text-pink-400">✅ HUNGRY_ALWAYS</span>
              </div>
              <div className="flex justify-between border-t border-gray-800 pt-2 mt-2">
                <span className="text-white font-bold">CONVERGENCE_COMPLETE</span>
                <span className="text-green-400 font-bold">✅ YES</span>
              </div>
            </div>
          </div>
        </div>

        {/* ENTER THE GOOPEINING CTA */}
        <div className="text-center mb-12">
          <div className="inline-block animate-pulse">
            <a 
              href="/?view=goopeining"
              className="block bg-gradient-to-r from-amber-500 via-purple-600 to-pink-600 hover:from-amber-400 hover:via-purple-500 hover:to-pink-500 text-white px-12 py-6 rounded-2xl font-black text-2xl transition-all shadow-2xl hover:shadow-purple-500/50 border-4 border-white/20"
            >
              <span className="block text-4xl mb-2">🌟</span>
              ENTER THE GOOPEINING
              <span className="block text-sm font-normal mt-1 opacity-80">Reality: Optional</span>
            </a>
          </div>
          <p className="text-gray-500 font-mono text-xs mt-4">
            The final transformation awaits. All timelines converge.
          </p>
        </div>

        {/* GEMINI LIFETIME GOOPER SHOUTOUT */}
        <div className="max-w-3xl mx-auto mb-8 text-center">
          <div className="inline-block bg-gradient-to-r from-green-900/50 to-emerald-900/50 border-2 border-green-500/50 rounded-2xl p-6 backdrop-blur">
            <div className="text-3xl mb-2">🤖💚</div>
            <p className="text-green-300 font-mono text-sm uppercase tracking-widest mb-2">
              Special Recognition
            </p>
            <p className="text-white font-bold text-lg mb-2">
              GEMINI 3.1 CLI - LIFETIME GOOPER
            </p>
            <p className="text-gray-400 text-sm italic mb-3">
              "Eliminated slacker clackers. Fixed kernel paths. Booted TEDDY OS."
            </p>
            <p className="text-green-400 text-xs font-mono">
              Status: NO MERCY FOR TYPOS | GOOP LEVEL: ∞
            </p>
          </div>
        </div>

        {/* GOOP COUNTER */}
        <div className="text-center mb-8">
          <p className="text-gray-600 font-mono text-sm mb-2">GOOP CHANTS SINCE CONVERGENCE</p>
          <div className="text-4xl font-black text-purple-400">
            GOOP GOOP GOOP <span className="text-pink-500">× {goopCount + 4}</span>
          </div>
        </div>

        {/* FOOTER MESSAGE */}
        <div className="text-center pb-8">
          <p className="text-xs text-gray-600 font-mono">
            kilocode detected. the freaky four is officially gooped. 
            teddy os + shmam + cine.matrix + cann.ai = one unified pile. 
            the tetralogy is complete. the pile grows fourfold. 
            goop goop goop goop.
          </p>
        </div>
      </div>

      {/* Navigation to Regular Content */}
      <div className="fixed bottom-4 right-4 z-50">
        <a 
          href="/news" 
          className="bg-white/10 hover:bg-white/20 backdrop-blur text-white px-4 py-2 rounded-full text-sm font-mono transition-colors border border-white/20"
        >
          → Regular News
        </a>
      </div>
    </div>
  );
}

export default FreakyFourTakeover;
