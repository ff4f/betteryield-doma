import { z } from 'zod';
import { parseUnits, formatUnits, type Address } from 'viem';
import { domaTestnet, toCAIP10, getExplorerUrl } from './chain';

/**
 * Doma Orderbook SDK Wrapper
 * Provides typed interface for marketplace operations
 */

// Orderbook configuration
const ORDERBOOK_ADDRESS = import.meta.env.VITE_DOMA_ORDERBOOK_ADDRESS as Address;
const MARKETPLACE_ADDRESS = import.meta.env.VITE_DOMA_MARKETPLACE_ADDRESS as Address;
const USDC_ADDRESS = import.meta.env.VITE_DOMA_USDC_ADDRESS as Address;

// Order schemas
const CreateListingSchema = z.object({
  tokenId: z.string(),
  price: z.number().positive(),
  currency: z.enum(['USDC', 'WETH', 'DOMA']).default('USDC'),
  duration: z.number().positive().default(30), // days
  autoRelist: z.boolean().default(false),
});

export type CreateListingParams = z.infer<typeof CreateListingSchema>;

const BuyListingSchema = z.object({
  listingId: z.string(),
  orderId: z.string(),
  maxPrice: z.number().positive(),
  slippage: z.number().min(0).max(1).default(0.01), // 1%
});

export type BuyListingParams = z.infer<typeof BuyListingSchema>;

const CreateOfferSchema = z.object({
  tokenId: z.string(),
  price: z.number().positive(),
  currency: z.enum(['USDC', 'WETH', 'DOMA']).default('USDC'),
  duration: z.number().positive().default(7), // days
});

export type CreateOfferParams = z.infer<typeof CreateOfferSchema>;

// Transaction result schema
const TransactionResultSchema = z.object({
  hash: z.string(),
  orderId: z.string().optional(),
  listingId: z.string().optional(),
  offerId: z.string().optional(),
  explorerUrl: z.string(),
  gasUsed: z.string().optional(),
  effectiveGasPrice: z.string().optional(),
});

export type TransactionResult = z.infer<typeof TransactionResultSchema>;

// Error types
class OrderbookError extends Error {
  constructor(
    message: string,
    public code: 'INSUFFICIENT_BALANCE' | 'INVALID_PRICE' | 'UNAUTHORIZED' | 'NETWORK_ERROR' | 'CONTRACT_ERROR',
    public originalError?: unknown
  ) {
    super(message);
    this.name = 'OrderbookError';
  }
}

// Currency configuration
const CURRENCY_CONFIG = {
  USDC: {
    address: USDC_ADDRESS,
    decimals: 6,
    symbol: 'USDC',
  },
  WETH: {
    address: '0x' as Address, // Will be set from env
    decimals: 18,
    symbol: 'WETH',
  },
  DOMA: {
    address: '0x' as Address, // Native token
    decimals: 18,
    symbol: 'DOMA',
  },
} as const;

class OrderbookSDK {
  private orderbookAddress: Address;
  private marketplaceAddress: Address;
  private mockMode: boolean;

  constructor(
    orderbookAddress: Address = ORDERBOOK_ADDRESS,
    marketplaceAddress: Address = MARKETPLACE_ADDRESS
  ) {
    this.orderbookAddress = orderbookAddress;
    this.marketplaceAddress = marketplaceAddress;
    this.mockMode = !orderbookAddress || !marketplaceAddress;

    if (this.mockMode) {
      console.warn('Orderbook SDK running in mock mode - contracts not configured');
    }
  }

  /**
   * Create a new listing
   */
  async createListing(
    params: CreateListingParams,
    walletClient: any // wagmi wallet client
  ): Promise<TransactionResult> {
    const validated = CreateListingSchema.parse(params);

    if (this.mockMode) {
      return this.mockCreateListing(validated);
    }

    try {
      // Convert price to wei based on currency
      const currency = CURRENCY_CONFIG[validated.currency];
      const priceWei = parseUnits(validated.price.toString(), currency.decimals);
      
      // Calculate expiration timestamp
      const expirationTime = Math.floor(Date.now() / 1000) + (validated.duration * 24 * 60 * 60);

      // Prepare contract call
      const args = [
        validated.tokenId,
        priceWei,
        currency.address,
        expirationTime,
        validated.autoRelist,
      ];

      // Execute transaction
      const hash = await walletClient.writeContract({
        address: this.orderbookAddress,
        abi: ORDERBOOK_ABI,
        functionName: 'createListing',
        args,
      });

      // Wait for confirmation
      const receipt = await walletClient.waitForTransactionReceipt({ hash });
      
      // Extract order ID from logs
      const orderId = this.extractOrderIdFromLogs(receipt.logs);
      const listingId = this.extractListingIdFromLogs(receipt.logs);

      return {
        hash,
        orderId,
        listingId,
        explorerUrl: getExplorerUrl('tx', hash),
        gasUsed: receipt.gasUsed?.toString(),
        effectiveGasPrice: receipt.effectiveGasPrice?.toString(),
      };
    } catch (error) {
      throw this.handleContractError(error, 'Failed to create listing');
    }
  }

  /**
   * Buy an existing listing
   */
  async buyListing(
    params: BuyListingParams,
    walletClient: any
  ): Promise<TransactionResult> {
    const validated = BuyListingSchema.parse(params);

    if (this.mockMode) {
      return this.mockBuyListing(validated);
    }

    try {
      // Calculate max price with slippage
      const maxPriceWei = parseUnits(
        (validated.maxPrice * (1 + validated.slippage)).toString(),
        18 // Assuming DOMA/ETH for now
      );

      const args = [
        validated.orderId,
        maxPriceWei,
      ];

      const hash = await walletClient.writeContract({
        address: this.orderbookAddress,
        abi: ORDERBOOK_ABI,
        functionName: 'fillOrder',
        args,
        value: maxPriceWei, // For native token payments
      });

      const receipt = await walletClient.waitForTransactionReceipt({ hash });

      return {
        hash,
        orderId: validated.orderId,
        listingId: validated.listingId,
        explorerUrl: getExplorerUrl('tx', hash),
        gasUsed: receipt.gasUsed?.toString(),
        effectiveGasPrice: receipt.effectiveGasPrice?.toString(),
      };
    } catch (error) {
      throw this.handleContractError(error, 'Failed to buy listing');
    }
  }

  /**
   * Create an offer
   */
  async createOffer(
    params: CreateOfferParams,
    walletClient: any
  ): Promise<TransactionResult> {
    const validated = CreateOfferSchema.parse(params);

    if (this.mockMode) {
      return this.mockCreateOffer(validated);
    }

    try {
      const currency = CURRENCY_CONFIG[validated.currency];
      const priceWei = parseUnits(validated.price.toString(), currency.decimals);
      const expirationTime = Math.floor(Date.now() / 1000) + (validated.duration * 24 * 60 * 60);

      const args = [
        validated.tokenId,
        priceWei,
        currency.address,
        expirationTime,
      ];

      const hash = await walletClient.writeContract({
        address: this.orderbookAddress,
        abi: ORDERBOOK_ABI,
        functionName: 'createOffer',
        args,
      });

      const receipt = await walletClient.waitForTransactionReceipt({ hash });
      const offerId = this.extractOfferIdFromLogs(receipt.logs);

      return {
        hash,
        offerId,
        explorerUrl: getExplorerUrl('tx', hash),
        gasUsed: receipt.gasUsed?.toString(),
        effectiveGasPrice: receipt.effectiveGasPrice?.toString(),
      };
    } catch (error) {
      throw this.handleContractError(error, 'Failed to create offer');
    }
  }

  /**
   * Cancel a listing
   */
  async cancelListing(
    orderId: string,
    walletClient: any
  ): Promise<TransactionResult> {
    if (this.mockMode) {
      return this.mockCancelListing(orderId);
    }

    try {
      const hash = await walletClient.writeContract({
        address: this.orderbookAddress,
        abi: ORDERBOOK_ABI,
        functionName: 'cancelOrder',
        args: [orderId],
      });

      const receipt = await walletClient.waitForTransactionReceipt({ hash });

      return {
        hash,
        orderId,
        explorerUrl: getExplorerUrl('tx', hash),
        gasUsed: receipt.gasUsed?.toString(),
        effectiveGasPrice: receipt.effectiveGasPrice?.toString(),
      };
    } catch (error) {
      throw this.handleContractError(error, 'Failed to cancel listing');
    }
  }

  /**
   * Get listing details
   */
  async getListing(orderId: string, publicClient: any): Promise<any> {
    if (this.mockMode) {
      return this.mockGetListing(orderId);
    }

    try {
      const result = await publicClient.readContract({
        address: this.orderbookAddress,
        abi: ORDERBOOK_ABI,
        functionName: 'getOrder',
        args: [orderId],
      });

      return this.formatListingResult(result);
    } catch (error) {
      throw this.handleContractError(error, 'Failed to get listing');
    }
  }

  /**
   * Estimate gas for operations
   */
  async estimateGas(
    operation: 'createListing' | 'buyListing' | 'createOffer' | 'cancelListing',
    params: any,
    publicClient: any
  ): Promise<bigint> {
    if (this.mockMode) {
      return BigInt(200000); // Mock gas estimate
    }

    try {
      // Implementation would depend on specific operation
      // This is a simplified version
      return await publicClient.estimateContractGas({
        address: this.orderbookAddress,
        abi: ORDERBOOK_ABI,
        functionName: this.getContractFunction(operation),
        args: this.prepareArgs(operation, params),
      });
    } catch (error) {
      console.warn('Gas estimation failed, using fallback:', error);
      return BigInt(300000); // Fallback gas limit
    }
  }

  // Private helper methods
  private extractOrderIdFromLogs(logs: any[]): string {
    // Extract order ID from event logs
    // This would parse the actual event logs
    return `order_${Date.now()}`;
  }

  private extractListingIdFromLogs(logs: any[]): string {
    return `listing_${Date.now()}`;
  }

  private extractOfferIdFromLogs(logs: any[]): string {
    return `offer_${Date.now()}`;
  }

  private handleContractError(error: unknown, context: string): OrderbookError {
    if (error instanceof Error) {
      if (error.message.includes('insufficient funds')) {
        return new OrderbookError('Insufficient balance', 'INSUFFICIENT_BALANCE', error);
      }
      if (error.message.includes('unauthorized')) {
        return new OrderbookError('Unauthorized operation', 'UNAUTHORIZED', error);
      }
      if (error.message.includes('invalid price')) {
        return new OrderbookError('Invalid price', 'INVALID_PRICE', error);
      }
    }
    
    return new OrderbookError(context, 'CONTRACT_ERROR', error);
  }

  private getContractFunction(operation: string): string {
    const functionMap = {
      createListing: 'createListing',
      buyListing: 'fillOrder',
      createOffer: 'createOffer',
      cancelListing: 'cancelOrder',
    };
    return functionMap[operation as keyof typeof functionMap] || 'unknown';
  }

  private prepareArgs(operation: string, params: any): any[] {
    // Prepare arguments based on operation type
    // This would be implemented based on actual contract interface
    return [];
  }

  private formatListingResult(result: any): any {
    // Format contract result to internal format
    return result;
  }

  // Mock implementations for development
  private async mockCreateListing(params: CreateListingParams): Promise<TransactionResult> {
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate network delay
    
    const hash = `0x${Math.random().toString(16).substring(2).padStart(64, '0')}`;
    return {
      hash,
      orderId: `order_${Date.now()}`,
      listingId: `listing_${Date.now()}`,
      explorerUrl: getExplorerUrl('tx', hash),
      gasUsed: '150000',
      effectiveGasPrice: '20000000000',
    };
  }

  private async mockBuyListing(params: BuyListingParams): Promise<TransactionResult> {
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const hash = `0x${Math.random().toString(16).substring(2).padStart(64, '0')}`;
    return {
      hash,
      orderId: params.orderId,
      listingId: params.listingId,
      explorerUrl: getExplorerUrl('tx', hash),
      gasUsed: '180000',
      effectiveGasPrice: '22000000000',
    };
  }

  private async mockCreateOffer(params: CreateOfferParams): Promise<TransactionResult> {
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const hash = `0x${Math.random().toString(16).substring(2).padStart(64, '0')}`;
    return {
      hash,
      offerId: `offer_${Date.now()}`,
      explorerUrl: getExplorerUrl('tx', hash),
      gasUsed: '120000',
      effectiveGasPrice: '18000000000',
    };
  }

  private async mockCancelListing(orderId: string): Promise<TransactionResult> {
    await new Promise(resolve => setTimeout(resolve, 600));
    
    const hash = `0x${Math.random().toString(16).substring(2).padStart(64, '0')}`;
    return {
      hash,
      orderId,
      explorerUrl: getExplorerUrl('tx', hash),
      gasUsed: '80000',
      effectiveGasPrice: '15000000000',
    };
  }

  private mockGetListing(orderId: string): any {
    return {
      orderId,
      tokenId: '123',
      price: '1000000000000000000',
      currency: 'USDC',
      seller: '0x742d35Cc6634C0532925a3b8D4C9db96C4b5Da5e',
      expiration: Math.floor(Date.now() / 1000) + 86400,
      active: true,
    };
  }
}

// Minimal ABI for orderbook operations
const ORDERBOOK_ABI = [
  {
    name: 'createListing',
    type: 'function',
    inputs: [
      { name: 'tokenId', type: 'uint256' },
      { name: 'price', type: 'uint256' },
      { name: 'currency', type: 'address' },
      { name: 'expiration', type: 'uint256' },
      { name: 'autoRelist', type: 'bool' },
    ],
    outputs: [{ name: 'orderId', type: 'bytes32' }],
  },
  {
    name: 'fillOrder',
    type: 'function',
    inputs: [
      { name: 'orderId', type: 'bytes32' },
      { name: 'maxPrice', type: 'uint256' },
    ],
    outputs: [],
  },
  {
    name: 'createOffer',
    type: 'function',
    inputs: [
      { name: 'tokenId', type: 'uint256' },
      { name: 'price', type: 'uint256' },
      { name: 'currency', type: 'address' },
      { name: 'expiration', type: 'uint256' },
    ],
    outputs: [{ name: 'offerId', type: 'bytes32' }],
  },
  {
    name: 'cancelOrder',
    type: 'function',
    inputs: [{ name: 'orderId', type: 'bytes32' }],
    outputs: [],
  },
  {
    name: 'getOrder',
    type: 'function',
    inputs: [{ name: 'orderId', type: 'bytes32' }],
    outputs: [
      {
        name: 'order',
        type: 'tuple',
        components: [
          { name: 'tokenId', type: 'uint256' },
          { name: 'price', type: 'uint256' },
          { name: 'currency', type: 'address' },
          { name: 'seller', type: 'address' },
          { name: 'expiration', type: 'uint256' },
          { name: 'active', type: 'bool' },
        ],
      },
    ],
  },
] as const;

// Export singleton instance
export const orderbookSDK = new OrderbookSDK();

// Export types and classes
export { OrderbookSDK, OrderbookError };