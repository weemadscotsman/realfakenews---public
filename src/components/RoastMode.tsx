import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { Skull, X, Flame } from 'lucide-react';

// Aggressive roasts that punch the user in the throat
const roasts = [
  "Oh, you came back? We thought you'd have better taste by now.",
  "Look who it is. The person who reads fake news for 'entertainment.' Sure, Jan.",
  "You've been here for {time} minutes. Your family has filed a missing person report.",
  "Your browser history called. It wants you to know it's embarrassed.",
  "You know this isn't real news, right? Like, you're aware? Just checking.",
  "Your attention span is shorter than this headline. And that's saying something.",
  "You've read {articles} fake articles today. Zero real ones. Well done.",
  "Your 'research' is just procrastination wearing a fancy hat.",
  "The algorithm knows you're here. It's not impressed.",
  "You've scrolled past {headlines} headlines. Your thumb has more endurance than your willpower.",
  "Your boss is wondering why your productivity dropped 47% since you found this site.",
  "Your sleep schedule has entered witness protection.",
  "You've spent more time here than on your last relationship. Both are fake, so...",
  "Your therapist is taking notes. This session is going to cost extra.",
  "You keep refreshing hoping for new content. We keep refreshing hoping you'll leave.",
  "Your 'just five more minutes' has lasted {time} minutes. Math is hard, huh?",
  "You've been roasted {roastCount} times and keep coming back. Masochist much?",
  "Your future self is watching this and crying. Fix your life.",
  "You've read enough fake news to fill a fake newspaper. Which is this. Congrats.",
  "Your WiFi provider called. They want you to know they're judging your browsing habits.",
  "You've spent {time} minutes here. You could have learned a skill. Or napped. Both better.",
  "Your cat walked across your keyboard twice. Even it wants you off this site.",
  "You've scrolled so much your finger has abs now. The rest of you? Not so much.",
  "Your 'quick break' has lasted longer than most Hollywood marriages.",
  "You've read every headline twice. Seek help. Or a hobby. Or both.",
  "Your screen time report tomorrow is going to be ROUGH. We respect the chaos.",
  "You've been here longer than it takes to cook a pizza. And you haven't even ordered one.",
  "Your productivity has left the chat. It's not coming back.",
  "You've read {articles} articles. Retained zero information. Efficiency: 0%.",
  "Your brain is now 47% fake news. The other 53% is regret.",
  "You've been roasted more times than a Thanksgiving turkey. And you're still here.",
  "Your 'I'll subscribe later' has become 'I'll subscribe never.' We see you.",
  "You've spent {time} minutes on a free site. Imagine if we charged. Your wallet weeps.",
  "Your browser tabs are crying. Close some. Or all. Please.",
  "You've read enough satire to write your own. But you won't. Because effort.",
  "Your coffee went cold {time} minutes ago. You forgot about it. Priorities.",
  "You've been here so long your screen saver activated. Then gave up.",
  "Your 'research break' has lasted longer than most Netflix series.",
  "You've scrolled past {headlines} headlines. Your scroll wheel filed for workers comp.",
  "Your eyes are glazing over. Blink, you maniac. BLINK.",
  "You've read every article. Twice. It's time to go outside. The sun misses you.",
  "Your 'one more article' lie has been told {roastCount} times. We're counting.",
  "You've been here longer than it takes to watch a movie. And this has worse acting.",
  "Your pillow is cold and lonely. Go to bed. Or don't. We're not your mom.",
  "You've spent {time} minutes reading fake news. Your diploma is weeping.",
  "Your attention span is now measured in headlines. This is {headlines} and counting.",
  "You've been roasted, toasted, and ghosted by productivity. And you keep clicking.",
  "Your 'I'll just check one thing' has become a lifestyle. A sad one.",
  "You've read more fake headlines than real ones today. Informed citizen status: DENIED.",
  "Your boss just walked by. Quick, alt-tab! Too slow. You're fired. (Just kidding. Or are we?)",
];

interface RoastModeProps {
  timeOnSite: number; // in minutes
  articlesRead: number;
  headlinesScrolled: number;
}

export const RoastMode = ({ timeOnSite, articlesRead, headlinesScrolled }: RoastModeProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentRoast, setCurrentRoast] = useState('');
  const [roastCount, setRoastCount] = useState(0);
  const [rageMode, setRageMode] = useState(false);

  const generateRoast = useCallback(() => {
    const availableRoasts = roasts.filter(r => 
      !r.includes('{time}') || timeOnSite > 0 ||
      !r.includes('{articles}') || articlesRead > 0 ||
      !r.includes('{headlines}') || headlinesScrolled > 0
    );
    
    const roast = availableRoasts[Math.floor(Math.random() * availableRoasts.length)]
      .replace('{time}', timeOnSite.toString())
      .replace('{articles}', articlesRead.toString())
      .replace('{headlines}', headlinesScrolled.toString())
      .replace('{roastCount}', roastCount.toString());
    
    setCurrentRoast(roast);
    setRoastCount(prev => prev + 1);
  }, [timeOnSite, articlesRead, headlinesScrolled, roastCount]);

  const openRoast = () => {
    generateRoast();
    setIsOpen(true);
    toast.info('ROAST MODE ACTIVATED', {
      description: 'You asked for this.',
    });
  };

  const nextRoast = () => {
    generateRoast();
    if (roastCount > 5) {
      setRageMode(true);
    }
  };

  // Auto-trigger roast after 2 minutes
  useEffect(() => {
    if (timeOnSite >= 2 && roastCount === 0) {
      const timer = setTimeout(() => {
        toast.warning('You\'ve been here a while...', {
          action: {
            label: 'Roast Me',
            onClick: openRoast,
          },
        });
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [timeOnSite, roastCount]);

  if (!isOpen) {
    return (
      <button
        onClick={openRoast}
        className="hidden md:flex fixed bottom-4 right-4 z-50 bg-red-600 hover:bg-red-700 text-white p-3 rounded-full shadow-lg transition-all hover:scale-110 animate-pulse"
        title="Click if you hate yourself"
      >
        <Flame size={24} />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
      <div className={`relative max-w-lg w-full mx-4 p-8 rounded-2xl ${
        rageMode 
          ? 'bg-gradient-to-br from-red-900 to-black border-4 border-red-500 animate-pulse' 
          : 'bg-gradient-to-br from-gray-900 to-black border-2 border-red-600'
      }`}>
        {/* Close button */}
        <button
          onClick={() => setIsOpen(false)}
          className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
        >
          <X size={24} />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <Skull className={`mx-auto mb-4 ${rageMode ? 'text-red-500 animate-bounce' : 'text-red-600'}`} size={48} />
          <h2 className={`text-3xl font-black ${rageMode ? 'text-red-500 shaking-angry' : 'text-white'}`}>
            ROAST MODE
          </h2>
          <p className="text-gray-400 text-sm mt-2">
            You've been roasted {roastCount} time{roastCount !== 1 ? 's' : ''}
          </p>
        </div>

        {/* The Roast */}
        <div className={`bg-white/5 rounded-xl p-6 mb-6 ${rageMode ? 'border border-red-500/50' : ''}`}>
          <p className={`text-xl leading-relaxed ${rageMode ? 'text-red-400' : 'text-white'}`}>
            "{currentRoast}"
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6 text-center">
          <div>
            <div className="text-2xl font-bold text-red-500">{timeOnSite}</div>
            <div className="text-xs text-gray-500">Minutes Wasted</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-orange-500">{articlesRead}</div>
            <div className="text-xs text-gray-500">Fake Articles</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-yellow-500">{headlinesScrolled}</div>
            <div className="text-xs text-gray-500">Headlines Ignored</div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={nextRoast}
            className={`flex-1 font-bold py-3 rounded-xl transition-all ${
              rageMode 
                ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse' 
                : 'bg-red-600 hover:bg-red-700 text-white'
            }`}
          >
            {rageMode ? 'MORE PAIN 🔥' : 'Roast Me Again'}
          </button>
          <button
            onClick={() => setIsOpen(false)}
            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-xl transition-colors"
          >
            I Give Up
          </button>
        </div>

        {rageMode && (
          <p className="text-center text-red-500 text-sm mt-4 animate-pulse">
            ⚠️ RAGE MODE ACTIVATED ⚠️
          </p>
        )}
      </div>
    </div>
  );
};

export default RoastMode;
