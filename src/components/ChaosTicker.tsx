import { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';

// Breaking news that roasts the user and makes fun of everything
const chaosHeadlines = [
  "BREAKING: You're still here? Don't you have a job?",
  "ALERT: Local User Spends 47 Minutes on Satirical News Site - Family Concerned",
  "URGENT: This Website Is Free And You Still Haven't Subscribed. Embarrassing.",
  "FLASH: Scientists Confirm: Reading Fake News Doesn't Make You Smarter. Sorry.",
  "EXCLUSIVE: Your IP Address Has Been Logged. We're Watching. (Just Kidding. Or Are We?)",
  "BREAKING: User Caught Scrolling At Work. HR Has Been Notified.",
  "URGENT: Your 'Quick Break' Has Lasted 23 Minutes. Your Productivity Is Crying.",
  "ALERT: This Headline Is Just Here To Make You Feel Like Something Important Is Happening",
  "FLASH: Local Man Reads Same Headline Three Times. Still Doesn't Subscribe.",
  "BREAKING: Website Owner Needs Coffee Money. Subscribe You Coward.",
  "URGENT: Your Browser History Has Been... No, Wait, We Can't See That. Yet.",
  "EXCLUSIVE: User Thinks They're 'Just Browsing.' Addiction Counselors Disagree.",
  "BREAKING: This Ticker Is Just Vibes. No Actual News Here.",
  "ALERT: You've Scrolled Past 47 Headlines. Touch Grass.",
  "FLASH: Your WiFi Provider Knows You're Here. They're Judging You.",
  "URGENT: Website Detects User Hasn't Moved Mouse In 3 Minutes. Everything Okay?",
  "BREAKING: Local User Promises 'Just One More Article' For 45th Time Today",
  "EXCLUSIVE: Your Boss Is Behind You. (Gotcha. But Maybe Check?)",
  "ALERT: This Headline Is Filler Content And We All Know It",
  "FLASH: User Has Read 0 Real News Today. Informed Citizen Status: Revoked.",
  "BREAKING: Website Runs On Your Attention. Stop Giving It For Free.",
  "URGENT: Your 'Research' Is Just Procrastination With Extra Steps",
  "EXCLUSIVE: Scientists Discover User Will Keep Scrolling Despite This Warning",
  "ALERT: Your Screen Time Report Tomorrow Is Going To Be Rough",
  "FLASH: This Headline Self-Destructs In 5... 4... 3... (Just Kidding, Keep Reading)",
  "BREAKING: User's Sleep Schedule Has Left The Chat",
  "URGENT: Your Pillow Misses You. Go To Bed.",
  "EXCLUSIVE: This Website Is More Addictive Than We Intended. Our Bad.",
  "ALERT: User's Brain Has Entered 'Doom Scroll' Mode. Eject! Eject!",
  "FLASH: Your Cat Is Judging You Right Now. You Can't See It, But It's Happening.",
  "BREAKING: Website Owner Says 'Thanks For The Traffic, Suckers!'",
  "URGENT: This Headline Is Just Here To Fill Space. Like Your Ex's Promises.",
  "EXCLUSIVE: User Has Been On This Site Longer Than Their Last Relationship",
  "ALERT: Your Coffee Is Cold Now. You Forgot About It. Sad.",
  "FLASH: Website Detects User Is Pooping. Classy.",
  "BREAKING: This Is The 37th Headline You've Read. Seek Help.",
  "URGENT: Your 'I'll Subscribe Later' Excuse Has Expired. Pay Up.",
  "EXCLUSIVE: We Put A Tracker In Your Cookies. Not The Browser Kind. The Chocolate Kind.",
  "ALERT: Your Mom Called. She Wants You Off The Computer.",
  "FLASH: This Headline Is Sponsored By Your Declining Productivity",
  "BREAKING: User's Attention Span Now Shorter Than Goldfish. Scientists Amazed.",
  "URGENT: Website Has More Features Than Your Will To Live",
  "EXCLUSIVE: Your Therapist Is Taking Notes Right Now",
  "ALERT: This Headline Is The Only Thing Between You And Actual Work",
  "FLASH: User's Bank Account Cried When They Saw This Site Is Free",
  "BREAKING: Your 'One More Minute' Has Lasted 12 Minutes. Time Is A Lie.",
  "URGENT: Website Owner Is Running Out Of Roast Material. Subscribe To Motivate.",
  "EXCLUSIVE: User's Search History Reveals They Google 'Is This Real?' Too Often",
  "ALERT: Your Future Self Is Disappointed In Current You. Fix It.",
  "FLASH: This Headline Is Just Vibes. No Cap. Fr Fr.",
  "BREAKING: User Has Been Roasted 47 Times And Still Hasn't Left. Masochist.",
];

// Secret headlines that appear on click
const secretHeadlines = [
  "🚨 YOU FOUND THE SECRET HEADLINES 🚨",
  "CONGRATS. YOU CLICKED. WE'RE DISAPPOINTED IT TOOK YOU THIS LONG.",
  "SECRET UNLOCKED: The website is actually sentient. It likes you. Weird.",
  "EASTER EGG FOUND: Type 'CHAOS' anywhere for... something.",
  "YOU'RE ONE OF US NOW. WELCOME TO THE CULT OF FAKE NEWS.",
  "SECRET: The developer cried while making this. Several times.",
  "YOU FOUND IT. THE HIDDEN TRUTH: We're all just making this up as we go.",
  "CONGRATULATIONS. YOUR CURIOSITY HAS BEEN NOTED. AND JUDGED.",
];

export const ChaosTicker = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [clickCount, setClickCount] = useState(0);
  const [showSecret, setShowSecret] = useState(false);
  const [secretIndex, setSecretIndex] = useState(0);
  const [speed, setSpeed] = useState(4000);
  const tickerRef = useRef<HTMLDivElement>(null);

  // Rotate headlines
  useEffect(() => {
    if (isPaused || showSecret) return;
    
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % chaosHeadlines.length);
    }, speed);

    return () => clearInterval(interval);
  }, [isPaused, showSecret, speed]);

  // Handle click - reveals secrets
  const handleClick = () => {
    setClickCount(prev => prev + 1);
    setIsPaused(true);
    
    if (clickCount >= 2 && !showSecret) {
      setShowSecret(true);
      toast.success('🎉 SECRET HEADLINES UNLOCKED! 🎉', {
        description: 'You clicked enough. We respect the dedication.',
      });
    }

    // Speed up with each click
    setSpeed(prev => Math.max(500, prev - 500));

    setTimeout(() => {
      setIsPaused(false);
    }, 2000);
  };

  // Cycle through secret headlines
  useEffect(() => {
    if (!showSecret) return;
    
    const interval = setInterval(() => {
      setSecretIndex((prev) => (prev + 1) % secretHeadlines.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [showSecret]);

  const currentHeadline = showSecret 
    ? secretHeadlines[secretIndex] 
    : chaosHeadlines[currentIndex];

  return (
    <div 
      ref={tickerRef}
      onClick={handleClick}
      className={`relative overflow-hidden cursor-pointer select-none ${
        showSecret ? 'bg-red-900' : 'bg-black'
      }`}
      style={{ height: '40px' }}
    >
      {/* Scrolling text */}
      <div 
        className={`absolute whitespace-nowrap animate-marquee flex items-center h-full px-4 ${
          showSecret ? 'text-yellow-400' : 'text-white'
        }`}
        style={{
          fontFamily: "'Courier Prime', monospace",
          fontWeight: 'bold',
          fontSize: '14px',
        }}
      >
        <span className={`mr-8 ${showSecret ? '' : 'text-red-500'}`}>
          {showSecret ? '🔓' : '🔴'} BREAKING:
        </span>
        <span className={showSecret ? 'animate-pulse' : ''}>
          {currentHeadline}
        </span>
        <span className="ml-8 text-gray-500">
          |||
        </span>
        <span className={`ml-8 ${showSecret ? '' : 'text-red-500'}`}>
          {showSecret ? '🔓' : '🔴'} BREAKING:
        </span>
        <span className="ml-8">
          {chaosHeadlines[(currentIndex + 1) % chaosHeadlines.length]}
        </span>
        <span className="ml-8 text-gray-500">
          |||
        </span>
        <span className={`ml-8 ${showSecret ? '' : 'text-red-500'}`}>
          {showSecret ? '🔓' : '🔴'} BREAKING:
        </span>
        <span className="ml-8">
          {chaosHeadlines[(currentIndex + 2) % chaosHeadlines.length]}
        </span>
      </div>

      {/* Click hint */}
      {!showSecret && clickCount === 0 && (
        <div className="absolute right-0 top-0 h-full flex items-center px-4 bg-gradient-to-l from-black to-transparent">
          <span className="text-xs text-gray-500 animate-pulse">
            (click me, coward)
          </span>
        </div>
      )}

      {/* Secret mode indicator */}
      {showSecret && (
        <div className="absolute right-0 top-0 h-full flex items-center px-4 bg-gradient-to-l from-red-900 to-transparent">
          <span className="text-xs text-yellow-400 animate-pulse">
            🎉 SECRET MODE ACTIVE 🎉
          </span>
        </div>
      )}

      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          animation: marquee ${speed}ms linear infinite;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
};

export default ChaosTicker;
