import { GraphQLClient } from 'graphql-request';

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

// GraphQL queries
const GET_PORTFOLIO_DATA = `
  query GetPortfolioData($userAddress: String!) {
    user(id: $userAddress) {
      id
      totalValueLocked
      positions {
        id
        amount
        token {
          id
          symbol
          name
          decimals
        }
        market {
          id
          name
          totalSupply
          totalBorrow
          supplyRate
          borrowRate
        }
      }
      transactions {
        id
        type
        amount
        timestamp
        txHash
        token {
          id
          symbol
          name
        }
      }
    }
  }
`;

const GET_MARKET_LISTINGS = `
  query GetMarketListings($first: Int!, $skip: Int!, $orderBy: String, $orderDirection: String) {
    markets(first: $first, skip: $skip, orderBy: $orderBy, orderDirection: $orderDirection) {
      id
      name
      token {
        id
        symbol
        name
        decimals
      }
      totalSupply
      totalBorrow
      supplyRate
      borrowRate
      utilizationRate
      totalValueLocked
      createdAt
      updatedAt
    }
  }
`;

const GET_USER_ACTIVITIES = `
  query GetUserActivities($userAddress: String!, $first: Int!, $skip: Int!) {
    transactions(where: { user: $userAddress }, first: $first, skip: $skip, orderBy: "timestamp", orderDirection: "desc") {
      id
      type
      amount
      timestamp
      txHash
      blockNumber
      token {
        id
        symbol
        name
        decimals
      }
      market {
        id
        name
      }
      user {
        id
      }
    }
  }
`;

// API functions
export const fetchPortfolioData = async (address: string) => {
  if (!graphqlEndpoint) {
    throw new Error('GraphQL endpoint not configured');
  }

  try {
    const data = await client.request(GET_PORTFOLIO_DATA, {
      userAddress: address.toLowerCase(),
    });
    return data;
  } catch (error) {
    console.error('Error fetching portfolio data:', error);
    throw error;
  }
};

export const fetchMarketListings = async (filters: {
  first?: number;
  skip?: number;
  orderBy?: string;
  orderDirection?: string;
} = {}) => {
  if (!graphqlEndpoint) {
    throw new Error('GraphQL endpoint not configured');
  }

  const { first = 20, skip = 0, orderBy = 'totalValueLocked', orderDirection = 'desc' } = filters;

  try {
    const data = await client.request(GET_MARKET_LISTINGS, {
      first,
      skip,
      orderBy,
      orderDirection,
    });
    return data;
  } catch (error) {
    console.error('Error fetching market listings:', error);
    throw error;
  }
};

export const fetchUserActivities = async (address: string, options: {
  first?: number;
  skip?: number;
} = {}) => {
  if (!graphqlEndpoint) {
    throw new Error('GraphQL endpoint not configured');
  }

  const { first = 50, skip = 0 } = options;

  try {
    const data = await client.request(GET_USER_ACTIVITIES, {
      userAddress: address.toLowerCase(),
      first,
      skip,
    });
    return data;
  } catch (error) {
    console.error('Error fetching user activities:', error);
    throw error;
  }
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