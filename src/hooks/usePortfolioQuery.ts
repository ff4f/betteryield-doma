import { useQuery } from '@tanstack/react-query';
import { fetchPortfolioData, fetchUserActivities } from '@/lib/graphql';
import { computeAllocationByTld, computePnl, buildSnapshots } from '@/lib/pnl';
import { usePortfolioSlice } from '@/store/usePortfolioSlice';
import { useWalletSlice } from '@/store/useWalletSlice';

export const usePortfolioQuery = () => {
  const { setHoldings, setAllocation, setPnL, setSnapshots } = usePortfolioSlice();
  const { address, connected } = useWalletSlice();

  return useQuery({
    queryKey: ['portfolio', address],
    queryFn: async () => {
      // If wallet not connected, return empty data
      if (!connected || !address) {
        return {
          holdings: [],
          activities: [],
          allocation: [],
          pnl: { totalPnL: 0, totalPnLPercentage: 0, realizedPnL: 0, unrealizedPnL: 0 },
          snapshots: []
        };
      }

      try {
        // Fetch real data from Doma Subgraph
        const [portfolioData, activitiesData] = await Promise.all([
          fetchPortfolioData(address),
          fetchUserActivities(address)
        ]);

        // Transform GraphQL data to match existing data structure
        const holdings = (portfolioData as any).user?.positions?.map((position: any) => ({
          id: position.id,
          tokenId: position.token.id,
          symbol: position.token.symbol,
          name: position.token.name,
          amount: parseFloat(position.amount),
          decimals: position.token.decimals,
          market: {
            id: position.market.id,
            name: position.market.name,
            supplyRate: parseFloat(position.market.supplyRate),
            borrowRate: parseFloat(position.market.borrowRate)
          }
        })) || [];

        const activities = (activitiesData as any).transactions?.map((tx: any) => ({
          id: tx.id,
          type: tx.type,
          amount: parseFloat(tx.amount),
          timestamp: parseInt(tx.timestamp),
          txHash: tx.txHash,
          blockNumber: tx.blockNumber,
          token: {
            id: tx.token.id,
            symbol: tx.token.symbol,
            name: tx.token.name,
            decimals: tx.token.decimals
          },
          market: tx.market ? {
            id: tx.market.id,
            name: tx.market.name
          } : null
        })) || [];

        // Compute derived data
        const allocation = computeAllocationByTld(holdings);
        // Use empty price data for now - will be replaced with real market data
        const emptyPrices = {};
        const pnl = computePnl({ activities, holdings, lastPricesByTokenId: emptyPrices });
        const snapshots = buildSnapshots(holdings, emptyPrices, activities);

        // Update store
        setHoldings(holdings);
        setAllocation(allocation);
        setPnL(pnl);
        setSnapshots(snapshots);

        return {
          holdings,
          activities,
          allocation,
          pnl,
          snapshots
        };
      } catch (error) {
        console.error('Error fetching portfolio data:', error);
        throw error;
      }
    },
    enabled: connected && !!address,
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // Refetch every minute for live updates
  });
};