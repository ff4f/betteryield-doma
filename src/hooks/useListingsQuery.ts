import { useQuery } from '@tanstack/react-query';
import { fetchMarketListings } from '@/lib/graphql';
import { useMarketSlice } from '@/store/useMarketSlice';
import type { Listing } from '@/types/basic';

export const useListingsQuery = () => {
  const { filters, pagination } = useMarketSlice();

  return useQuery({
    queryKey: ['listings', filters, pagination],
    queryFn: async (): Promise<{ data: Listing[]; total: number }> => {
      try {
        // Fetch real data from Doma Subgraph
        const marketData = await fetchMarketListings({
          first: pagination.pageSize,
          skip: (pagination.page - 1) * pagination.pageSize,
          orderBy: 'totalValueLocked',
          orderDirection: 'desc'
        });

        // Transform GraphQL data to match existing Listing structure
         const markets = (marketData as any).markets || [];
         let listings: Listing[] = markets.map((market: any) => ({
           id: market.id,
           tokenId: market.token.id,
           token: {
             tokenId: market.token.id,
             name: market.token.name,
             tld: market.token.symbol?.toLowerCase().includes('com') ? '.com' : 
                  market.token.symbol?.toLowerCase().includes('ai') ? '.ai' : 
                  market.token.symbol?.toLowerCase().includes('xyz') ? '.xyz' : 
                  market.token.symbol?.toLowerCase().includes('io') ? '.io' : '.org' as any,
             length: market.token.name.length
           },
           price: {
             amount: parseFloat(market.totalValueLocked) || 0,
             currency: 'USDC' as const
           },
           seller: market.id, // Use market ID as seller for now
           createdAt: market.createdAt ? parseInt(market.createdAt) : Date.now(),
           explorerUrl: `${import.meta.env.VITE_DOMA_EXPLORER_BASE}/tx/${market.id}`
         }));

        // Apply client-side filters (since GraphQL might not support all filters)
        if (filters.tlds.length > 0) {
          listings = listings.filter(listing => filters.tlds.includes(listing.token.tld));
        }

        if (filters.keyword) {
           listings = listings.filter(listing => 
             listing.token.name.toLowerCase().includes(filters.keyword.toLowerCase())
           );
         }

        listings = listings.filter(listing => 
          listing.token.length >= filters.length[0] && 
          listing.token.length <= filters.length[1]
        );

        listings = listings.filter(listing => 
          listing.price.amount >= filters.price[0] && 
          listing.price.amount <= filters.price[1]
        );

        return {
          data: listings,
          total: listings.length
        };
      } catch (error) {
        console.error('Error fetching market listings:', error);
        throw error;
      }
    },
    staleTime: 10000, // 10 seconds
    refetchInterval: 30000, // Refetch every 30 seconds for live market data
  });
};