import { DomainToken, Listing, Offer, Activity, Price } from '@/types/basic';

// Helper to generate mock data
const mockTxHash = () => `0x${Math.random().toString(16).substr(2, 8)}${Math.random().toString(16).substr(2, 8)}`;
const mockAddress = () => `0x${Math.random().toString(16).substr(2, 8)}...${Math.random().toString(16).substr(2, 4)}`;

export const mockDomains: DomainToken[] = [
  { tokenId: "1", name: "crypto", tld: ".com", length: 6 },
  { tokenId: "2", name: "ai", tld: ".ai", length: 2 },
  { tokenId: "3", name: "web3", tld: ".xyz", length: 4 },
  { tokenId: "4", name: "blockchain", tld: ".io", length: 10 },
  { tokenId: "5", name: "defi", tld: ".com", length: 4 },
  { tokenId: "6", name: "nft", tld: ".ai", length: 3 },
  { tokenId: "7", name: "dao", tld: ".org", length: 3 },
  { tokenId: "8", name: "metaverse", tld: ".xyz", length: 9 },
  { tokenId: "9", name: "smart", tld: ".ai", length: 5 },
  { tokenId: "10", name: "token", tld: ".io", length: 5 },
];

export const mockHoldings: DomainToken[] = mockDomains.slice(0, 8);

export const mockListings: Listing[] = [
  {
    id: "l1",
    tokenId: "11",
    token: { tokenId: "11", name: "bitcoin", tld: ".com", length: 7 },
    price: { amount: 5000, currency: "USDC" },
    seller: mockAddress(),
    createdAt: Date.now() - 86400000,
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  },
  {
    id: "l2",
    tokenId: "12",
    token: { tokenId: "12", name: "ethereum", tld: ".ai", length: 8 },
    price: { amount: 3200, currency: "USDC" },
    seller: mockAddress(),
    createdAt: Date.now() - 43200000,
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  },
  {
    id: "l3",
    tokenId: "13",
    token: { tokenId: "13", name: "solana", tld: ".io", length: 6 },
    price: { amount: 2800, currency: "USDC" },
    seller: mockAddress(),
    createdAt: Date.now() - 7200000,
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  },
  {
    id: "l4",
    tokenId: "14",
    token: { tokenId: "14", name: "polygon", tld: ".xyz", length: 7 },
    price: { amount: 1500, currency: "USDC" },
    seller: mockAddress(),
    createdAt: Date.now() - 3600000,
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  },
  {
    id: "l5",
    tokenId: "15",
    token: { tokenId: "15", name: "avalanche", tld: ".com", length: 9 },
    price: { amount: 4200, currency: "USDC" },
    seller: mockAddress(),
    createdAt: Date.now() - 1800000,
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  },
  // Add more listings for demo
  ...Array.from({ length: 25 }, (_, i) => ({
    id: `l${i + 6}`,
    tokenId: `${i + 16}`,
    token: {
      tokenId: `${i + 16}`,
      name: ['trading', 'finance', 'crypto', 'domain', 'yield', 'swap', 'pool', 'stake', 'farm', 'vault'][Math.floor(Math.random() * 10)],
      tld: ['.com', '.ai', '.xyz', '.io', '.org'][Math.floor(Math.random() * 5)] as DomainToken['tld'],
      length: Math.floor(Math.random() * 10) + 3
    },
    price: { amount: Math.floor(Math.random() * 4500) + 500, currency: 'USDC' as const },
    seller: mockAddress(),
    createdAt: Date.now() - Math.random() * 604800000, // within last week
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  }))
];

export const mockOffers: Offer[] = [
  {
    id: "o1",
    tokenId: "1",
    token: mockDomains[0],
    price: { amount: 2500, currency: "USDC" },
    buyer: mockAddress(),
    createdAt: Date.now() - 3600000,
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  },
  {
    id: "o2",
    tokenId: "2", 
    token: mockDomains[1],
    price: { amount: 7200, currency: "USDC" },
    buyer: mockAddress(),
    createdAt: Date.now() - 1800000,
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  },
  // Add more offers
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `o${i + 3}`,
    tokenId: `${i + 3}`,
    token: mockDomains[Math.floor(Math.random() * mockDomains.length)],
    price: { amount: Math.floor(Math.random() * 3000) + 1000, currency: 'USDC' as const },
    buyer: mockAddress(),
    createdAt: Date.now() - Math.random() * 86400000,
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  }))
];

export const mockActivities: Activity[] = [
  {
    id: "a1",
    type: "Purchased",
    txHash: mockTxHash(),
    ts: Date.now() - 1800000,
    token: mockDomains[0],
    price: { amount: 3000, currency: "USDC" },
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  },
  {
    id: "a2",
    type: "ListingCreated",
    txHash: mockTxHash(),
    ts: Date.now() - 3600000,
    token: mockDomains[1],
    price: { amount: 1500, currency: "USDC" },
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  },
  {
    id: "a3",
    type: "OfferCreated",
    txHash: mockTxHash(),
    ts: Date.now() - 7200000,
    token: mockDomains[2],
    price: { amount: 2200, currency: "USDC" },
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  },
  {
    id: "a4",
    type: "Cancelled",
    txHash: mockTxHash(),
    ts: Date.now() - 14400000,
    token: mockDomains[3],
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  },
  // Add more activities
  ...Array.from({ length: 4 }, (_, i) => ({
    id: `a${i + 5}`,
    type: ['Purchased', 'ListingCreated', 'OfferCreated', 'Cancelled'][Math.floor(Math.random() * 4)] as Activity['type'],
    txHash: mockTxHash(),
    ts: Date.now() - Math.random() * 86400000,
    token: mockDomains[Math.floor(Math.random() * mockDomains.length)],
    price: Math.random() > 0.3 ? { amount: Math.floor(Math.random() * 5000) + 500, currency: 'USDC' as const } : undefined,
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  }))
];

export const lastPricesByTokenId: Record<string, Price> = {
  "1": { amount: 3000, currency: "USDC" },
  "2": { amount: 8000, currency: "USDC" },
  "3": { amount: 1200, currency: "USDC" },
  "4": { amount: 900, currency: "USDC" },
  "5": { amount: 4500, currency: "USDC" },
  "6": { amount: 12000, currency: "USDC" },
  "7": { amount: 2500, currency: "USDC" },
  "8": { amount: 800, currency: "USDC" },
  "9": { amount: 6000, currency: "USDC" },
  "10": { amount: 3500, currency: "USDC" },
};

// Event generator for live events
export const generateMockActivity = (): Activity => {
  const types: Activity['type'][] = ["ListingCreated", "OfferCreated", "Purchased", "Cancelled"];
  const randomType = types[Math.floor(Math.random() * types.length)];
  const randomToken = mockDomains[Math.floor(Math.random() * mockDomains.length)];
  
  return {
    id: `live_${Date.now()}_${Math.random()}`,
    type: randomType,
    txHash: mockTxHash(),
    ts: Date.now(),
    token: randomToken,
    price: Math.random() > 0.2 ? { amount: Math.floor(Math.random() * 10000) + 500, currency: "USDC" } : undefined,
    explorerUrl: `https://explorer-testnet.doma.xyz/tx/${mockTxHash()}`
  };
};

// Event stream generator
export const startMockEventStream = (pushEvent: (activity: Activity) => void) => {
  const generateEvent = () => {
    const newActivity = generateMockActivity();
    pushEvent(newActivity);
    
    // Schedule next event in 6-8 seconds
    const nextInterval = 6000 + Math.random() * 2000;
    setTimeout(generateEvent, nextInterval);
  };
  
  // Start first event after 3 seconds
  setTimeout(generateEvent, 3000);
};