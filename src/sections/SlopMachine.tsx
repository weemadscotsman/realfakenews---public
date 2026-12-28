import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useGameEconomy } from '@/hooks/useGameEconomy';
import { useNewsroom } from '@/context/NewsroomContext';
import { generateSlopContent, getWilliWallieLine, speakWilliWallie } from '@/lib/slopGenerator';
import { Button } from '@/components/ui/button';
import { 
  Share2, Download, RotateCcw,
  Clock, Zap, Crown, Flame,
  Volume2, Image as ImageIcon, Video, Type, Megaphone,
  Mic, MicOff
} from 'lucide-react';
import { toast } from 'sonner';

// Slot reel options
const THEMES = [
  { id: 'crypto', name: 'Crypto Bro', icon: '🪙', weight: 1 },
  { id: 'dad', name: 'Dad Life', icon: '👴', weight: 1 },
  { id: 'tech', name: 'Tech Bro', icon: '💻', weight: 1 },
  { id: 'medieval', name: 'Medieval', icon: '⚔️', weight: 0.8 },
  { id: 'politics', name: 'Politics', icon: '🏛️', weight: 1 },
  { id: 'karen', name: 'Karen Energy', icon: '💇', weight: 0.9 },
  { id: 'conspiracy', name: 'Conspiracy', icon: '👽', weight: 0.8 },
  { id: 'corporate', name: 'Corporate', icon: '💼', weight: 1 },
  { id: 'influencer', name: 'Influencer', icon: '✨', weight: 1 },
  { id: 'boomer', name: 'Boomer', icon: '📰', weight: 0.9 },
];

const STYLES = [
  { id: 'deepfried', name: 'Deep Fried', icon: '🍟', weight: 1 },
  { id: 'vhs', name: 'VHS Horror', icon: '📼', weight: 0.8 },
  { id: 'genz', name: 'Gen Z Edit', icon: '✂️', weight: 1 },
  { id: 'news', name: 'Breaking News', icon: '📺', weight: 1 },
  { id: 'tiktok', name: 'TikTok', icon: '🎵', weight: 1.2 },
  { id: 'meme', name: 'Classic Meme', icon: '🐸', weight: 1 },
  { id: 'cursed', name: 'Cursed Image', icon: '👁️', weight: 0.9 },
  { id: 'surreal', name: 'Surreal', icon: '🌀', weight: 0.8 },
];

const OUTPUTS = [
  { id: 'headline', name: 'Fake Headline', icon: <Type size={20} />, cost: 1, weight: 1.5 },
  { id: 'meme', name: 'AI Meme', icon: <ImageIcon size={20} />, cost: 2, weight: 1.2 },
  { id: 'voice', name: 'Voice Skit', icon: <Volume2 size={20} />, cost: 3, weight: 0.8 },
  { id: 'video', name: 'Short Video', icon: <Video size={20} />, cost: 5, weight: 0.5 },
  { id: 'ad', name: 'Fake Ad', icon: <Megaphone size={20} />, cost: 2, weight: 1 },
];

interface SlopResult {
  theme: typeof THEMES[0];
  style: typeof STYLES[0];
  output: typeof OUTPUTS[0];
  chaos: number;
  content: string;
  williWallieIntro: string;
  imageUrl?: string;
}

interface SlopHistoryItem {
  id: string;
  result: SlopResult;
  likes: number;
  timestamp: number;
}

// Weighted random picker
const weightedPick = <T extends { weight: number }>(items: T[]): T => {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;
  for (const item of items) {
    random -= item.weight;
    if (random <= 0) return item;
  }
  return items[0];
};

const SlopMachine = () => {
  const { isAuthenticated } = useAuth();
  const { spendTokens, addXp, roastTokens } = useGameEconomy();
  const { getRandomTrend } = useNewsroom();
  
  const [isSpinning, setIsSpinning] = useState(false);
  const [result, setResult] = useState<SlopResult | null>(null);
  const [reelPositions, setReelPositions] = useState([0, 0, 0, 0]);
  const [history, setHistory] = useState<SlopHistoryItem[]>([]);
  const [dailySpins, setDailySpins] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const [williWallieMessage, setWilliWallieMessage] = useState<string | null>(null);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  
  const spinIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('slopHistory');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load history:', e);
      }
    }
  }, []);

  // Save history
  useEffect(() => {
    localStorage.setItem('slopHistory', JSON.stringify(history));
  }, [history]);

  // Show WilliWallie message with optional TTS
  const announceWilliWallie = (message: string, speak = true) => {
    setWilliWallieMessage(message);
    if (speak && ttsEnabled) {
      speakWilliWallie(message);
    }
    // Clear message after 5 seconds
    setTimeout(() => setWilliWallieMessage(null), 5000);
  };

  const spinReels = async () => {
    if (isSpinning) return;
    
    const outputType = weightedPick(OUTPUTS);
    const cost = outputType.cost;
    
    if (!isAuthenticated) {
      const line = getWilliWallieLine('noTokens');
      announceWilliWallie(line.text);
      toast.error('Sign in to pull the lever, clan member!');
      return;
    }
    
    const success = await spendTokens(cost, `Slop Machine Spin (${outputType.name})`);
    if (!success) {
      const line = getWilliWallieLine('noTokens');
      announceWilliWallie(line.text);
      return;
    }

    setIsSpinning(true);
    setResult(null);
    setShowConfetti(false);
    
    // WilliWallie spin start announcement
    const spinLine = getWilliWallieLine('spinStart');
    announceWilliWallie(spinLine.text);
    
    // Animate reels
    let spins = 0;
    const maxSpins = 20;
    
    // Periodic WilliWallie comments during spin
    const commentInterval = setInterval(() => {
      if (spins % 5 === 0 && spins < maxSpins - 5) {
        const spinningLine = getWilliWallieLine('spinning');
        setWilliWallieMessage(spinningLine.text);
      }
    }, 500);
    
    spinIntervalRef.current = setInterval(() => {
      setReelPositions([
        Math.floor(Math.random() * THEMES.length),
        Math.floor(Math.random() * STYLES.length),
        Math.floor(Math.random() * OUTPUTS.length),
        Math.floor(Math.random() * 10),
      ]);
      spins++;
      
      if (spins >= maxSpins) {
        if (spinIntervalRef.current) {
          clearInterval(spinIntervalRef.current);
        }
        clearInterval(commentInterval);
        finalizeSpin();
      }
    }, 100);
  };

  const finalizeSpin = async () => {
    const theme = weightedPick(THEMES);
    const style = weightedPick(STYLES);
    const output = weightedPick(OUTPUTS);
    const chaos = Math.random();
    
    setReelPositions([
      THEMES.indexOf(theme),
      STYLES.indexOf(style),
      OUTPUTS.indexOf(output),
      Math.floor(chaos * 10),
    ]);

    try {
      // Get trending topic from newsroom
      const trendingTopic = getRandomTrend();
      
      // Generate content with WilliWallie + trending topic
      const { content, williWallieIntro } = await generateSlopContent(theme, style, output, chaos, trendingTopic);
      
      const newResult: SlopResult = {
        theme,
        style,
        output,
        chaos,
        content,
        williWallieIntro,
      };
      
      setResult(newResult);
      
      // WilliWallie announces the result
      announceWilliWallie(williWallieIntro);
      
      // Add to history
      setHistory(prev => [{
        id: Date.now().toString(),
        result: newResult,
        likes: 0,
        timestamp: Date.now(),
      }, ...prev].slice(0, 50));
      
      // XP reward
      await addXp(output.cost * 5, 'Slop Machine Win');
      
      // Check for rare combo
      if (chaos > 0.9) {
        setShowConfetti(true);
        toast.success('ULTRA CURSED COMBO!', {
          description: 'You hit the jackpot of stupidity!',
        });
      }
      
      setDailySpins(prev => prev + 1);
      
    } catch (error) {
      announceWilliWallie("The machine jammed! WilliWallie is confused!");
      toast.error('The machine jammed. Try again!');
    } finally {
      setIsSpinning(false);
    }
  };

  const getChaosColor = (chaos: number) => {
    if (chaos < 0.3) return 'text-green-500';
    if (chaos < 0.6) return 'text-yellow-500';
    if (chaos < 0.8) return 'text-orange-500';
    return 'text-red-500';
  };

  const getChaosLabel = (chaos: number) => {
    if (chaos < 0.3) return 'Mild';
    if (chaos < 0.6) return 'Spicy';
    if (chaos < 0.8) return 'Nuclear';
    return 'APOCALYPTIC';
  };

  const shareSlop = async () => {
    if (!result) return;
    
    const text = `🎰 THE SLOP MACHINE - Hosted by WilliWallie\n\n${result.theme.name} + ${result.style.name} + ${result.output.name}\n\n${result.williWallieIntro}\n\n"${result.content}"\n\nGenerate your own at RealFake News!`;
    
    try {
      await navigator.clipboard.writeText(text);
      const shareLine = getWilliWallieLine('onShare');
      announceWilliWallie(shareLine.text);
      toast.success('Copied to clipboard!');
    } catch (e) {
      toast.error('Failed to copy');
    }
  };

  const playWilliWallieVoice = () => {
    if (result?.williWallieIntro) {
      speakWilliWallie(result.williWallieIntro);
    }
  };

  return (
    <section id="slop-machine" className="bg-gradient-to-b from-purple-900 via-pink-900 to-red-900 py-16 min-h-screen relative overflow-hidden">
      {/* CRT Scanlines Effect */}
      <div className="fixed inset-0 pointer-events-none opacity-10 z-0"
        style={{
          background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.3) 4px)',
        }}
      />
      
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 text-6xl opacity-10 animate-pulse">⚔️</div>
        <div className="absolute top-40 right-20 text-5xl opacity-10 animate-bounce" style={{ animationDelay: '1s' }}>🏴󠁧󠁢󠁳󠁣󠁴󠁿</div>
        <div className="absolute bottom-40 left-1/4 text-4xl opacity-10 animate-pulse" style={{ animationDelay: '2s' }}>🎰</div>
        <div className="absolute bottom-20 right-1/3 text-5xl opacity-10 animate-bounce" style={{ animationDelay: '0.5s' }}>🔥</div>
      </div>
      
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* WilliWallie Host Section */}
        <div className="flex flex-col md:flex-row items-center gap-6 mb-8">
          {/* WilliWallie Avatar */}
          <div className="relative">
            <div className="w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden border-4 border-yellow-500 shadow-[0_0_40px_rgba(255,215,0,0.5)] animate-pulse">
              <img 
                src="/williwallie-avatar.jpg" 
                alt="WilliWallie - Host of the Slop Machine"
                className="w-full h-full object-cover"
              />
            </div>
            {/* Live indicator */}
            <div className="absolute -bottom-2 -right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full animate-pulse">
              LIVE
            </div>
            {/* Ring light effect */}
            <div className="absolute inset-0 rounded-full border-4 border-white/20 animate-spin" style={{ animationDuration: '3s' }} />
          </div>
          
          {/* WilliWallie Intro */}
          <div className="flex-1 text-center md:text-left">
            <div className="inline-flex items-center gap-2 bg-yellow-400 text-black px-4 py-2 rounded-full text-sm font-bold mb-4 animate-pulse">
              <Flame size={16} />
              HOSTED BY WILLIWALLIE
            </div>
            <h2 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-pink-500 to-cyan-400 mb-4 drop-shadow-[0_0_30px_rgba(255,0,255,0.5)]">
              🎰 THE SLOP MACHINE
            </h2>
            <p className="text-xl text-pink-200 max-w-2xl">
              "Freedom... but make it algorithmically sponsored." 
              <span className="block text-sm text-pink-300 mt-1">— WilliWallie, Confused Warrior of the Scrolls</span>
            </p>
          </div>
          
          {/* TTS Toggle */}
          <button
            onClick={() => setTtsEnabled(!ttsEnabled)}
            className={`p-3 rounded-full transition-all ${ttsEnabled ? 'bg-green-500 text-white' : 'bg-gray-600 text-gray-300'}`}
            title={ttsEnabled ? 'WilliWallie voice ON' : 'WilliWallie voice OFF'}
          >
            {ttsEnabled ? <Mic size={20} /> : <MicOff size={20} />}
          </button>
        </div>

        {/* WilliWallie Speech Bubble */}
        {williWallieMessage && (
          <div className="max-w-2xl mx-auto mb-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border-2 border-yellow-500/50 relative">
              {/* Speech bubble tail */}
              <div className="absolute -top-3 left-8 w-6 h-6 bg-white/10 border-l-2 border-t-2 border-yellow-500/50 transform rotate-45" />
              <div className="flex items-start gap-4">
                <span className="text-3xl">🏴󠁧󠁢󠁳󠁣󠁴󠁿</span>
                <div>
                  <p className="text-lg text-white font-medium italic">
                    "{williWallieMessage}"
                  </p>
                  <p className="text-sm text-yellow-400 mt-2">— WilliWallie</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Stats Bar */}
        <div className="flex flex-wrap justify-center gap-4 mb-8">
          <div className="bg-black/50 backdrop-blur rounded-xl px-6 py-3 border border-pink-500/30">
            <div className="flex items-center gap-2 text-pink-400">
              <Zap size={18} />
              <span className="font-bold">{roastTokens}</span>
              <span className="text-sm">SlopCoins</span>
            </div>
          </div>
          <div className="bg-black/50 backdrop-blur rounded-xl px-6 py-3 border border-cyan-500/30">
            <div className="flex items-center gap-2 text-cyan-400">
              <RotateCcw size={18} />
              <span className="font-bold">{dailySpins}</span>
              <span className="text-sm">Spins Today</span>
            </div>
          </div>
          <div className="bg-black/50 backdrop-blur rounded-xl px-6 py-3 border border-yellow-500/30">
            <div className="flex items-center gap-2 text-yellow-400">
              <Crown size={18} />
              <span className="font-bold">{history.length}</span>
              <span className="text-sm">Total Slop</span>
            </div>
          </div>
        </div>

        {/* Slot Machine */}
        <div className="max-w-4xl mx-auto mb-12">
          {/* Machine Frame */}
          <div className="bg-gradient-to-b from-gray-800 to-gray-900 rounded-3xl p-8 border-4 border-yellow-500 shadow-[0_0_60px_rgba(255,215,0,0.3)]">
            {/* Reels */}
            <div className="grid grid-cols-4 gap-4 mb-8">
              {/* Theme Reel */}
              <div className="bg-black rounded-xl p-4 border-2 border-pink-500/50">
                <div className="text-xs text-gray-500 mb-2 text-center uppercase tracking-wider">Theme</div>
                <div className={`h-24 flex items-center justify-center text-5xl transition-all duration-100 ${isSpinning ? 'blur-sm' : ''}`}>
                  {THEMES[reelPositions[0]]?.icon}
                </div>
                <div className="text-center text-sm font-bold text-pink-400 mt-2 truncate">
                  {THEMES[reelPositions[0]]?.name}
                </div>
              </div>

              {/* Style Reel */}
              <div className="bg-black rounded-xl p-4 border-2 border-cyan-500/50">
                <div className="text-xs text-gray-500 mb-2 text-center uppercase tracking-wider">Style</div>
                <div className={`h-24 flex items-center justify-center text-5xl transition-all duration-100 ${isSpinning ? 'blur-sm' : ''}`}>
                  {STYLES[reelPositions[1]]?.icon}
                </div>
                <div className="text-center text-sm font-bold text-cyan-400 mt-2 truncate">
                  {STYLES[reelPositions[1]]?.name}
                </div>
              </div>

              {/* Output Reel */}
              <div className="bg-black rounded-xl p-4 border-2 border-yellow-500/50">
                <div className="text-xs text-gray-500 mb-2 text-center uppercase tracking-wider">Output</div>
                <div className={`h-24 flex items-center justify-center text-white transition-all duration-100 ${isSpinning ? 'blur-sm' : ''}`}>
                  {OUTPUTS[reelPositions[2]]?.icon}
                </div>
                <div className="text-center text-sm font-bold text-yellow-400 mt-2 truncate">
                  {OUTPUTS[reelPositions[2]]?.name}
                </div>
              </div>

              {/* Chaos Reel */}
              <div className="bg-black rounded-xl p-4 border-2 border-red-500/50">
                <div className="text-xs text-gray-500 mb-2 text-center uppercase tracking-wider">Chaos</div>
                <div className={`h-24 flex items-center justify-center transition-all duration-100 ${isSpinning ? 'blur-sm' : ''}`}>
                  <div className="text-center">
                    <div className={`text-4xl font-black ${result ? getChaosColor(result.chaos) : 'text-gray-600'}`}>
                      {result ? Math.round(result.chaos * 100) : reelPositions[3] * 10}%
                    </div>
                  </div>
                </div>
                <div className={`text-center text-sm font-bold mt-2 ${result ? getChaosColor(result.chaos) : 'text-gray-500'}`}>
                  {result ? getChaosLabel(result.chaos) : '???'}
                </div>
              </div>
            </div>

            {/* Lever Button */}
            <div className="flex justify-center">
              <button
                onClick={spinReels}
                disabled={isSpinning}
                className={`
                  relative group
                  ${isSpinning ? 'cursor-not-allowed' : 'cursor-pointer'}
                `}
              >
                <div className={`
                  w-32 h-32 rounded-full bg-gradient-to-b from-red-500 to-red-700
                  border-4 border-red-900 shadow-[0_10px_40px_rgba(255,0,0,0.5)]
                  flex items-center justify-center
                  transition-all duration-200
                  ${isSpinning ? 'scale-95' : 'group-hover:scale-105 group-active:scale-95'}
                `}>
                  <div className="text-center">
                    <div className="text-4xl mb-1">🎰</div>
                    <div className="text-white font-black text-sm uppercase">
                      {isSpinning ? 'SPINNING...' : 'PULL'}
                    </div>
                  </div>
                </div>
                {/* Glow effect */}
                <div className={`
                  absolute inset-0 rounded-full bg-red-500 blur-xl opacity-50
                  transition-opacity duration-300
                  ${isSpinning ? 'animate-pulse' : 'group-hover:opacity-75'}
                `} />
              </button>
            </div>

            {/* Cost Indicator */}
            <div className="text-center mt-4">
              <span className="text-gray-400 text-sm">
                Cost: {OUTPUTS[reelPositions[2]]?.cost || 1} 🪙 | 
                <span className="text-purple-400 ml-1">Powered by DeepSeek AI</span>
              </span>
            </div>
          </div>
        </div>

        {/* Result Display */}
        {result && (
          <div className="max-w-2xl mx-auto mb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className={`
              rounded-2xl p-8 border-4
              ${result.chaos > 0.8 
                ? 'bg-gradient-to-br from-red-900/80 to-purple-900/80 border-red-500 shadow-[0_0_60px_rgba(255,0,0,0.4)]' 
                : result.chaos > 0.5
                ? 'bg-gradient-to-br from-orange-900/80 to-red-900/80 border-orange-500 shadow-[0_0_40px_rgba(255,165,0,0.3)]'
                : 'bg-gradient-to-br from-gray-900/80 to-gray-800/80 border-gray-500'
              }
            `}>
              {/* WilliWallie's Reaction */}
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-white/10">
                <img 
                  src="/williwallie-avatar.jpg" 
                  alt="WilliWallie"
                  className="w-12 h-12 rounded-full border-2 border-yellow-500"
                />
                <div className="flex-1">
                  <p className="text-yellow-400 font-bold">WilliWallie says:</p>
                  <p className="text-white italic">"{result.williWallieIntro}"</p>
                </div>
                <button
                  onClick={playWilliWallieVoice}
                  className="p-2 bg-yellow-500/20 hover:bg-yellow-500/40 rounded-full transition-colors"
                  title="Hear WilliWallie say this"
                >
                  <Volume2 size={20} className="text-yellow-400" />
                </button>
              </div>

              {/* Result Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{result.theme.icon}</span>
                  <span className="text-gray-400">+</span>
                  <span className="text-2xl">{result.style.icon}</span>
                  <span className="text-gray-400">+</span>
                  <span className="text-white">{result.output.name}</span>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm font-bold ${getChaosColor(result.chaos)} bg-black/50`}>
                  {getChaosLabel(result.chaos)}
                </div>
              </div>

              {/* Generated Content */}
              <div className="bg-black/50 rounded-xl p-6 mb-6">
                <p className="text-xl text-white leading-relaxed whitespace-pre-wrap">
                  {result.content}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-center flex-wrap">
                <Button 
                  onClick={shareSlop}
                  className="bg-pink-600 hover:bg-pink-700"
                >
                  <Share2 size={18} className="mr-2" />
                  Share Slop
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => toast.info('Download coming soon!')}
                  className="border-cyan-500 text-cyan-400 hover:bg-cyan-500/20"
                >
                  <Download size={18} className="mr-2" />
                  Save
                </Button>
                <Button 
                  variant="outline"
                  onClick={spinReels}
                  className="border-yellow-500 text-yellow-400 hover:bg-yellow-500/20"
                >
                  <RotateCcw size={18} className="mr-2" />
                  Spin Again
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Recent Slop */}
        {history.length > 0 && (
          <div className="max-w-4xl mx-auto">
            <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
              <Clock size={24} className="text-pink-400" />
              Recent Slop from the Clan
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {history.slice(0, 6).map((item) => (
                <div 
                  key={item.id}
                  className="bg-black/40 backdrop-blur rounded-xl p-4 border border-white/10 hover:border-pink-500/50 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-2 text-sm text-gray-400">
                    <span>{item.result.theme.icon}</span>
                    <span>+</span>
                    <span>{item.result.style.icon}</span>
                  </div>
                  <p className="text-white text-sm line-clamp-3 mb-3">
                    {item.result.content}
                  </p>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span className={getChaosColor(item.result.chaos)}>
                      {getChaosLabel(item.result.chaos)}
                    </span>
                    <span>{new Date(item.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* How It Works */}
        <div className="max-w-2xl mx-auto mt-16 text-center">
          <h3 className="text-xl font-bold text-white mb-4">How The Slop Machine Works</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-black/30 rounded-xl p-4">
              <div className="text-3xl mb-2">🎰</div>
              <p className="text-sm text-gray-400">Pick yer chaos</p>
            </div>
            <div className="bg-black/30 rounded-xl p-4">
              <div className="text-3xl mb-2">🎲</div>
              <p className="text-sm text-gray-400">Spin the reels</p>
            </div>
            <div className="bg-black/30 rounded-xl p-4">
              <div className="text-3xl mb-2">🤖</div>
              <p className="text-sm text-gray-400">WilliWallie generates</p>
            </div>
            <div className="bg-black/30 rounded-xl p-4">
              <div className="text-3xl mb-2">📤</div>
              <p className="text-sm text-gray-400">Share the chaos</p>
            </div>
          </div>
        </div>

        {/* WilliWallie Lore */}
        <div className="max-w-2xl mx-auto mt-12 text-center">
          <div className="bg-black/30 rounded-xl p-6 border border-yellow-500/30">
            <h4 className="text-lg font-bold text-yellow-400 mb-2">About WilliWallie</h4>
            <p className="text-gray-300 text-sm">
              "A time-glitched medieval freedom warrior accidentally uploaded into modern social media. 
              He believes influencer marketing is modern clan warfare and fights WiFi signal strength 
              with the same passion his ancestors fought... well, everything."
            </p>
            <p className="text-yellow-500 text-xs mt-3">
              "For clan and content! Smash the like button like an English siege gate!"
            </p>
          </div>
        </div>
      </div>

      {/* Confetti Effect for Rare Combos */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          <div className="text-9xl animate-bounce">🎉</div>
        </div>
      )}
    </section>
  );
};

export default SlopMachine;
