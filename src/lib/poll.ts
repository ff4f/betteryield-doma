import { z } from 'zod';
import { getExplorerUrl } from './chain';

/**
 * Doma Poll API Client
 * Implements poll-ack loop with idempotency for real-time events
 */

const POLL_API_BASE = import.meta.env.VITE_DOMA_API_BASE;
const POLL_API_KEY = import.meta.env.VITE_DOMA_API_KEY;
const POLL_INTERVAL = 5000; // 5 seconds
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

// Add configurable header name/prefix for API key (align with subgraph.ts)
const API_KEY = import.meta.env.VITE_DOMA_API_KEY;
const API_KEY_HEADER = import.meta.env.VITE_DOMA_API_KEY_HEADER_NAME;
const API_KEY_PREFIX = import.meta.env.VITE_DOMA_API_KEY_PREFIX;

// Event schemas
const PollEventSchema = z.object({
  id: z.string(),
  type: z.enum(['listing_created', 'listing_filled', 'listing_cancelled', 'offer_created', 'offer_accepted', 'transfer']),
  timestamp: z.number(),
  txHash: z.string(),
  blockNumber: z.number(),
  data: z.record(z.any()),
  processed: z.boolean().default(false),
});

export type PollEvent = z.infer<typeof PollEventSchema>;

const PollResponseSchema = z.object({
  events: z.array(PollEventSchema),
  nextCursor: z.string().optional(),
  hasMore: z.boolean().default(false),
});

export type PollResponse = z.infer<typeof PollResponseSchema>;

// Price update schema
const PriceUpdateSchema = z.object({
  tokenId: z.string(),
  price: z.number(),
  currency: z.string(),
  timestamp: z.number(),
  source: z.string(),
});

export type PriceUpdate = z.infer<typeof PriceUpdateSchema>;

class PollAPIClient {
  private baseUrl: string;
  private apiKey: string;
  private isPolling = false;
  private pollController?: AbortController;
  private eventHandlers: Map<string, (event: PollEvent) => void> = new Map();
  private processedEvents: Set<string> = new Set();
  private lastCursor?: string;
  private retryCount = 0;

  constructor(baseUrl: string = POLL_API_BASE, apiKey: string = POLL_API_KEY) {
    this.baseUrl = baseUrl;
    this.apiKey = apiKey;
  }

  /**
   * Make authenticated API request with retry logic
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retries = MAX_RETRIES
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    // Build headers dynamically based on env configuration
    const baseHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Determine header name and value for API key
    const headerName = (API_KEY_HEADER?.trim() || 'Authorization');
    const isAuthHeader = headerName.toLowerCase() === 'authorization';
    const prefix = API_KEY_PREFIX !== undefined && API_KEY_PREFIX !== null
      ? API_KEY_PREFIX
      : (isAuthHeader ? 'Bearer ' : '');

    if (API_KEY) {
      baseHeaders[headerName] = `${prefix}${API_KEY}`;
    }

    const headers = {
      ...baseHeaders,
      ...(options.headers as Record<string, string> | undefined),
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      if (retries > 0) {
        console.warn(`Request failed, retrying in ${RETRY_DELAY}ms...`, error);
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
        return this.request(endpoint, options, retries - 1);
      }
      throw error;
    }
  }

  /**
   * Start polling for events
   */
  async startPolling(): Promise<void> {
    if (this.isPolling) {
      console.warn('Polling already active');
      return;
    }

    if (!this.baseUrl || !this.apiKey) {
      console.warn('Poll API not configured, using mock mode');
      this.startMockPolling();
      return;
    }

    this.isPolling = true;
    this.pollController = new AbortController();
    this.retryCount = 0;

    console.log('Starting Poll API polling...');
    this.pollLoop();
  }

  /**
   * Stop polling
   */
  stopPolling(): void {
    this.isPolling = false;
    this.pollController?.abort();
    console.log('Poll API polling stopped');
  }

  /**
   * Main polling loop with poll-ack pattern
   */
  private async pollLoop(): Promise<void> {
    while (this.isPolling) {
      try {
        const events = await this.pollEvents();
        
        if (events.length > 0) {
          await this.processEvents(events);
          await this.acknowledgeEvents(events.map(e => e.id));
          this.retryCount = 0; // Reset retry count on success
        }

        // Wait before next poll
        await new Promise(resolve => 
          setTimeout(resolve, POLL_INTERVAL)
        );
      } catch (error) {
        console.error('Poll loop error:', error);
        this.retryCount++;
        
        if (this.retryCount >= MAX_RETRIES) {
          console.error('Max retries reached, stopping polling');
          this.stopPolling();
          break;
        }

        // Exponential backoff
        const delay = RETRY_DELAY * Math.pow(2, this.retryCount);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  /**
   * Poll for new events
   */
  private async pollEvents(): Promise<PollEvent[]> {
    const params = new URLSearchParams();
    if (this.lastCursor) {
      params.set('cursor', this.lastCursor);
    }
    params.set('limit', '50');

    const response = await this.request<PollResponse>(
      `/events/poll?${params.toString()}`
    );

    const validated = PollResponseSchema.parse(response);
    
    // Update cursor for next poll
    if (validated.nextCursor) {
      this.lastCursor = validated.nextCursor;
    }

    return validated.events;
  }

  /**
   * Process events with idempotency
   */
  private async processEvents(events: PollEvent[]): Promise<void> {
    for (const event of events) {
      // Skip already processed events (idempotency)
      if (this.processedEvents.has(event.id)) {
        continue;
      }

      try {
        // Add explorer URL to event data
        const enrichedEvent = {
          ...event,
          data: {
            ...event.data,
            explorerUrl: getExplorerUrl('tx', event.txHash),
          },
        };

        // Emit to registered handlers
        this.eventHandlers.forEach(handler => {
          try {
            handler(enrichedEvent);
          } catch (error) {
            console.error('Event handler error:', error);
          }
        });

        // Mark as processed
        this.processedEvents.add(event.id);
        
        console.log(`Processed event: ${event.type} (${event.id})`);
      } catch (error) {
        console.error(`Failed to process event ${event.id}:`, error);
      }
    }
  }

  /**
   * Acknowledge processed events
   */
  private async acknowledgeEvents(eventIds: string[]): Promise<void> {
    if (eventIds.length === 0) return;

    try {
      await this.request('/events/ack', {
        method: 'POST',
        body: JSON.stringify({ eventIds }),
      });
      
      console.log(`Acknowledged ${eventIds.length} events`);
    } catch (error) {
      console.error('Failed to acknowledge events:', error);
      // Don't throw - acknowledgment failure shouldn't stop polling
    }
  }

  /**
   * Register event handler
   */
  onEvent(handlerId: string, handler: (event: PollEvent) => void): void {
    this.eventHandlers.set(handlerId, handler);
  }

  /**
   * Unregister event handler
   */
  offEvent(handlerId: string): void {
    this.eventHandlers.delete(handlerId);
  }

  /**
   * Get current price for a token
   */
  async getTokenPrice(tokenId: string): Promise<PriceUpdate | null> {
    try {
      const response = await this.request<PriceUpdate>(`/prices/${tokenId}`);
      return PriceUpdateSchema.parse(response);
    } catch (error) {
      console.error(`Failed to get price for token ${tokenId}:`, error);
      return null;
    }
  }

  /**
   * Mock polling for development
   */
  private startMockPolling(): void {
    this.isPolling = true;
    
    const mockEvents: PollEvent[] = [
      {
        id: 'mock_1',
        type: 'listing_created',
        timestamp: Date.now(),
        txHash: '0x1234567890abcdef',
        blockNumber: 1000000,
        data: {
          tokenId: '1',
          price: '1000000000000000000',
          seller: '0x742d35Cc6634C0532925a3b8D4C9db96C4b5Da5e',
        },
        processed: false,
      },
    ];

    // Emit mock events periodically
    const mockInterval = setInterval(() => {
      if (!this.isPolling) {
        clearInterval(mockInterval);
        return;
      }

      const randomEvent = mockEvents[Math.floor(Math.random() * mockEvents.length)];
      const event = {
        ...randomEvent,
        id: `mock_${Date.now()}`,
        timestamp: Date.now(),
      };

      this.processEvents([event]);
    }, POLL_INTERVAL * 2); // Less frequent for mocks
  }

  /**
   * Get polling status
   */
  getStatus(): { isPolling: boolean; processedCount: number; lastCursor?: string } {
    return {
      isPolling: this.isPolling,
      processedCount: this.processedEvents.size,
      lastCursor: this.lastCursor,
    };
  }
}

// Export singleton instance
export const pollClient = new PollAPIClient();

// Legacy exports for backward compatibility
export const startPricePolling = async () => {
  await pollClient.startPolling();
};

export const fetchLatestPrices = async (tokenIds: string[]) => {
  const prices = await Promise.all(
    tokenIds.map(id => pollClient.getTokenPrice(id))
  );
  return prices.filter(Boolean);
};

export const subscribeToMarketEvents = async (callback: (event: any) => void) => {
  const handlerId = `handler_${Date.now()}`;
  pollClient.onEvent(handlerId, callback);
  await pollClient.startPolling();
  return () => pollClient.offEvent(handlerId);
};