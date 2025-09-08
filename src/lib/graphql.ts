import { GraphQLClient } from 'graphql-request';
import { toCAIP10 } from './chain';

// Types for Doma subgraph responses
export interface DomainName {
  id: string;
  name: string;
  tokenId: string;
  ownedBy: string;
  registeredAt: string;
  expiresAt: string;
  resolver: string;
  owner: {
    id: string;
  };
}

export interface DomainListing {
  id: string;
  orderId: string;
  price: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  orderbook: string;
  token: {
    id: string;
    tokenId: string;
    name: string;
    tld: string;
    owner: {
      id: string;
    };
  };
  seller: {
    id: string;
  };
}

export interface DomainTransaction {
  id: string;
  type: string;
  from: string;
  to: string;
  timestamp: string;
  txHash: string;
  blockNumber: string;
  token: {
    id: string;
    tokenId: string;
    name: string;
    tld: string;
  };
  listing?: {
    id: string;
    orderId: string;
    price: string;
  };
}

// GraphQL client setup
const graphqlEndpoint = import.meta.env.VITE_DOMA_GRAPHQL_URL;

if (!graphqlEndpoint) {
  console.warn('VITE_DOMA_GRAPHQL_URL not set, GraphQL queries will fail');
}

const client = new GraphQLClient(graphqlEndpoint || '', {
  headers: {
    'Content-Type': 'application/json',
  },
});

// GraphQL queries for Doma subgraph
// Portfolio data - fetch domain names owned by user
const GET_PORTFOLIO_DATA = `
  query GetPortfolioData($ownedBy: [String!]!) {
    names(where: { ownedBy_in: $ownedBy }) {
      id
      name
      tokenId
      ownedBy
      registeredAt
      expiresAt
      resolver
      owner {
        id
      }
    }
  }
`;

// Market listings - fetch active domain listings
const GET_MARKET_LISTINGS = `
  query GetMarketListings($take: Int!, $tlds: [String!], $createdSince: String) {
    listings(
      first: $take
      where: {
        status: "ACTIVE"
        tld_in: $tlds
        createdAt_gte: $createdSince
      }
      orderBy: createdAt
      orderDirection: desc
    ) {
      id
      orderId
      price
      status
      createdAt
      updatedAt
      orderbook
      token {
        id
        tokenId
        name
        tld
        owner {
          id
        }
      }
      seller {
        id
      }
    }
  }
`;

// User activities - fetch user's domain transactions
const GET_USER_ACTIVITIES = `
  query GetUserActivities($userAddress: String!, $first: Int!, $skip: Int!) {
    transactions(
      where: { 
        or: [
          { from: $userAddress }
          { to: $userAddress }
        ]
      }
      first: $first
      skip: $skip
      orderBy: timestamp
      orderDirection: desc
    ) {
      id
      type
      from
      to
      timestamp
      txHash
      blockNumber
      token {
        id
        tokenId
        name
        tld
      }
      listing {
        id
        orderId
        price
      }
    }
  }
`;

// API functions
export const fetchPortfolioData = async (ownerCAIP10: string): Promise<{ names: DomainName[] }> => {
  if (!graphqlEndpoint) {
    throw new Error('GraphQL endpoint not configured');
  }

  try {
    // Use mocks if enabled
    if (import.meta.env.VITE_USE_MOCKS === 'true') {
      const { mockPortfolioData } = await import('../mocks/doma');
      return mockPortfolioData;
    }

    const data = await client.request(GET_PORTFOLIO_DATA, {
      ownedBy: [ownerCAIP10],
    });
    return data;
  } catch (error) {
    console.error('Error fetching portfolio data:', error);
    // Fallback to empty data instead of throwing
    return { names: [] as DomainName[] };
  }
};

export const fetchMarketListings = async (filters: {
  take?: number;
  tlds?: string[];
  createdSince?: string;
} = {}): Promise<{ listings: DomainListing[] }> => {
  if (!graphqlEndpoint) {
    throw new Error('GraphQL endpoint not configured');
  }

  try {
    // Use mocks if enabled
    if (import.meta.env.VITE_USE_MOCKS === 'true') {
      const { mockMarketListings } = await import('../mocks/doma');
      return mockMarketListings;
    }

    const { take = 50, tlds, createdSince } = filters;
    
    const data = await client.request(GET_MARKET_LISTINGS, {
      take,
      tlds,
      createdSince,
    });
    return data;
  } catch (error) {
    console.error('Error fetching market listings:', error);
    // Fallback to empty data instead of throwing
    return { listings: [] as DomainListing[] };
  }
};

export const fetchUserActivities = async (ownerCAIP10: string, options: {
  first?: number;
  skip?: number;
} = {}): Promise<{ transactions: DomainTransaction[] }> => {
  if (!graphqlEndpoint) {
    throw new Error('GraphQL endpoint not configured');
  }

  try {
    // Use mocks if enabled
    if (import.meta.env.VITE_USE_MOCKS === 'true') {
      const { mockUserActivities } = await import('../mocks/doma');
      return mockUserActivities;
    }

    const { first = 20, skip = 0 } = options;
    
    const data = await client.request(GET_USER_ACTIVITIES, {
      userAddress: ownerCAIP10,
      first,
      skip,
    });
    return data;
  } catch (error) {
    console.error('Error fetching user activities:', error);
    // Fallback to empty data instead of throwing
    return { transactions: [] as DomainTransaction[] };
  }
};

/**
 * Helper function to convert EVM address to CAIP-10 for subgraph queries
 */
export const addressToCAIP10 = (evmAddress: string): string => {
  return toCAIP10(evmAddress);
};

// Helper function to get GraphQL client instance
export const getGraphQLClient = () => client;

// WebSocket connection for live updates
export const createWebSocketConnection = () => {
  const wsUrl = import.meta.env.VITE_DOMA_WS_URL;
  
  if (!wsUrl) {
    console.warn('VITE_DOMA_WS_URL not set, WebSocket connection will not be established');
    return null;
  }

  try {
    const ws = new WebSocket(wsUrl);
    return ws;
  } catch (error) {
    console.error('Error creating WebSocket connection:', error);
    return null;
  }
};