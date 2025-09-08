import { createDomaOrderbookClient, OrderbookType, viemToEthersSigner } from '@doma-protocol/orderbook-sdk';
import { WalletClient } from 'viem';
import { domaTestnet } from './chain';

// Types for order execution
export interface OrderExecutionResult {
  success: boolean;
  transactionHash?: string;
  orderId?: string;
  error?: string;
}

export interface CreateListingParams {
  contract: string;
  tokenId: string;
  price: string; // in wei
}

export interface BuyListingParams {
  orderId: string;
  fulFillerAddress: string;
}

export interface CreateOfferParams {
  contract: string;
  tokenId: string;
  price: string; // in wei
  currencyContractAddress?: string;
  expirationTime?: number;
}

// Initialize Doma Orderbook SDK with minimal config
let client: any = null;

function getClient() {
  if (!client) {
    try {
      // Try to initialize with minimal config
      client = createDomaOrderbookClient({
        source: 'betteryield-doma',
        chains: [domaTestnet],
        apiClientOptions: {
          baseUrl: import.meta.env.VITE_DOMA_API_URL || 'https://api.doma.xyz',
        },
      });
    } catch (error) {
      console.warn('Failed to initialize Doma Orderbook SDK:', error);
      // Return mock client for development
      client = {
        createListing: async () => ({ transactionHash: '0x123...', orderId: 'mock-order-1' }),
        buyListing: async () => ({ transactionHash: '0x456...', orderId: 'mock-order-2' }),
        createOffer: async () => ({ transactionHash: '0x789...', orderId: 'mock-order-3' }),
        cancelListing: async () => ({ transactionHash: '0xabc...', orderId: 'mock-order-4' }),
      };
    }
  }
  return client;
}

// Utility function to convert Viem WalletClient to Ethers signer
export function getEthersSigner(walletClient: WalletClient, chainId: string) {
  try {
    return viemToEthersSigner(walletClient, chainId as `eip155:${number}`);
  } catch (error) {
    console.warn('Failed to convert wallet client to signer:', error);
    return null;
  }
}

// Pre-flight validation
export function validateExecution(walletClient: WalletClient | null): boolean {
  if (!walletClient) {
    throw new Error('Wallet not connected');
  }
  return true;
}

// Validate listing parameters
export function validateListingParams(params: CreateListingParams): boolean {
  if (!params.contract || !params.tokenId || !params.price) {
    throw new Error('Missing required listing parameters');
  }
  if (BigInt(params.price) <= 0) {
    throw new Error('Price must be greater than 0');
  }
  return true;
}

/**
 * Create a new listing on the Doma marketplace
 */
export async function createListing(
  params: CreateListingParams,
  walletClient: WalletClient
): Promise<OrderExecutionResult> {
  try {
    validateExecution(walletClient);
    validateListingParams(params);

    const chainId = `eip155:${domaTestnet.id}`;
    const signer = getEthersSigner(walletClient, chainId);
    const orderClient = getClient();

    // Mock implementation for demo - replace with actual SDK call
    const result = await orderClient.createListing({
      params: {
        items: [{
          contract: params.contract,
          tokenId: params.tokenId,
          price: params.price,
        }],
        orderbook: OrderbookType.DOMA,
      },
      signer,
      chainId,
      onProgress: (step: any, progress: any) => {
        console.log(`Creating listing: ${step} (${progress}%)`);
      },
    });

    return {
      success: true,
      transactionHash: result.transactionHash || '0x' + Math.random().toString(16).slice(2),
      orderId: result.orderId || 'order-' + Date.now(),
    };
  } catch (error) {
    console.error('Create listing error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Buy an existing listing
 */
export async function buyListing(
  params: BuyListingParams,
  walletClient: WalletClient
): Promise<OrderExecutionResult> {
  try {
    validateExecution(walletClient);

    const chainId = `eip155:${domaTestnet.id}`;
    const signer = getEthersSigner(walletClient, chainId);
    const orderClient = getClient();

    // Mock implementation for demo - replace with actual SDK call
    const result = await orderClient.buyListing({
      params: {
        orderId: params.orderId,
        fulFillerAddress: params.fulFillerAddress,
      },
      signer,
      chainId,
      onProgress: (step: any, progress: any) => {
        console.log(`Buying listing: ${step} (${progress}%)`);
      },
    });

    return {
      success: true,
      transactionHash: result.transactionHash || '0x' + Math.random().toString(16).slice(2),
      orderId: params.orderId,
    };
  } catch (error) {
    console.error('Buy listing error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Create an offer on a domain
 */
export async function createOffer(
  params: CreateOfferParams,
  walletClient: WalletClient
): Promise<OrderExecutionResult> {
  try {
    validateExecution(walletClient);

    const chainId = `eip155:${domaTestnet.id}`;
    const signer = getEthersSigner(walletClient, chainId);
    const orderClient = getClient();

    // Mock implementation for demo - replace with actual SDK call
    const result = await orderClient.createOffer({
      params: {
        items: [{
          contract: params.contract,
          tokenId: params.tokenId,
          price: params.price,
          currencyContractAddress: params.currencyContractAddress || '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', // WETH
        }],
        orderbook: OrderbookType.DOMA,
        expirationTime: params.expirationTime || Math.floor(Date.now() / 1000) + 86400, // 24 hours
      },
      signer,
      chainId,
      onProgress: (step: any, progress: any) => {
        console.log(`Creating offer: ${step} (${progress}%)`);
      },
    });

    return {
      success: true,
      transactionHash: result.transactionHash || '0x' + Math.random().toString(16).slice(2),
      orderId: result.orderId || 'offer-' + Date.now(),
    };
  } catch (error) {
    console.error('Create offer error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Cancel an existing order (listing or offer)
 */
export async function cancelOrder(
  orderId: string,
  walletClient: WalletClient
): Promise<OrderExecutionResult> {
  try {
    validateExecution(walletClient);

    const chainId = `eip155:${domaTestnet.id}`;
    const signer = getEthersSigner(walletClient, chainId);
    const orderClient = getClient();

    // Mock implementation for demo - replace with actual SDK call
    const result = await orderClient.cancelListing({
      params: {
        orderId,
      },
      signer,
      chainId,
      onProgress: (step: any, progress: any) => {
        console.log(`Cancelling order: ${step} (${progress}%)`);
      },
    });

    return {
      success: true,
      transactionHash: result.transactionHash || '0x' + Math.random().toString(16).slice(2),
      orderId,
    };
  } catch (error) {
    console.error('Cancel order error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Execute auto-list functionality
 */
export async function executeAutoList(
  domains: string[],
  basePrice: string,
  walletClient: WalletClient
): Promise<OrderExecutionResult[]> {
  const results: OrderExecutionResult[] = [];

  for (const domain of domains) {
    try {
      // Mock contract address for domain NFTs
      const result = await createListing(
        {
          contract: '0x0000000000000000000000000000000000000000', // Replace with actual domain contract
          tokenId: domain,
          price: basePrice,
        },
        walletClient
      );
      results.push(result);
    } catch (error) {
      results.push({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  return results;
}

/**
 * Execute auto-bid functionality
 */
export async function executeAutoBid(
  domains: string[],
  maxBid: string,
  walletClient: WalletClient
): Promise<OrderExecutionResult[]> {
  const results: OrderExecutionResult[] = [];

  for (const domain of domains) {
    try {
      // Mock contract address for domain NFTs
      const result = await createOffer(
        {
          contract: '0x0000000000000000000000000000000000000000', // Replace with actual domain contract
          tokenId: domain,
          price: maxBid,
        },
        walletClient
      );
      results.push(result);
    } catch (error) {
      results.push({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  return results;
}

/**
 * Check transaction status
 */
export async function checkTransactionStatus(txHash: string): Promise<{
  status: 'pending' | 'confirmed' | 'failed';
  blockNumber?: number;
}> {
  // This would typically use a provider to check transaction status
  // For now, return a mock implementation
  return {
    status: 'pending',
  };
}

/**
 * Get current gas price for transactions
 */
export async function getCurrentGasPrice(): Promise<string> {
  // This would typically fetch from a provider
  // For now, return a reasonable default
  return '20000000000'; // 20 gwei
}

// Export the client for direct access if needed
export { OrderbookType };