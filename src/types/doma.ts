import { z } from 'zod';

/**
 * Doma Domain Types
 * Based on Doma Subgraph schema
 */

// Base domain token schema
export const DomainTokenSchema = z.object({
  tokenId: z.string(),
  name: z.string(),
  tld: z.string(),
  length: z.number(),
  owner: z.string().optional(),
});

export type DomainToken = z.infer<typeof DomainTokenSchema>;

// Listing schema from Subgraph
export const ListingSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  price: z.string(), // Wei string
  token: DomainTokenSchema,
  seller: z.string(),
  createdAt: z.string(),
  orderbook: z.string(),
  status: z.enum(['ACTIVE', 'FILLED', 'CANCELLED']).optional(),
});

export type Listing = z.infer<typeof ListingSchema>;

// Portfolio holding schema
export const HoldingSchema = z.object({
  name: z.string(),
  tokens: z.array(z.object({
    tokenId: z.string(),
  })),
  totalCount: z.number().optional(),
});

export type Holding = z.infer<typeof HoldingSchema>;

// Activity/Event schema
export const ActivitySchema = z.object({
  id: z.string(),
  type: z.enum(['ListingCreated', 'OfferCreated', 'Purchased', 'Cancelled', 'Transfer']),
  txHash: z.string(),
  timestamp: z.string(),
  token: DomainTokenSchema.optional(),
  price: z.string().optional(), // Wei string
  from: z.string().optional(),
  to: z.string().optional(),
  blockNumber: z.string().optional(),
});

export type Activity = z.infer<typeof ActivitySchema>;

// Subgraph response schemas
export const ListingsResponseSchema = z.object({
  listings: z.array(ListingSchema),
  total: z.number().optional(),
});

export const PortfolioResponseSchema = z.object({
  names: z.array(HoldingSchema),
  total: z.number().optional(),
});

export const ActivitiesResponseSchema = z.object({
  tokenActivities: z.array(ActivitySchema),
  total: z.number().optional(),
});

// Query input schemas
export const ListingsQuerySchema = z.object({
  take: z.number().min(1).max(100).default(20),
  skip: z.number().min(0).default(0),
  tlds: z.array(z.string()).optional(),
  createdSince: z.string().optional(),
  orderBy: z.enum(['createdAt', 'price']).default('createdAt'),
  orderDirection: z.enum(['asc', 'desc']).default('desc'),
});

export type ListingsQuery = z.infer<typeof ListingsQuerySchema>;

export const PortfolioQuerySchema = z.object({
  owner: z.string(), // CAIP-10 format
  take: z.number().min(1).max(100).default(50),
  skip: z.number().min(0).default(0),
});

export type PortfolioQuery = z.infer<typeof PortfolioQuerySchema>;

export const ActivitiesQuerySchema = z.object({
  owner: z.string().optional(), // CAIP-10 format
  tokenId: z.string().optional(),
  take: z.number().min(1).max(100).default(50),
  skip: z.number().min(0).default(0),
  types: z.array(z.string()).optional(),
});

export type ActivitiesQuery = z.infer<typeof ActivitiesQuerySchema>;

// Internal app types (adapted from Subgraph data)
export interface InternalListing {
  id: string;
  tokenId: string;
  token: DomainToken;
  price: {
    amount: number; // Converted from Wei
    currency: 'USDC' | 'WETH' | 'DOMA';
  };
  seller: string;
  createdAt: number; // Unix timestamp
  explorerUrl: string;
  orderbook: string;
}

export interface InternalHolding {
  id: string;
  tokenId: string;
  name: string;
  tld: string;
  length: number;
  status: 'listed' | 'unlisted';
  estimatedValue?: number;
  lastActivity?: string;
}

export interface InternalActivity {
  id: string;
  type: 'ListingCreated' | 'OfferCreated' | 'Purchased' | 'Cancelled' | 'Transfer';
  txHash: string;
  timestamp: number; // Unix timestamp
  token?: DomainToken;
  price?: {
    amount: number;
    currency: string;
  };
  explorerUrl: string;
  from?: string;
  to?: string;
}

// Error types
export class SubgraphError extends Error {
  constructor(
    message: string,
    public code: 'NETWORK_ERROR' | 'VALIDATION_ERROR' | 'QUERY_ERROR' | 'TIMEOUT_ERROR',
    public originalError?: unknown
  ) {
    super(message);
    this.name = 'SubgraphError';
  }
}

// Mock fallback flag
export const MOCK_FALLBACK_ENABLED = import.meta.env.VITE_USE_MOCKS === 'true';