export interface DomainToken {
  tokenId: string;
  name: string;
  tld: string;
  length: number;
}

export interface Price {
  amount: number;
  currency: "USDC" | "WETH";
}

export interface Listing {
  id: string;
  tokenId: string;
  token: DomainToken;
  price: Price;
  seller: string;
  createdAt: number;
  explorerUrl?: string;
}

export interface Offer {
  id: string;
  tokenId: string;
  token: DomainToken;
  price: Price;
  buyer: string;
  createdAt: number;
  explorerUrl?: string;
}

export interface Activity {
  id: string;
  type: "ListingCreated" | "OfferCreated" | "Purchased" | "Cancelled";
  txHash: string;
  ts: number;
  token: DomainToken;
  price?: Price;
  explorerUrl: string;
}

export interface RebalanceItem {
  tokenId: string;
  name: string;
  tld: string;
  length: number;
  price: Price;
  reason: string;
  selected?: boolean;
}

export interface ExecutionStep {
  label: string;
  status: "pending" | "running" | "done" | "error";
  txHash?: string;
  explorerUrl?: string;
  ts?: number;
}

export interface MarketFilters {
  tlds: string[];
  keyword: string;
  length: [number, number];
  price: [number, number];
}

export interface PnLData {
  realized: number;
  unrealized: number;
}

export interface PriceSnapshot {
  ts: number;
  value: number;
}

export interface WalletState {
  connected: boolean;
  address: string | null;
  chainLabel: string;
}

export interface RebalanceConstraints {
  maxLength: number;
  maxSlippageBps: number;
  budget?: number;
}

export interface TargetWeights {
  com: number;
  ai: number;
  others: number;
}