import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useEventsSlice } from "@/store/useEventsSlice";
import { ExternalLink, ArrowUpCircle, ArrowDownCircle, ShoppingCart, X, Bell, Wifi, WifiOff, RefreshCw } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useEffect, useState, useRef, useCallback } from "react";
import { usePollApi, type PollEvent } from "@/lib/poll-api";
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
  const [isPolling, setIsPolling] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const lastEventTimestamp = useRef<number>(0);
  
  const {
    startPolling,
    stopPolling,
    addEventListener,
    isConnected,
    address,
  } = usePollApi();
  
  const recentEvents = liveEvents.slice(0, 20);

  // Poll API event handler
  const handlePollEvents = useCallback((events: PollEvent[]) => {
    if (!address || !events.length) return;
    
    events.forEach(event => {
      // Convert Poll API event to our event format
      const newEvent = {
        id: event.id,
        type: event.type.replace('_', '').replace(/^(.)/, (match) => match.toUpperCase()) as 'ListingCreated' | 'OfferCreated' | 'Purchased' | 'Cancelled',
        txHash: event.transactionHash || '',
        ts: event.timestamp,
        token: {
          tokenId: event.metadata?.tokenId || event.metadata?.domain?.id || '',
          name: event.metadata?.name || event.metadata?.domain?.name || '',
          tld: (event.metadata?.tld || event.metadata?.domain?.tld || '.com') as '.com' | '.xyz' | '.ai' | '.io' | '.org',
          length: event.metadata?.length || event.metadata?.domain?.length || 0
        },
        price: {
          amount: parseFloat(event.metadata?.price || '0'),
          currency: (event.metadata?.currency === 'ETH' ? 'WETH' : event.metadata?.currency || 'USDC') as 'USDC' | 'WETH'
        },
        explorerUrl: getExplorerUrl('tx', event.transactionHash || '')
      };
      
      // Only add if it's newer than our last event
      if (newEvent.ts > lastEventTimestamp.current) {
        pushEvent(newEvent);
        lastEventTimestamp.current = newEvent.ts;
        setLastUpdate(new Date());
      }
    });
  }, [address, pushEvent]);

  // Poll API connection for real-time events
  useEffect(() => {
    if (!isConnected || !address) {
      setIsPolling(false);
      return;
    }

    const startPollingEvents = async () => {
      try {
        // Register event handler
          addEventListener(handlePollEvents);
        
        // Start polling
        await startPolling();
        setIsPolling(true);
        setLastUpdate(new Date());
        
        console.log('Poll API connected for live events');
      } catch (error) {
        console.error('Failed to start Poll API polling:', error);
        setIsPolling(false);
      }
    };

    startPollingEvents();

    return () => {
      stopPolling();
    };
  }, [isConnected, address, handlePollEvents, startPolling, stopPolling, addEventListener]);

  // Manual refresh function
  const handleRefresh = useCallback(async () => {
    if (!address) return;
    
    try {
      setLastUpdate(new Date());
      console.log('Manual refresh triggered');
    } catch (error) {
      console.error('Error during manual refresh:', error);
    }
  }, [address]);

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
              {isConnected ? (
                isPolling ? (
                  <Wifi className="h-4 w-4 text-success" />
                ) : (
                  <WifiOff className="h-4 w-4 text-warning" />
                )
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRefresh}
                className="h-6 px-2"
              >
                <RefreshCw className="h-3 w-3" />
              </Button>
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