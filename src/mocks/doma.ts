import { Listing, Holding, Activity } from '../types/doma';
import { DomainName, DomainListing, DomainTransaction } from '../lib/graphql';

/**
 * Mock data for Doma Subgraph fallback
 * Used when Subgraph is unavailable or in development mode
 */

export const mockListings: Listing[] = [
  {
    id: '0x1',
    orderId: 'order_1',
    price: '1000000000000000000', // 1 DOMA in Wei
    seller: '0x742d35Cc6634C0532925a3b8D4C9db96C4b5Da5e',
    createdAt: '1704067200', // 2024-01-01
    orderbook: '0xOrderbook1',
    token: {
      tokenId: '1',
      name: 'alice.doma',
      tld: 'doma',
      length: 5,
      owner: '0x742d35Cc6634C0532925a3b8D4C9db96C4b5Da5e',
    },
  },
  {
    id: '0x2',
    orderId: 'order_2',
    price: '2500000000000000000', // 2.5 DOMA in Wei
    seller: '0x8ba1f109551bD432803012645Hac136c30C85bcf',
    createdAt: '1704153600', // 2024-01-02
    orderbook: '0xOrderbook1',
    token: {
      tokenId: '2',
      name: 'bob.doma',
      tld: 'doma',
      length: 3,
      owner: '0x8ba1f109551bD432803012645Hac136c30C85bcf',
    },
  },
  {
    id: '0x3',
    orderId: 'order_3',
    price: '500000000000000000', // 0.5 DOMA in Wei
    seller: '0x9f2d04A4A1256E0de6dd1365c22FFA7be5b4819',
    createdAt: '1704240000', // 2024-01-03
    orderbook: '0xOrderbook1',
    token: {
      tokenId: '3',
      name: 'charlie.doma',
      tld: 'doma',
      length: 7,
      owner: '0x9f2d04A4A1256E0de6dd1365c22FFA7be5b4819',
    },
  },
  {
    id: '0x4',
    orderId: 'order_4',
    price: '10000000000000000000', // 10 DOMA in Wei
    seller: '0xa1b2c3d4e5f6789012345678901234567890abcd',
    createdAt: '1704326400', // 2024-01-04
    orderbook: '0xOrderbook1',
    token: {
      tokenId: '4',
      name: 'web3.doma',
      tld: 'doma',
      length: 4,
      owner: '0xa1b2c3d4e5f6789012345678901234567890abcd',
    },
  },
  {
    id: '0x5',
    orderId: 'order_5',
    price: '750000000000000000', // 0.75 DOMA in Wei
    seller: '0xb2c3d4e5f6789012345678901234567890abcdef',
    createdAt: '1704412800', // 2024-01-05
    orderbook: '0xOrderbook1',
    token: {
      tokenId: '5',
      name: 'defi.doma',
      tld: 'doma',
      length: 4,
      owner: '0xb2c3d4e5f6789012345678901234567890abcdef',
    },
  },
];

export const mockPortfolio: Holding[] = [
  {
    name: 'alice.doma',
    tokens: [{ tokenId: '1' }],
    totalCount: 1,
  },
  {
    name: 'bob.doma',
    tokens: [{ tokenId: '2' }],
    totalCount: 1,
  },
  {
    name: 'myportfolio.doma',
    tokens: [{ tokenId: '6' }],
    totalCount: 1,
  },
  {
    name: 'crypto.doma',
    tokens: [{ tokenId: '7' }],
    totalCount: 1,
  },
  {
    name: 'blockchain.doma',
    tokens: [{ tokenId: '8' }],
    totalCount: 1,
  },
];

// New mock data for GraphQL responses
export const mockPortfolioData = {
  names: [
    {
      id: '1',
      name: 'alice.doma',
      tokenId: '1',
      ownedBy: 'eip155:97476:0x742d35cc6634c0532925a3b8d4c9db96c4b5da5e',
      registeredAt: '1704067200',
      expiresAt: '1735689600',
      resolver: '0x0000000000000000000000000000000000000000',
      owner: {
        id: 'eip155:97476:0x742d35cc6634c0532925a3b8d4c9db96c4b5da5e'
      }
    },
    {
      id: '6',
      name: 'myportfolio.doma',
      tokenId: '6',
      ownedBy: 'eip155:97476:0x742d35cc6634c0532925a3b8d4c9db96c4b5da5e',
      registeredAt: '1704240000',
      expiresAt: '1735776000',
      resolver: '0x0000000000000000000000000000000000000000',
      owner: {
        id: 'eip155:97476:0x742d35cc6634c0532925a3b8d4c9db96c4b5da5e'
      }
    }
  ] as DomainName[]
};

export const mockMarketListings = {
  listings: [
    {
      id: '0x1',
      orderId: 'order_1',
      price: '1000000000000000000',
      status: 'ACTIVE',
      createdAt: '1704067200',
      updatedAt: '1704067200',
      orderbook: '0xOrderbook1',
      token: {
        id: '1',
        tokenId: '1',
        name: 'alice.doma',
        tld: 'doma',
        owner: {
          id: 'eip155:97476:0x742d35cc6634c0532925a3b8d4c9db96c4b5da5e'
        }
      },
      seller: {
        id: 'eip155:97476:0x742d35cc6634c0532925a3b8d4c9db96c4b5da5e'
      }
    },
    {
      id: '0x2',
      orderId: 'order_2',
      price: '2500000000000000000',
      status: 'ACTIVE',
      createdAt: '1704153600',
      updatedAt: '1704153600',
      orderbook: '0xOrderbook1',
      token: {
        id: '2',
        tokenId: '2',
        name: 'bob.doma',
        tld: 'doma',
        owner: {
          id: 'eip155:97476:0x8ba1f109551bd432803012645hac136c30c85bcf'
        }
      },
      seller: {
        id: 'eip155:97476:0x8ba1f109551bd432803012645hac136c30c85bcf'
      }
    }
  ] as DomainListing[]
};

export const mockUserActivities = {
  transactions: [
    {
      id: 'tx_1',
      type: 'LISTING_CREATED',
      from: 'eip155:97476:0x742d35cc6634c0532925a3b8d4c9db96c4b5da5e',
      to: 'eip155:97476:0x0000000000000000000000000000000000000000',
      timestamp: '1704067200',
      txHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
      blockNumber: '1000000',
      token: {
        id: '1',
        tokenId: '1',
        name: 'alice.doma',
        tld: 'doma'
      },
      listing: {
        id: '0x1',
        orderId: 'order_1',
        price: '1000000000000000000'
      }
    }
  ] as DomainTransaction[]
};

export const mockActivities: Activity[] = [
  {
    id: 'activity_1',
    type: 'ListingCreated',
    txHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    timestamp: '1704067200', // 2024-01-01
    token: {
      tokenId: '1',
      name: 'alice.doma',
      tld: 'doma',
      length: 5,
    },
    price: '1000000000000000000', // 1 DOMA in Wei
    from: '0x742d35Cc6634C0532925a3b8D4C9db96C4b5Da5e',
    blockNumber: '1000000',
  },
  {
    id: 'activity_2',
    type: 'Purchased',
    txHash: '0x2345678901bcdef12345678901bcdef12345678901bcdef12345678901bcdef1',
    timestamp: '1704153600', // 2024-01-02
    token: {
      tokenId: '2',
      name: 'bob.doma',
      tld: 'doma',
      length: 3,
    },
    price: '2500000000000000000', // 2.5 DOMA in Wei
    from: '0x8ba1f109551bD432803012645Hac136c30C85bcf',
    to: '0x742d35Cc6634C0532925a3b8D4C9db96C4b5Da5e',
    blockNumber: '1000100',
  },
  {
    id: 'activity_3',
    type: 'Transfer',
    txHash: '0x3456789012cdef123456789012cdef123456789012cdef123456789012cdef12',
    timestamp: '1704240000', // 2024-01-03
    token: {
      tokenId: '6',
      name: 'myportfolio.doma',
      tld: 'doma',
      length: 11,
    },
    from: '0x0000000000000000000000000000000000000000',
    to: '0x742d35Cc6634C0532925a3b8D4C9db96C4b5Da5e',
    blockNumber: '1000200',
  },
  {
    id: 'activity_4',
    type: 'OfferCreated',
    txHash: '0x456789013def1234567890123def1234567890123def1234567890123def123',
    timestamp: '1704326400', // 2024-01-04
    token: {
      tokenId: '4',
      name: 'web3.doma',
      tld: 'doma',
      length: 4,
    },
    price: '8000000000000000000', // 8 DOMA in Wei
    from: '0x742d35Cc6634C0532925a3b8D4C9db96C4b5Da5e',
    blockNumber: '1000300',
  },
  {
    id: 'activity_5',
    type: 'Cancelled',
    txHash: '0x56789014ef12345678901234ef12345678901234ef12345678901234ef1234',
    timestamp: '1704412800', // 2024-01-05
    token: {
      tokenId: '5',
      name: 'defi.doma',
      tld: 'doma',
      length: 4,
    },
    price: '750000000000000000', // 0.75 DOMA in Wei
    from: '0xb2c3d4e5f6789012345678901234567890abcdef',
    blockNumber: '1000400',
  },
];

/**
 * Mock data generators for testing
 */
export const generateMockListing = (overrides: Partial<Listing> = {}): Listing => {
  const baseId = Math.random().toString(36).substring(7);
  return {
    id: `0x${baseId}`,
    orderId: `order_${baseId}`,
    price: '1000000000000000000', // 1 DOMA
    seller: '0x742d35Cc6634C0532925a3b8D4C9db96C4b5Da5e',
    createdAt: Math.floor(Date.now() / 1000).toString(),
    orderbook: '0xOrderbook1',
    token: {
      tokenId: baseId,
      name: `test${baseId}.doma`,
      tld: 'doma',
      length: 4 + Math.floor(Math.random() * 6), // 4-9 chars
    },
    ...overrides,
  };
};

export const generateMockActivity = (overrides: Partial<Activity> = {}): Activity => {
  const baseId = Math.random().toString(36).substring(7);
  const types: Activity['type'][] = ['ListingCreated', 'OfferCreated', 'Purchased', 'Cancelled', 'Transfer'];
  
  return {
    id: `activity_${baseId}`,
    type: types[Math.floor(Math.random() * types.length)],
    txHash: `0x${baseId.repeat(8).substring(0, 64)}`,
    timestamp: Math.floor(Date.now() / 1000).toString(),
    token: {
      tokenId: baseId,
      name: `test${baseId}.doma`,
      tld: 'doma',
      length: 4 + Math.floor(Math.random() * 6),
    },
    price: (Math.random() * 10 * 1e18).toString(), // Random price up to 10 DOMA
    from: '0x742d35Cc6634C0532925a3b8D4C9db96C4b5Da5e',
    to: '0x8ba1f109551bD432803012645Hac136c30C85bcf',
    blockNumber: (1000000 + Math.floor(Math.random() * 10000)).toString(),
    ...overrides,
  };
};