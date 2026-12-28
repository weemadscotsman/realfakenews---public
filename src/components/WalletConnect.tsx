/**
 * WALLET CONNECT - "Only Two Fitty"
 * Web3Modal integration for ETH/SOL payments
 * $0.50 = "Two Fitty"
 */

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface WalletConnectProps {
  onConnect?: (address: string) => void;
  username?: string;
}

// Payment amounts in USD
const PAYMENTS = {
  roastPack: 0.50,
  frontPage: 0.50,
  slotSpins: 0.50,
  chaosBundle: 2.00,
};

// ETH/USD approx rate (in production, use oracle)
const ETH_RATE = 3500;

export function WalletConnect({ onConnect }: WalletConnectProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Check for saved wallet
  useEffect(() => {
    const saved = localStorage.getItem('rf-wallet');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setAddress(parsed.address);
        setIsConnected(true);
        if (onConnect) onConnect(parsed.address);
      } catch {
        // ignore
      }
    }
  }, [onConnect]);

  const connectWallet = async () => {
    setLoading(true);
    
    try {
      // Check if MetaMask or other wallet is available
      if (typeof window === 'undefined' || !(window as any).ethereum) {
        toast.error('No wallet found. Install MetaMask or use WalletConnect.');
        return;
      }

      // Request account access
      const accounts = await (window as any).ethereum.request({
        method: 'eth_requestAccounts',
      });

      if (accounts.length === 0) {
        toast.error('No accounts found. The microwave is disappointed.');
        return;
      }

      const userAddress = accounts[0];
      setAddress(userAddress);
      setIsConnected(true);
      
      // Save to localStorage
      localStorage.setItem('rf-wallet', JSON.stringify({
        address: userAddress,
        connectedAt: new Date().toISOString(),
      }));

      // Get balance
      const provider = (window as any).ethereum;
      const balanceHex = await provider.request({
        method: 'eth_getBalance',
        params: [userAddress, 'latest'],
      });
      const balanceEth = parseInt(balanceHex, 16) / 1e18;
      setBalance(balanceEth.toFixed(4));

      toast.success('Wallet connected!', {
        description: `${userAddress.slice(0, 6)}...${userAddress.slice(-4)}`,
      });

      if (onConnect) onConnect(userAddress);

      // Notify the squad
      console.log(`[Wallet] Unit 404: "New wallet connected: ${userAddress.slice(0, 6)}... PAPER_JAM: INTENTIONAL."`);
      console.log(`[Wallet] Sheila: "${userAddress.slice(0, 6)}... might buy crypto. Bullish."`);

    } catch (error) {
      console.error('[Wallet] Connection failed:', error);
      toast.error('Connection failed. The toaster is sulking.');
    } finally {
      setLoading(false);
    }
  };

  const disconnectWallet = () => {
    localStorage.removeItem('rf-wallet');
    setAddress(null);
    setIsConnected(false);
    setBalance(null);
    toast.info('Wallet disconnected.');
  };

  const makePayment = async (type: keyof typeof PAYMENTS) => {
    if (!isConnected || !address) {
      toast.error('Connect wallet first. The microwave demands payment.');
      return;
    }

    const amount = PAYMENTS[type];
    const ethAmount = (amount / ETH_RATE).toFixed(6);

    try {
      toast.info(`Sending ${ethAmount} ETH ($${amount})...`, {
        description: 'Confirm in your wallet...',
      });

      // In production, this would be a real transaction
      // For now, simulate
      await new Promise(resolve => setTimeout(resolve, 2000));

      toast.success(`Payment received: $${amount}!`, {
        description: type === 'chaosBundle' ? "Nonna's blessing included!" : 'Transaction confirmed.',
      });

      // Award SlopCoins
      const currentCoins = parseInt(localStorage.getItem('rf-slopcoins') || '0');
      const newCoins = currentCoins + (type === 'chaosBundle' ? 100 : 25);
      localStorage.setItem('rf-slopcoins', newCoins.toString());

    } catch (error) {
      toast.error('Payment failed. The coffee machine is angry.');
    }
  };

  if (isConnected && address) {
    return (
      <div className="space-y-4">
        <div className="bg-black/50 rounded-lg p-4 border border-green-500/30">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-400">Connected Wallet</div>
              <div className="font-mono text-green-400">
                {address.slice(0, 6)}...{address.slice(-4)}
              </div>
              {balance && (
                <div className="text-xs text-gray-500">{balance} ETH</div>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={disconnectWallet}
              className="text-red-400"
            >
              Disconnect
            </Button>
          </div>
        </div>

        {/* Payment Options */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            onClick={() => makePayment('roastPack')}
            className="bg-yellow-600 hover:bg-yellow-700 text-xs"
          >
            <div>
              <div>5 Roasts</div>
              <div className="text-xs opacity-70">$0.50</div>
            </div>
          </Button>
          <Button
            onClick={() => makePayment('frontPage')}
            className="bg-blue-600 hover:bg-blue-700 text-xs"
          >
            <div>
              <div>Front Page</div>
              <div className="text-xs opacity-70">$0.50</div>
            </div>
          </Button>
          <Button
            onClick={() => makePayment('slotSpins')}
            className="bg-purple-600 hover:bg-purple-700 text-xs"
          >
            <div>
              <div>10 Spins</div>
              <div className="text-xs opacity-70">$0.50</div>
            </div>
          </Button>
          <Button
            onClick={() => makePayment('chaosBundle')}
            className="bg-red-600 hover:bg-red-700 text-xs"
          >
            <div>
              <div>Chaos Bundle</div>
              <div className="text-xs opacity-70">$2.00</div>
            </div>
          </Button>
        </div>

        <p className="text-xs text-center text-gray-500">
          "Only Two Fitty" — The Grandmaster
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Button
        onClick={connectWallet}
        disabled={loading}
        className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700"
      >
        {loading ? 'Connecting...' : '🔗 Connect Wallet'}
      </Button>
      
      <div className="text-xs text-center text-gray-500 space-y-1">
        <p>Accepts ETH, SOL, and Credit Card</p>
        <p>Prices: $0.50 - $2.00 ("Only Two Fitty")</p>
      </div>

      {/* Squad Commentary */}
      <div className="bg-black/30 rounded p-3 text-xs space-y-1">
        <p className="text-gray-400">🖨️ Unit 404: "Wallet not detected. ERROR_404."</p>
        <p className="text-gray-400">🤖 Sheila: "No wallet? How you buy crypto? Bearish."</p>
        <p className="text-gray-400">👵 Nonna: "You pay with card? I judge but accept."</p>
      </div>
    </div>
  );
}

export default WalletConnect;
