import { formatUnits } from 'viem';
import {
  DomainToken,
  Listing,
  Holding,
  Activity,
  ListingsQuery,
  PortfolioQuery,
  ActivitiesQuery,
  ListingsResponseSchema,
  PortfolioResponseSchema,
  ActivitiesResponseSchema,
  InternalListing,
  InternalHolding,
  InternalActivity,
  SubgraphError,
  MOCK_FALLBACK_ENABLED,
} from '../types/doma';
import { getExplorerUrl } from './chain';
import { mockListings, mockPortfolio, mockActivities } from '../mocks/doma';

/**
 * Doma Subgraph Client
 * Handles GraphQL queries to Doma Subgraph with fallback to mocks
 */

const SUBGRAPH_URL = import.meta.env.VITE_DOMA_GRAPHQL_URL;
const REQUEST_TIMEOUT = 10000; // 10 seconds
// Injected: optional API key config via env
const API_KEY = import.meta.env.VITE_DOMA_API_KEY as string | undefined;
const API_KEY_HEADER = import.meta.env.VITE_DOMA_API_KEY_HEADER_NAME as string | undefined;
const API_KEY_PREFIX = import.meta.env.VITE_DOMA_API_KEY_PREFIX as string | undefined;

class SubgraphClient {
  private baseUrl: string;
  private timeout: number;

  constructor(url: string = SUBGRAPH_URL, timeout: number = REQUEST_TIMEOUT) {
    this.baseUrl = url;
    this.timeout = timeout;
  }

  /**
   * Execute GraphQL query with timeout and error handling
   */
  private async query<T>(query: string, variables?: Record<string, any>): Promise<T> {
    if (MOCK_FALLBACK_ENABLED || !this.baseUrl) {
      throw new SubgraphError(
        'Subgraph not available, using mock fallback',
        'NETWORK_ERROR'
      );
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      // Build headers with optional API key support
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (API_KEY) {
        const headerName = (API_KEY_HEADER && API_KEY_HEADER.trim()) || 'Authorization';
        const value = (API_KEY_PREFIX && API_KEY_PREFIX !== '')
          ? `${API_KEY_PREFIX}${API_KEY}`
          : API_KEY_HEADER
          ? API_KEY
          : `Bearer ${API_KEY}`;
        headers[headerName] = value;
      }

      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ query, variables }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new SubgraphError(
          `HTTP ${response.status}: ${response.statusText}`,
          'NETWORK_ERROR'
        );
      }

      const result = await response.json();

      if (result.errors) {
        throw new SubgraphError(
          `GraphQL errors: ${result.errors.map((e: any) => e.message).join(', ')}`,
          'QUERY_ERROR',
          result.errors
        );
      }

      return result.data;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof SubgraphError) {
        throw error;
      }

      if (error instanceof Error && error.name === 'AbortError') {
        throw new SubgraphError('Request timeout', 'TIMEOUT_ERROR', error);
      }

      throw new SubgraphError(
        'Network request failed',
        'NETWORK_ERROR',
        error
      );
    }
  }

  /**
   * Fetch marketplace listings
   */
  async getListings(params: ListingsQuery): Promise<InternalListing[]> {
    const query = `
      query GetListings(
        $take: Int!
        $skip: Int!
        $tlds: [String!]
        $createdSince: String
        $orderBy: String!
        $orderDirection: String!
      ) {
        listings(
          first: $take
          skip: $skip
          where: {
            status: "ACTIVE"
            token_: { tld_in: $tlds }
            createdAt_gte: $createdSince
          }
          orderBy: $orderBy
          orderDirection: $orderDirection
        ) {
          id
          orderId
          price
          seller
          createdAt
          orderbook
          token {
            tokenId
            name
            tld
            length
          }
        }
      }
    `;

    try {
      const data = await this.query(query, params);
      const validated = ListingsResponseSchema.parse(data);
      return validated.listings.map(this.adaptListing);
    } catch (error) {
      if (error instanceof SubgraphError && error.code === 'NETWORK_ERROR') {
        console.warn('Subgraph unavailable, using mock listings');
        return mockListings.map(this.adaptListing);
      }
      throw error;
    }
  }

  /**
   * Fetch user portfolio
   */
  async getPortfolio(params: PortfolioQuery): Promise<InternalHolding[]> {
    const query = `
      query GetPortfolio(
        $owner: String!
        $take: Int!
        $skip: Int!
      ) {
        names(
          first: $take
          skip: $skip
          where: { owner: $owner }
        ) {
          name
          tokens {
            tokenId
          }
          totalCount
        }
      }
    `;

    try {
      const data = await this.query(query, params);
      const validated = PortfolioResponseSchema.parse(data);
      return validated.names.flatMap(this.adaptHolding);
    } catch (error) {
      if (error instanceof SubgraphError && error.code === 'NETWORK_ERROR') {
        console.warn('Subgraph unavailable, using mock portfolio');
        return mockPortfolio.flatMap(this.adaptHolding);
      }
      throw error;
    }
  }

  /**
   * Fetch user activities
   */
  async getActivities(params: ActivitiesQuery): Promise<InternalActivity[]> {
    const query = `
      query GetActivities(
        $owner: String
        $tokenId: String
        $take: Int!
        $skip: Int!
        $types: [String!]
      ) {
        tokenActivities(
          first: $take
          skip: $skip
          where: {
            owner: $owner
            token_: { tokenId: $tokenId }
            type_in: $types
          }
          orderBy: timestamp
          orderDirection: desc
        ) {
          id
          type
          txHash
          timestamp
          blockNumber
          token {
            tokenId
            name
            tld
            length
          }
          price
          from
          to
        }
      }
    `;

    try {
      const data = await this.query(query, params);
      const validated = ActivitiesResponseSchema.parse(data);
      return validated.tokenActivities.map(this.adaptActivity);
    } catch (error) {
      if (error instanceof SubgraphError && error.code === 'NETWORK_ERROR') {
        console.warn('Subgraph unavailable, using mock activities');
        return mockActivities.map(this.adaptActivity);
      }
      throw error;
    }
  }

  /**
   * Adapt Subgraph listing to internal format
   */
  private adaptListing = (listing: Listing): InternalListing => {
    const priceInEther = parseFloat(formatUnits(BigInt(listing.price), 18));
    
    return {
      id: listing.id,
      tokenId: listing.token.tokenId,
      token: listing.token,
      price: {
        amount: priceInEther,
        currency: 'DOMA', // Assuming DOMA as base currency
      },
      seller: listing.seller,
      createdAt: parseInt(listing.createdAt) * 1000, // Convert to milliseconds
      explorerUrl: getExplorerUrl('tx', listing.id),
      orderbook: listing.orderbook,
    };
  };

  /**
   * Adapt Subgraph holding to internal format
   */
  private adaptHolding = (holding: Holding): InternalHolding[] => {
    return holding.tokens.map((token, index) => ({
      id: `${holding.name}-${index}`,
      tokenId: token.tokenId,
      name: holding.name,
      tld: holding.name.split('.').pop() || '',
      length: holding.name.split('.')[0].length,
      status: 'unlisted' as const, // Default status, can be updated
    }));
  };

  /**
   * Adapt Subgraph activity to internal format
   */
  private adaptActivity = (activity: Activity): InternalActivity => {
    const adapted: InternalActivity = {
      id: activity.id,
      type: activity.type,
      txHash: activity.txHash,
      timestamp: parseInt(activity.timestamp) * 1000, // Convert to milliseconds
      explorerUrl: getExplorerUrl('tx', activity.txHash),
      from: activity.from,
      to: activity.to,
    };

    if (activity.token) {
      adapted.token = activity.token;
    }

    if (activity.price) {
      const priceInEther = parseFloat(formatUnits(BigInt(activity.price), 18));
      adapted.price = {
        amount: priceInEther,
        currency: 'DOMA',
      };
    }

    return adapted;
  };
}

// Export singleton instance
export const subgraphClient = new SubgraphClient();

// Export types for external use
export type {
  InternalListing,
  InternalHolding,
  InternalActivity,
  ListingsQuery,
  PortfolioQuery,
  ActivitiesQuery,
};

// Export error class
export { SubgraphError };