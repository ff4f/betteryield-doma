import { useQuery } from '@tanstack/react-query';
import type { Offer } from '@/types/basic';

export const useOffersQuery = () => {
  return useQuery({
    queryKey: ['offers'],
    queryFn: async (): Promise<Offer[]> => {
      // TODO: Replace with actual GraphQL API call
      throw new Error('Offers API not implemented yet');
    },
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // 1 minute
    enabled: false, // Disable until API is implemented
  });
};