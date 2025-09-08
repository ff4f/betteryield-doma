import { useEffect, useState } from 'react';
import { useAccount, useChainId, useSwitchChain } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { domaTestnet, isDomaTestnet } from '@/lib/chain';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, Wifi, WifiOff } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ChainGateProps {
  children: React.ReactNode;
}

/**
 * ChainGate Component
 * Enforces wallet connection and correct chain (Doma Testnet 97476)
 * Provides auto-switch functionality
 */
export const ChainGate = ({ children }: ChainGateProps) => {
  const { isConnected, address } = useAccount();
  const chainId = useChainId();
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const [showRetry, setShowRetry] = useState(false);

  const isCorrectChain = isDomaTestnet(chainId);
  const canProceed = isConnected && isCorrectChain;

  // Auto-switch to Doma Testnet when connected to wrong chain
  useEffect(() => {
    if (isConnected && !isCorrectChain && !isSwitching) {
      const timer = setTimeout(() => {
        handleSwitchChain();
      }, 2000); // 2 second delay for better UX

      return () => clearTimeout(timer);
    }
  }, [isConnected, isCorrectChain, isSwitching]);

  const handleSwitchChain = async () => {
    try {
      await switchChain({ chainId: domaTestnet.id });
      setShowRetry(false);
    } catch (error) {
      console.error('Failed to switch chain:', error);
      setShowRetry(true);
    }
  };

  // Show children if all conditions are met
  if (canProceed) {
    return <>{children}</>;
  }

  // Wallet not connected
  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md mx-4">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <WifiOff className="w-6 h-6 text-blue-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900">
              Connect Wallet
            </CardTitle>
            <CardDescription className="text-gray-600">
              Connect your wallet to access BetterYield portfolio optimization features
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-center">
              <ConnectButton />
            </div>
            
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Make sure you're connected to <strong>Doma Testnet (Chain ID: 97476)</strong> for full functionality.
              </AlertDescription>
            </Alert>

            <div className="text-center text-sm text-gray-500">
              <p>New to Doma? Visit{' '}
                <a 
                  href="https://start.doma.xyz/" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  start.doma.xyz
                </a>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Wrong chain
  if (!isCorrectChain) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-red-100">
        <Card className="w-full max-w-md mx-4">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-orange-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900">
              Wrong Network
            </CardTitle>
            <CardDescription className="text-gray-600">
              Please switch to Doma Testnet to continue
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-2">
                  <p><strong>Current Chain:</strong> {chainId}</p>
                  <p><strong>Required Chain:</strong> Doma Testnet (97476)</p>
                  <p><strong>Connected Address:</strong> {address?.slice(0, 6)}...{address?.slice(-4)}</p>
                </div>
              </AlertDescription>
            </Alert>

            <div className="space-y-3">
              <Button 
                onClick={handleSwitchChain}
                disabled={isSwitching}
                className="w-full"
                size="lg"
              >
                {isSwitching ? (
                  <>
                    <Wifi className="w-4 h-4 mr-2 animate-spin" />
                    Switching Network...
                  </>
                ) : (
                  <>
                    <Wifi className="w-4 h-4 mr-2" />
                    Switch to Doma Testnet
                  </>
                )}
              </Button>

              {showRetry && (
                <Button 
                  variant="outline" 
                  onClick={handleSwitchChain}
                  className="w-full"
                >
                  Retry Switch
                </Button>
              )}
            </div>

            <div className="text-center text-sm text-gray-500">
              <p>Need help? Check the{' '}
                <a 
                  href="https://docs.doma.xyz" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  Doma documentation
                </a>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Fallback (should not reach here)
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading...</p>
      </div>
    </div>
  );
};

export default ChainGate;