import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useEventsSlice } from "@/store/useEventsSlice";
import { useWalletSlice } from "@/store/useWalletSlice";
import { ExternalLink, ArrowUpCircle, ArrowDownCircle, ShoppingCart, X, Bell, Wifi, WifiOff, RefreshCw } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useEffect, useState, useRef, useCallback } from "react";
import { pollClient, type PollEvent } from "@/lib/poll";
import { subgraphClient } from "@/lib/subgraph";
import { getExplorerUrl } from "@/lib/chain";

interface ProofTrayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const getActivityIcon = (type: string) => {
  switch (type) {
    case "ListingCreated": return <ArrowUpCircle className="h-4 w-4 text-warning" />;
    case "OfferCreated": return <ArrowDownCircle className="h-4 w-4 text-primary" />;
    case "Purchased": return <ShoppingCart className="h-4 w-4 text-success" />;
    case "Cancelled": return <X className="h-4 w-4 text-destructive" />;
    default: return <ArrowUpCircle className="h-4 w-4" />;
  }
};

export const ProofTray = ({ open, onOpenChange }: ProofTrayProps) => {
  const { liveEvents, markAllRead, pushEvent } = useEventsSlice();
  const { address, connected } = useWalletSlice();
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const lastEventTimestamp = useRef<number>(0);
  
  const recentEvents = liveEvents.slice(0, 20);

  // Poll API event handler
  const handlePollEvent = useCallback((event: PollEvent) => {
    if (!address) return;
    
    // Convert Poll API event to our event format
    const newEvent = {
      id: event.id,
      type: event.type.replace('_', '').replace(/^(.)/, (match) => match.toUpperCase()) as 'ListingCreated' | 'OfferCreated' | 'Purchased' | 'Cancelled',
      txHash: event.txHash,
      ts: event.timestamp,
      token: {
        tokenId: event.data.tokenId || event.data.domain?.id || '',
        name: event.data.name || event.data.domain?.name || '',
        tld: (event.data.tld || event.data.domain?.tld || '.com') as '.com' | '.xyz' | '.ai' | '.io' | '.org',
        length: event.data.length || event.data.domain?.length || 0
      },
      price: {
        amount: parseFloat(event.data.price || '0'),
        currency: (event.data.currency === 'ETH' ? 'WETH' : event.data.currency || 'USDC') as 'USDC' | 'WETH'
      },
      explorerUrl: getExplorerUrl('tx', event.txHash)
    };
    
    // Only add if it's newer than our last event
    if (newEvent.ts > lastEventTimestamp.current) {
      pushEvent(newEvent);
      lastEventTimestamp.current = newEvent.ts;
      setLastUpdate(new Date());
    }
  }, [address, pushEvent]);

  // Poll API connection for real-time events
  useEffect(() => {
    if (!connected || !address) {
      setIsConnected(false);
      return;
    }

    const handlerId = `proof_tray_${address}`;
    
    const startPolling = async () => {
      try {
        // Register event handler
        pollClient.onEvent(handlerId, handlePollEvent);
        
        // Start polling
        await pollClient.startPolling();
        setIsConnected(true);
        setLastUpdate(new Date());
        
        console.log('Poll API connected for live events');
      } catch (error) {
        console.error('Failed to start Poll API polling:', error);
        setIsConnected(false);
      }
    };

    startPolling();

    return () => {
      pollClient.offEvent(handlerId);
    };
  }, [connected, address, handlePollEvent]);

  // Subgraph fallback for when Poll API is not available
  useEffect(() => {
    if (!connected || !address || isConnected) {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      return;
    }

    const pollForUpdates = async () => {
      try {
        const activities = await subgraphClient.getActivities({
          owner: address.toLowerCase(),
          take: 20,
          skip: 0,
          types: ['ListingCreated', 'OfferCreated', 'Purchased', 'Cancelled']
        });
        
        // Filter for new activities since last update
        const newActivities = activities.filter(activity => 
          activity.timestamp > lastEventTimestamp.current
        );
       
        if (newActivities.length > 0) {
           newActivities.forEach(activity => {
             const event = {
               id: activity.id,
               type: activity.type as 'ListingCreated' | 'OfferCreated' | 'Purchased' | 'Cancelled',
               txHash: activity.txHash,
               ts: activity.timestamp,
               token: {
                  tokenId: activity.token?.tokenId || '',
                  name: activity.token?.name || '',
                  tld: (activity.token?.tld || '.com') as '.com' | '.xyz' | '.ai' | '.io' | '.org',
                  length: activity.token?.length || 0
                },
               price: {
                  amount: activity.price?.amount || 0,
                  currency: (activity.price?.currency === 'DOMA' ? 'WETH' : activity.price?.currency || 'USDC') as 'USDC' | 'WETH'
                },
               explorerUrl: getExplorerUrl('tx', activity.txHash)
             };
             pushEvent(event);
           });
          
          lastEventTimestamp.current = Math.max(...newActivities.map(a => a.timestamp));
          setLastUpdate(new Date());
        }
      } catch (error) {
        console.error('Error polling for updates:', error);
      }
    };

    // Poll every 15 seconds as fallback
    pollingRef.current = setInterval(pollForUpdates, 15000);
    
    // Initial poll
    pollForUpdates();

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [connected, address, isConnected, pushEvent]);

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      markAllRead();
    }
    onOpenChange(isOpen);
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="right" className="w-96">
        <SheetHeader>
          <SheetTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              Live Events
              {connected ? (
                isConnected ? (
                  <Wifi className="h-4 w-4 text-success" />
                ) : (
                  <WifiOff className="h-4 w-4 text-warning" />
                )
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="demo">{recentEvents.length} recent</Badge>
              {lastUpdate && (
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(lastUpdate, { addSuffix: true })}
                </span>
              )}
            </div>
          </SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-2">
          {recentEvents.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <div className="h-12 w-12 rounded-full bg-muted/20 flex items-center justify-center mx-auto mb-2">
                <Bell className="h-6 w-6" />
              </div>
              <p>No recent events</p>
              <p className="text-xs">New activities will appear here</p>
            </div>
          ) : (
            recentEvents.map((event) => (
              <div
                key={event.id}
                className="flex items-start gap-3 p-3 rounded-lg bg-card border border-border hover:bg-accent/50 transition-colors"
              >
                <div className="mt-0.5">
                  {getActivityIcon(event.type)}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm truncate">
                      {event.token.name}.{event.token.tld}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {event.type.replace(/([A-Z])/g, ' $1').trim()}
                    </Badge>
                  </div>
                  
                  {event.price && (
                    <p className="text-xs text-muted-foreground mb-1">
                      {event.price.amount.toLocaleString()} {event.price.currency}
                    </p>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(event.ts), { addSuffix: true })}
                    </span>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-xs"
                      onClick={() => window.open(event.explorerUrl, '_blank')}
                    >
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};