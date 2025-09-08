import { useQuery } from '@tanstack/react-query';
import { fetchUserActivities } from '@/lib/graphql';
import { useWalletSlice } from '@/store/useWalletSlice';
import { useEventsSlice } from '@/store/useEventsSlice';
import type { Activity } from '@/types/basic';

export const useActivitiesQuery = () => {
  const { liveEvents } = useEventsSlice();
  const { address, connected } = useWalletSlice();

  return useQuery({
    queryKey: ['activities', address, liveEvents.length],
    queryFn: async (): Promise<Activity[]> => {
      try {
        let activities: Activity[] = [];

        // Fetch real activities if wallet is connected
        if (connected && address) {
          const activitiesData = await fetchUserActivities(address, { first: 100 });
          const transactions = (activitiesData as any).transactions || [];
          
          activities = transactions.map((tx: any) => ({
            id: tx.id,
            type: tx.type === 'supply' ? 'ListingCreated' : 
                  tx.type === 'borrow' ? 'OfferCreated' : 
                  tx.type === 'withdraw' ? 'Cancelled' : 'Purchased' as any,
            txHash: tx.txHash,
            ts: parseInt(tx.timestamp) * 1000, // Convert to milliseconds
            token: {
              tokenId: tx.token.id,
              name: tx.token.name,
              tld: tx.token.symbol?.toLowerCase().includes('com') ? '.com' : 
                   tx.token.symbol?.toLowerCase().includes('ai') ? '.ai' : 
                   tx.token.symbol?.toLowerCase().includes('xyz') ? '.xyz' : 
                   tx.token.symbol?.toLowerCase().includes('io') ? '.io' : '.org' as any,
              length: tx.token.name.length
            },
            price: {
              amount: parseFloat(tx.amount) || 0,
              currency: 'USDC' as const
            },
            explorerUrl: `${import.meta.env.VITE_DOMA_EXPLORER_BASE}/tx/${tx.txHash}`
          }));
        }

        // Merge real activities with live events
        const allActivities = [...liveEvents, ...activities];
        
        // Remove duplicates based on txHash
        const uniqueActivities = allActivities.filter((activity, index, self) => 
          index === self.findIndex(a => a.txHash === activity.txHash)
        );
        
        // Sort by timestamp (newest first)
        return uniqueActivities.sort((a, b) => b.ts - a.ts);
      } catch (error) {
        console.error('Error fetching activities:', error);
      
      // Return only live events if GraphQL fails
      const allActivities = [...liveEvents];
        return allActivities.sort((a, b) => b.ts - a.ts);
      }
    },
    enabled: true, // Always enabled to show at least mock data
    staleTime: 5000, // 5 seconds
    refetchInterval: 15000, // Refetch every 15 seconds for live updates
  });
};