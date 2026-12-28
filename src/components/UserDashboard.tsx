/**
 * USER DASHBOARD - PARTICIPATION ENGINE
 * Your soul's home. Full spec implementation.
 * Wallet, confessions, roasts, slot machine, front page.
 */

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Zap, Eye, Award, Share2, Flame,
  Activity, Wallet, CreditCard,
  ChefHat, Scroll
} from 'lucide-react';
import { toast } from 'sonner';
import { WalletConnect } from './WalletConnect';

interface UserStats {
  username: string;
  soulNumber: number;
  joinedAt: string;
  slopCoins: number;
  microwaveGlances: number;
  nonnaApproval: number;
  appearances: string[];
}

interface RoastResult {
  content: string;
  style: string;
  timestamp: string;
}

interface SlotResult {
  headline: string;
  content: string;
  timestamp: string;
}

const PILE_BASE = 2858; // Starting count from spec

export function UserDashboard() {
  const [username, setUsername] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [roastResult, setRoastResult] = useState<RoastResult | null>(null);
  const [slotResult, setSlotResult] = useState<SlotResult | null>(null);
  const [frontPageResult, setFrontPageResult] = useState<any>(null);
  const [confession, setConfession] = useState('');
  const [nonnaVerdict, setNonnaVerdict] = useState<any>(null);
  const [pileSize, setPileSize] = useState(PILE_BASE);

  // Check for saved user on mount
  useEffect(() => {
    const saved = localStorage.getItem('rf-user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setUsername(parsed.username);
        setIsLoggedIn(true);
        fetchUserStats(parsed.username);
      } catch {
        // ignore
      }
    }
    
    // Get pile size
    fetchPileSize();
  }, []);

  const fetchPileSize = async () => {
    try {
      await fetch('/.netlify/functions/user-signup', {
        method: 'GET',
      });
      // For now, use localStorage to track
      const localCount = parseInt(localStorage.getItem('rf-pile-count') || '0');
      setPileSize(PILE_BASE + localCount);
    } catch {
      setPileSize(PILE_BASE);
    }
  };

  const fetchUserStats = async (user: string) => {
    const appearances = JSON.parse(localStorage.getItem(`rf-appearances-${user}`) || '[]');
    setStats({
      username: user,
      soulNumber: pileSize,
      joinedAt: localStorage.getItem(`rf-joined-${user}`) || new Date().toISOString(),
      slopCoins: parseInt(localStorage.getItem('rf-slopcoins') || '10'),
      microwaveGlances: parseInt(localStorage.getItem(`rf-microwave-${user}`) || '0'),
      nonnaApproval: parseInt(localStorage.getItem(`rf-nonna-${user}`) || '5'),
      appearances: appearances.length > 0 ? appearances : [
        `Welcome to The Pile, ${user}. Your journey begins.`,
      ],
    });
  };

  const handleSignup = async () => {
    if (!username.trim()) {
      toast.error('Enter a username. The microwave is waiting.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/.netlify/functions/user-signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim() }),
      });

      const data = await response.json();

      if (data.success) {
        localStorage.setItem('rf-user', JSON.stringify({ username: data.soul.username }));
        localStorage.setItem(`rf-joined-${data.soul.username}`, data.soul.joinedAt);
        localStorage.setItem('rf-slopcoins', '10');
        
        // Increment pile count
        const currentCount = parseInt(localStorage.getItem('rf-pile-count') || '0');
        localStorage.setItem('rf-pile-count', (currentCount + 1).toString());
        
        setIsLoggedIn(true);
        setPileSize(PILE_BASE + currentCount + 1);
        fetchUserStats(data.soul.username);
        
        toast.success('Welcome to The Pile!', {
          description: data.welcomeMessage,
        });
      } else {
        toast.error(data.error || 'The Pile rejected your soul.');
      }
    } catch (error) {
      toast.error('Signup failed. The toaster is sulking.');
    } finally {
      setLoading(false);
    }
  };

  const getRoasted = async (style: string = 'breaking') => {
    setLoading(true);
    try {
      const response = await fetch('/.netlify/functions/roast-desk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, style }),
      });

      const data = await response.json();

      if (data.success) {
        setRoastResult({
          content: data.content,
          style: data.style,
          timestamp: data.timestamp,
        });
        
        // Add to appearances
        const appearances = JSON.parse(localStorage.getItem(`rf-appearances-${username}`) || '[]');
        appearances.push(`${new Date().toLocaleDateString()}: Roasted by ${data.style} desk`);
        localStorage.setItem(`rf-appearances-${username}`, JSON.stringify(appearances));
        
        // Check microwave
        if (data.content.includes('⚠️ MICROWAVE ALERT')) {
          const currentGlances = parseInt(localStorage.getItem(`rf-microwave-${username}`) || '0');
          localStorage.setItem(`rf-microwave-${username}`, (currentGlances + 1).toString());
          toast.warning('The microwave is watching... 👁️', {
            icon: '〰️',
          });
        }
      }
    } catch (error) {
      toast.error('Roast Desk is offline. Unit 404 is napping.');
    } finally {
      setLoading(false);
    }
  };

  const spinSlotMachine = async () => {
    setLoading(true);
    try {
      const response = await fetch('/.netlify/functions/user-slot-machine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, spins: 1 }),
      });

      const data = await response.json();

      if (data.success && data.results.length > 0) {
        setSlotResult({
          headline: data.results[0].headline,
          content: data.results[0].content + '\n\n' + data.results[0].quote,
          timestamp: data.timestamp,
        });
        
        // Add to appearances
        const appearances = JSON.parse(localStorage.getItem(`rf-appearances-${username}`) || '[]');
        appearances.push(`${new Date().toLocaleDateString()}: Slot Machine: ${data.results[0].headline.substring(0, 50)}...`);
        localStorage.setItem(`rf-appearances-${username}`, JSON.stringify(appearances));
      }
    } catch (error) {
      toast.error('Slot Machine jammed. Sheila is investigating.');
    } finally {
      setLoading(false);
    }
  };

  const generateFrontPage = async () => {
    setLoading(true);
    try {
      const response = await fetch('/.netlify/functions/front-page-generator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, headlineStyle: 'hero' }),
      });

      const data = await response.json();

      if (data.success) {
        setFrontPageResult(data);
        
        // Add to appearances
        const appearances = JSON.parse(localStorage.getItem(`rf-appearances-${username}`) || '[]');
        appearances.push(`${new Date().toLocaleDateString()}: Front Page Feature!`);
        localStorage.setItem(`rf-appearances-${username}`, JSON.stringify(appearances));
      }
    } catch (error) {
      toast.error('Printing press jammed. Nonna is frustrated.');
    } finally {
      setLoading(false);
    }
  };

  const submitConfession = async () => {
    if (!confession.trim()) {
      toast.error('Nonna needs a confession to judge.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/.netlify/functions/nonna-confession', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, confession }),
      });

      const data = await response.json();

      if (data.success) {
        setNonnaVerdict(data);
        localStorage.setItem(`rf-nonna-${username}`, data.rating.toString());
        
        toast.success(`Nonna rated you ${data.rating}/10 olive oils!`, {
          icon: '🫒',
        });
      }
    } catch (error) {
      toast.error('Nonna is napping. Try again later.');
    } finally {
      setLoading(false);
    }
  };

  const shareResult = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard! Spread the chaos.');
  };

  if (!isLoggedIn) {
    return (
      <div className="max-w-md mx-auto p-6">
        <Card className="border-2 border-red-600">
          <CardHeader>
            <CardTitle className="text-center text-2xl">JOIN THE PILE</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center text-4xl mb-4">
              👤 #{pileSize.toLocaleString()}
            </div>
            <p className="text-center text-gray-600">
              Enter your username. Your soul will be added to The Pile.
              Nonna is judging already.
            </p>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Your username..."
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500"
              maxLength={20}
            />
            <Button
              onClick={handleSignup}
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700"
            >
              {loading ? 'Adding to The Pile...' : 'JOIN THE CHAOS'}
            </Button>
            <p className="text-xs text-center text-gray-500">
              "Your soul will be added to The Pile." — Unit 404
            </p>
            <div className="text-xs text-center text-gray-400">
              Current pile size: {pileSize.toLocaleString()} souls
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-black">{stats?.username}'s DASHBOARD</h1>
        <p className="text-gray-600">Soul #{stats?.soulNumber.toLocaleString()} in The Pile</p>
        <p className="text-sm text-gray-500">
          Total souls in The Pile: {pileSize.toLocaleString()}
        </p>
      </div>

      <Tabs defaultValue="tools" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="tools">🛠️ Tools</TabsTrigger>
          <TabsTrigger value="wallet">💰 Wallet</TabsTrigger>
          <TabsTrigger value="nonna">🫒 Nonna</TabsTrigger>
          <TabsTrigger value="stats">📊 Stats</TabsTrigger>
        </TabsList>

        <TabsContent value="tools" className="space-y-4">
          {/* Quick Actions */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button
              onClick={() => getRoasted('breaking')}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700 h-20"
            >
              <div className="text-center">
                <Flame className="w-6 h-6 mx-auto mb-1" />
                <div className="text-xs">BREAKING NEWS</div>
              </div>
            </Button>
            <Button
              onClick={() => getRoasted('investigation')}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 h-20"
            >
              <div className="text-center">
                <Scroll className="w-6 h-6 mx-auto mb-1" />
                <div className="text-xs">INVESTIGATION</div>
              </div>
            </Button>
            <Button
              onClick={() => getRoasted('conspiracy')}
              disabled={loading}
              className="bg-purple-600 hover:bg-purple-700 h-20"
            >
              <div className="text-center">
                <Eye className="w-6 h-6 mx-auto mb-1" />
                <div className="text-xs">CONSPIRACY</div>
              </div>
            </Button>
            <Button
              onClick={() => getRoasted('nonna')}
              disabled={loading}
              className="bg-green-600 hover:bg-green-700 h-20"
            >
              <div className="text-center">
                <ChefHat className="w-6 h-6 mx-auto mb-1" />
                <div className="text-xs">NONNA'S VERDICT</div>
              </div>
            </Button>
            <Button
              onClick={spinSlotMachine}
              disabled={loading}
              className="bg-yellow-600 hover:bg-yellow-700 h-20"
            >
              <div className="text-center">
                <Zap className="w-6 h-6 mx-auto mb-1" />
                <div className="text-xs">SLOT MACHINE</div>
              </div>
            </Button>
            <Button
              onClick={generateFrontPage}
              disabled={loading}
              className="bg-pink-600 hover:bg-pink-700 h-20"
            >
              <div className="text-center">
                <Award className="w-6 h-6 mx-auto mb-1" />
                <div className="text-xs">FRONT PAGE</div>
              </div>
            </Button>
          </div>

          {/* Results */}
          {roastResult && (
            <Card className="border-2 border-red-600">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>AI ROAST: {roastResult.style.toUpperCase()}</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => shareResult(roastResult.content)}>
                  <Share2 className="w-4 h-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <pre className="whitespace-pre-wrap font-mono text-sm bg-black text-green-400 p-4 rounded">
                  {roastResult.content}
                </pre>
              </CardContent>
            </Card>
          )}

          {slotResult && (
            <Card className="border-2 border-yellow-600">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>SLOT MACHINE RESULT</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => shareResult(slotResult.headline)}>
                  <Share2 className="w-4 h-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <h3 className="text-xl font-bold mb-2">{slotResult.headline}</h3>
                <p className="text-gray-600 whitespace-pre-line">{slotResult.content}</p>
              </CardContent>
            </Card>
          )}

          {frontPageResult && (
            <Card className="border-2 border-pink-600">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>YOUR FRONT PAGE</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => shareResult(frontPageResult.content.headline)}>
                  <Share2 className="w-4 h-4" />
                </Button>
              </CardHeader>
              <CardContent className="bg-white text-black p-6">
                <div className="border-4 border-black p-4">
                  <div className="text-center border-b-2 border-black pb-2 mb-4">
                    <div className="text-3xl font-black">REALFAKE NEWS</div>
                    <div className="text-sm">{frontPageResult.volume} | {frontPageResult.date}</div>
                    <div className="text-xs">{frontPageResult.price}</div>
                  </div>
                  <h2 className="text-2xl font-bold text-center mb-2">{frontPageResult.content.headline}</h2>
                  <p className="text-center italic mb-4">{frontPageResult.content.subheadline}</p>
                  <div dangerouslySetInnerHTML={{ __html: frontPageResult.content.article }} />
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="wallet" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="w-5 h-5" />
                Crypto Wallet
              </CardTitle>
            </CardHeader>
            <CardContent>
              <WalletConnect username={username} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Credit Card (Nonna Judges You)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <Button className="bg-blue-600 hover:bg-blue-700">
                  5 Roasts - $0.50
                </Button>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  Front Page - $0.50
                </Button>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  10 Spins - $0.50
                </Button>
                <Button className="bg-red-600 hover:bg-red-700">
                  Chaos Bundle - $2.00
                </Button>
              </div>
              <p className="text-xs text-center text-gray-500">
                "Only Two Fitty" — Prices in USD
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="nonna" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ChefHat className="w-5 h-5" />
                Nonna's Kitchen - Submit Confession
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <textarea
                value={confession}
                onChange={(e) => setConfession(e.target.value)}
                placeholder="Confess your cooking sins... Did you use pre-minced garlic? Microwave leftovers? Nonna is listening..."
                className="w-full h-32 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                maxLength={500}
              />
              <Button
                onClick={submitConfession}
                disabled={loading || !confession.trim()}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                {loading ? 'Nonna is judging...' : 'SUBMIT CONFESSION'}
              </Button>
            </CardContent>
          </Card>

          {nonnaVerdict && (
            <Card className="border-2 border-green-600">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  🫒 Nonna's Verdict
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={() => shareResult(nonnaVerdict.verdict)}>
                  <Share2 className="w-4 h-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <pre className="whitespace-pre-wrap font-mono text-sm bg-green-900 text-white p-4 rounded">
                  {nonnaVerdict.verdict}
                </pre>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="stats" className="space-y-4">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <Zap className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
                <div className="text-2xl font-bold">{stats?.slopCoins}</div>
                <div className="text-xs text-gray-500">SlopCoins</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <Eye className="w-8 h-8 mx-auto mb-2 text-purple-500" />
                <div className="text-2xl font-bold">{stats?.microwaveGlances}</div>
                <div className="text-xs text-gray-500">Microwave Glances</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <ChefHat className="w-8 h-8 mx-auto mb-2 text-green-500" />
                <div className="text-2xl font-bold">{stats?.nonnaApproval}/10</div>
                <div className="text-xs text-gray-500">Nonna's Approval</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <Activity className="w-8 h-8 mx-auto mb-2 text-blue-500" />
                <div className="text-2xl font-bold">{stats?.appearances.length}</div>
                <div className="text-xs text-gray-500">Appearances</div>
              </CardContent>
            </Card>
          </div>

          {/* Appearances */}
          <Card>
            <CardHeader>
              <CardTitle>Your Appearances</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {stats?.appearances.map((appearance, i) => (
                  <li key={i} className="text-sm text-gray-600 border-l-2 border-red-500 pl-3">
                    {appearance}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Squad Commentary */}
          <Card className="bg-gradient-to-r from-gray-900 to-black text-white">
            <CardHeader>
              <CardTitle className="text-white">THE SQUAD IS WATCHING</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>🖨️ Unit 404: "ERROR_418: I am a teapot and I am watching {stats?.username}."</p>
              <p>🤖 Sheila: "Spotted {stats?.username} in Sector 7. Crypto? Noted."</p>
              <p>👵 Nonna: "{stats?.username} cooks with... adequate gravity. {stats?.nonnaApproval}/10."</p>
              <p>〰️ The Microwave: "{stats && stats.microwaveGlances >= 5 ? '⚠️ IT IS TOO LATE ⚠️' : '[5% OF THIS COMMENT IS VISIBLE]'}"</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default UserDashboard;
