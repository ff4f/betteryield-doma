import { useAccount } from 'wagmi';

// Poll API types
export interface PollEvent {
  id: string;
  type: 'listing' | 'sale' | 'offer' | 'transfer' | 'mint';
  timestamp: number;
  domain: string;
  price?: string;
  from?: string;
  to?: string;
  transactionHash?: string;
  blockNumber?: number;
  metadata?: Record<string, any>;
}

export interface PollResponse {
  events: PollEvent[];
  lastProcessed: number;
  hasMore: boolean;
}

export interface PollApiConfig {
  baseUrl: string;
  apiKey?: string;
  pollInterval: number;
  maxRetries: number;
}

// Default configuration
const DEFAULT_CONFIG: PollApiConfig = {
  baseUrl: import.meta.env.VITE_POLL_API_URL || 'https://poll.doma.xyz/api',
  apiKey: import.meta.env.VITE_POLL_API_KEY,
  pollInterval: 5000, // 5 seconds
  maxRetries: 3,
};

class PollApiClient {
  private config: PollApiConfig;
  private lastProcessed: number = 0;
  private isPolling: boolean = false;
  private pollTimeout: NodeJS.Timeout | null = null;
  private retryCount: number = 0;
  private listeners: Set<(events: PollEvent[]) => void> = new Set();

  constructor(config: Partial<PollApiConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Start polling for events
   */
  startPolling(owner?: string): void {
    if (this.isPolling) {
      console.warn('Poll API: Already polling');
      return;
    }

    this.isPolling = true;
    this.retryCount = 0;
    console.log('Poll API: Starting to poll for events');
    this.poll(owner);
  }

  /**
   * Stop polling for events
   */
  stopPolling(): void {
    if (!this.isPolling) {
      return;
    }

    this.isPolling = false;
    if (this.pollTimeout) {
      clearTimeout(this.pollTimeout);
      this.pollTimeout = null;
    }
    console.log('Poll API: Stopped polling');
  }

  /**
   * Add event listener
   */
  addEventListener(listener: (events: PollEvent[]) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Get events since last processed timestamp
   */
  async getEvents(owner?: string, since?: number): Promise<PollResponse> {
    const params = new URLSearchParams();
    
    if (owner) {
      params.append('owner', owner);
    }
    
    if (since || this.lastProcessed) {
      params.append('since', (since || this.lastProcessed).toString());
    }

    const url = `${this.config.baseUrl}/events?${params.toString()}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.config.apiKey) {
      headers['Authorization'] = `Bearer ${this.config.apiKey}`;
    }

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        throw new Error(`Poll API error: ${response.status} ${response.statusText}`);
      }

      const data: PollResponse = await response.json();
      
      // Update last processed timestamp
      if (data.lastProcessed > this.lastProcessed) {
        this.lastProcessed = data.lastProcessed;
      }

      return data;
    } catch (error) {
      console.error('Poll API: Failed to fetch events:', error);
      throw error;
    }
  }

  /**
   * Submit proof of transaction
   */
  async submitProof(proof: {
    transactionHash: string;
    blockNumber: number;
    owner: string;
    domain: string;
    action: string;
    metadata?: Record<string, any>;
  }): Promise<{ success: boolean; proofId?: string }> {
    const url = `${this.config.baseUrl}/proof`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.config.apiKey) {
      headers['Authorization'] = `Bearer ${this.config.apiKey}`;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(proof),
      });

      if (!response.ok) {
        throw new Error(`Poll API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Poll API: Failed to submit proof:', error);
      throw error;
    }
  }

  /**
   * Get proof status
   */
  async getProofStatus(proofId: string): Promise<{
    status: 'pending' | 'verified' | 'failed';
    verifiedAt?: number;
    error?: string;
  }> {
    const url = `${this.config.baseUrl}/proof/${proofId}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.config.apiKey) {
      headers['Authorization'] = `Bearer ${this.config.apiKey}`;
    }

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        throw new Error(`Poll API error: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Poll API: Failed to get proof status:', error);
      throw error;
    }
  }

  /**
   * Internal polling method
   */
  private async poll(owner?: string): Promise<void> {
    if (!this.isPolling) {
      return;
    }

    try {
      const response = await this.getEvents(owner);
      
      if (response.events.length > 0) {
        // Notify all listeners
        this.listeners.forEach(listener => {
          try {
            listener(response.events);
          } catch (error) {
            console.error('Poll API: Listener error:', error);
          }
        });
      }

      // Reset retry count on successful poll
      this.retryCount = 0;

      // Schedule next poll
      this.scheduleNextPoll(owner);
    } catch (error) {
      console.error('Poll API: Polling error:', error);
      
      this.retryCount++;
      if (this.retryCount >= this.config.maxRetries) {
        console.error('Poll API: Max retries reached, stopping polling');
        this.stopPolling();
        return;
      }

      // Exponential backoff for retries
      const delay = Math.min(this.config.pollInterval * Math.pow(2, this.retryCount), 30000);
      this.pollTimeout = setTimeout(() => this.poll(owner), delay);
    }
  }

  /**
   * Schedule next poll
   */
  private scheduleNextPoll(owner?: string): void {
    if (!this.isPolling) {
      return;
    }

    this.pollTimeout = setTimeout(() => this.poll(owner), this.config.pollInterval);
  }

  /**
   * Get current configuration
   */
  getConfig(): PollApiConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<PollApiConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}

// Global client instance
let pollApiClient: PollApiClient | null = null;

/**
 * Get or create Poll API client instance
 */
export function getPollApiClient(config?: Partial<PollApiConfig>): PollApiClient {
  if (!pollApiClient) {
    pollApiClient = new PollApiClient(config);
  } else if (config) {
    pollApiClient.updateConfig(config);
  }
  return pollApiClient;
}

/**
 * React hook for using Poll API
 */
export function usePollApi() {
  const { address } = useAccount();
  const client = getPollApiClient();

  const startPolling = () => {
    if (address) {
      client.startPolling(address);
    }
  };

  const stopPolling = () => {
    client.stopPolling();
  };

  const addEventListener = (listener: (events: PollEvent[]) => void) => {
    return client.addEventListener(listener);
  };

  const submitProof = async (proof: {
    transactionHash: string;
    blockNumber: number;
    domain: string;
    action: string;
    metadata?: Record<string, any>;
  }) => {
    if (!address) {
      throw new Error('Wallet not connected');
    }

    return client.submitProof({
      ...proof,
      owner: address,
    });
  };

  return {
    startPolling,
    stopPolling,
    addEventListener,
    submitProof,
    getProofStatus: client.getProofStatus.bind(client),
    isConnected: !!address,
    address,
  };
}

export default PollApiClient;