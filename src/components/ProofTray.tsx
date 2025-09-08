import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useEventsSlice } from "@/store/useEventsSlice";
import { useWalletSlice } from "@/store/useWalletSlice";
import { ExternalLink, ArrowUpCircle, ArrowDownCircle, ShoppingCart, X, Bell, Wifi, WifiOff } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useEffect, useState, useRef } from "react";
import { createWebSocketConnection, fetchUserActivities } from "@/lib/graphql";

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

  // WebSocket connection for real-time events
  useEffect(() => {
    if (!connected || !address) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setIsConnected(false);
      return;
    }

    const connectWebSocket = () => {
      try {
        const ws = createWebSocketConnection();
        wsRef.current = ws;

        ws.onopen = () => {
          console.log('WebSocket connected for live events');
          setIsConnected(true);
          setLastUpdate(new Date());
          
          // Subscribe to user-specific events
          ws.send(JSON.stringify({
            type: 'subscribe',
            payload: {
              query: `
                subscription {
                  transactionAdded(where: { user: "${address.toLowerCase()}" }) {
                    id
                    hash
                    type
                    timestamp
                    user {
                      id
                    }
                    domain {
                      id
                      name
                      tld
                      length
                    }
                    price
                    currency
                  }
                }
              `
            }
          }));
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'data' && data.payload?.data?.transactionAdded) {
              const tx = data.payload.data.transactionAdded;
              
              // Convert to our event format
              const newEvent = {
                id: tx.id,
                type: tx.type as 'ListingCreated' | 'OfferCreated' | 'Purchased' | 'Cancelled',
                txHash: tx.hash,
                ts: parseInt(tx.timestamp) * 1000,
                token: {
                   tokenId: tx.domain.id,
                   name: tx.domain.name,
                   tld: tx.domain.tld as '.com' | '.xyz' | '.ai' | '.io' | '.org',
                   length: tx.domain.length
                 },
                price: {
                   amount: parseFloat(tx.price),
                   currency: tx.currency === 'ETH' ? 'WETH' : tx.currency as 'USDC' | 'WETH'
                 },
                explorerUrl: `https://explorer-testnet.doma.xyz/tx/${tx.hash}`
              };
              
              // Only add if it's newer than our last event
              if (newEvent.ts > lastEventTimestamp.current) {
                pushEvent(newEvent);
                lastEventTimestamp.current = newEvent.ts;
                setLastUpdate(new Date());
              }
            }
          } catch (err) {
            console.error('Error parsing WebSocket message:', err);
          }
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          setIsConnected(false);
        };

        ws.onclose = () => {
          console.log('WebSocket disconnected');
          setIsConnected(false);
          
          // Attempt to reconnect after 5 seconds
          setTimeout(() => {
            if (connected && address) {
              connectWebSocket();
            }
          }, 5000);
        };
      } catch (error) {
        console.error('Failed to create WebSocket connection:', error);
        setIsConnected(false);
      }
    };

    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connected, address, pushEvent]);

  // Polling fallback for when WebSocket is not available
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
         const activities = await fetchUserActivities(address);
         
         // Filter for new activities since last update
         const newActivities = (activities as any[]).filter(activity => 
           activity.ts > lastEventTimestamp.current
         );
        
        if (newActivities.length > 0) {
          newActivities.forEach(activity => {
            const event = {
              id: activity.id,
              type: activity.type,
              txHash: activity.txHash,
              ts: activity.ts,
              token: activity.token,
              price: activity.price,
              explorerUrl: activity.explorerUrl
            };
            pushEvent(event);
          });
          
          lastEventTimestamp.current = Math.max(...newActivities.map(a => a.ts));
          setLastUpdate(new Date());
        }
      } catch (error) {
        console.error('Error polling for updates:', error);
      }
    };

    // Poll every 10 seconds
    pollingRef.current = setInterval(pollForUpdates, 10000);
    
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