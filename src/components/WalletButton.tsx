import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useWalletSlice } from "@/store/useWalletSlice";
import { Wallet, LogOut, Loader2 } from "lucide-react";

export const WalletButton = () => {
  const { connected, address, connect, disconnect } = useWalletSlice();
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      await connect();
    } catch (error) {
      console.error('Failed to connect:', error);
      // You could add toast notification here
    } finally {
      setIsConnecting(false);
    }
  };

  if (connected && address) {
    const shortAddress = `${address.slice(0, 6)}...${address.slice(-4)}`;
    return (
      <Button 
        variant="wallet" 
        onClick={disconnect}
        className="gap-2"
      >
        <Wallet className="h-4 w-4" />
        {shortAddress}
        <LogOut className="h-3 w-3 opacity-70" />
      </Button>
    );
  }

  return (
    <Button 
      variant="hero" 
      onClick={handleConnect}
      disabled={isConnecting}
      className="gap-2"
    >
      {isConnecting ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Wallet className="h-4 w-4" />
      )}
      {isConnecting ? 'Connecting...' : 'Connect Wallet'}
    </Button>
  );
};