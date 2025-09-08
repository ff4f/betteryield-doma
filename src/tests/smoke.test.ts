import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Portfolio from '../pages/Portfolio';
import Market from '../pages/Market';
import { WalletButton } from '../components/WalletButton';
import { ProofTray } from '../components/ProofTray';
import { OptimizerPanel } from '../components/OptimizerPanel';
import { BacktestPanel } from '../components/BacktestPanel';
import { StandingIntents } from '../components/StandingIntents';
import React from 'react';

// Mock external dependencies
vi.mock('@/lib/subgraph', () => ({
  usePortfolioQuery: () => ({
    data: {
      holdings: [
        {
          tokenId: '1',
          name: 'test',
          tld: 'doma',
          length: 4,
          owner: '0x123'
        }
      ],
      totalValue: 1000,
      totalCount: 1
    },
    isLoading: false,
    error: null
  }),
  useMarketListingsQuery: () => ({
    data: {
      listings: [
        {
          id: '1',
          tokenId: '1',
          name: 'test',
          tld: 'doma',
          price: '1000',
          seller: '0x123',
          timestamp: Date.now()
        }
      ]
    },
    isLoading: false,
    error: null
  })
}));

vi.mock('@/lib/poll-api', () => ({
  usePollApi: () => ({
    startPolling: vi.fn(),
    stopPolling: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    isConnected: true,
    address: '0x123'
  })
}));

vi.mock('@/lib/orderbook', () => ({
  useOrderbook: () => ({
    createListing: vi.fn(),
    buyListing: vi.fn(),
    isLoading: false
  })
}));

vi.mock('wagmi', () => ({
  useAccount: () => ({
    address: '0x123',
    isConnected: true,
    isConnecting: false,
    isDisconnected: false
  }),
  useConnect: () => ({
    connect: vi.fn(),
    connectors: [],
    isLoading: false,
    error: null
  }),
  useDisconnect: () => ({
    disconnect: vi.fn()
  }),
  useWalletClient: () => ({
    data: {
      writeContract: vi.fn(),
      waitForTransactionReceipt: vi.fn()
    },
    isLoading: false,
    error: null
  }),
  useConfig: () => ({
    chains: [{ id: 97476, name: 'Doma Testnet' }],
    connectors: []
  }),
  useSwitchChain: () => ({
    switchChain: vi.fn(),
    isLoading: false,
    error: null
  }),
  WagmiProvider: ({ children }: { children: React.ReactNode }) => React.createElement('div', { 'data-testid': 'wagmi-provider' }, children)
}));

vi.mock('@rainbow-me/rainbowkit', () => ({
  ConnectButton: {
    Custom: ({ children }: { children: (props: any) => React.ReactNode }) => {
      const mockProps = {
        account: { displayName: '0x123...abc' },
        chain: { name: 'Doma Testnet', unsupported: false },
        openAccountModal: vi.fn(),
        openChainModal: vi.fn(),
        openConnectModal: vi.fn(),
        authenticationStatus: 'authenticated',
        mounted: true
      };
      return children(mockProps);
    }
  },
  RainbowKitProvider: ({ children }: { children: React.ReactNode }) => React.createElement('div', { 'data-testid': 'rainbowkit-provider' }, children)
}));

// Test wrapper component
const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return React.createElement(
    QueryClientProvider,
    { client: queryClient },
    React.createElement('div', { 'data-testid': 'test-wrapper' }, children)
  );
};

describe('Smoke Tests', () => {
  describe('Core Components', () => {
    it('should render WalletButton without crashing', () => {
      const { container } = render(
        React.createElement(
          TestWrapper,
          null,
          React.createElement(WalletButton)
        )
      );
      
      expect(container).toBeInTheDocument();
    });

    it('should render ProofTray without crashing', () => {
      const { container } = render(
        React.createElement(
          TestWrapper,
          null,
          React.createElement(ProofTray)
        )
      );
      
      // Should render without crashing
      expect(container).toBeInTheDocument();
    });

    it('should render OptimizerPanel without crashing', () => {
      const { container } = render(
        React.createElement(
          TestWrapper,
          null,
          React.createElement(OptimizerPanel)
        )
      );
      
      // Should render without crashing
      expect(container).toBeInTheDocument();
    });

    it('should render BacktestPanel without crashing', () => {
      const { container } = render(
        React.createElement(
          TestWrapper,
          null,
          React.createElement(BacktestPanel)
        )
      );
      
      // Should render without crashing
      expect(container).toBeInTheDocument();
    });

    it('should render StandingIntents without crashing', () => {
      render(
        React.createElement(
          TestWrapper,
          null,
          React.createElement(StandingIntents)
        )
      );
      
      // Should render standing intents content
      expect(screen.getByText('Standing Intents')).toBeInTheDocument();
    });
  });

  describe('Page Components', () => {
    it('should render Portfolio page without crashing', () => {
      render(
        React.createElement(
          TestWrapper,
          null,
          React.createElement(Portfolio)
        )
      );
      
      // Should render portfolio content
      expect(screen.getByText('Portfolio')).toBeInTheDocument();
    });

    it('should render Market page without crashing', () => {
      render(
        React.createElement(
          TestWrapper,
          null,
          React.createElement(Market)
        )
      );
      
      // Should render market content
      expect(screen.getByText('Market')).toBeInTheDocument();
    });
  });

  describe('Integration Tests', () => {
    it('should handle wallet connection state', () => {
      render(
        React.createElement(
          TestWrapper,
          null,
          React.createElement(WalletButton)
        )
      );
      
      // Should show connected state
      const button = screen.getByRole('button');
      expect(button).toHaveTextContent('0x123');
    });

    it('should display portfolio data', () => {
      render(
        React.createElement(
          TestWrapper,
          null,
          React.createElement(Portfolio)
        )
      );
      
      // Should show portfolio metrics
      expect(screen.getByText('Total Value')).toBeInTheDocument();
      expect(screen.getByText('Holdings')).toBeInTheDocument();
    });

    it('should display market listings', () => {
      render(
        React.createElement(
          TestWrapper,
          null,
          React.createElement(Market)
        )
      );
      
      // Should show market data
      expect(screen.getByText('Market')).toBeInTheDocument();
    });
  });

  describe('Error Boundaries', () => {
    it('should handle component errors gracefully', () => {
      // Mock console.error to avoid noise in test output
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      const ThrowError = () => {
        throw new Error('Test error');
      };
      
      expect(() => {
        render(
          React.createElement(
            TestWrapper,
            null,
            React.createElement(ThrowError)
          )
        );
      }).toThrow('Test error');
      
      consoleSpy.mockRestore();
    });
  });

  describe('Performance Tests', () => {
    it('should render components within reasonable time', async () => {
      const startTime = performance.now();
      
      render(
        React.createElement(
          TestWrapper,
          null,
          React.createElement(Portfolio)
        )
      );
      
      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      // Should render within 1 second
      expect(renderTime).toBeLessThan(1000);
    });
  });
});

// Utility function tests
describe('Utility Functions', () => {
  it('should format currency correctly', () => {
    const formatCurrency = (value: number) => {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
      }).format(value);
    };
    
    expect(formatCurrency(1000)).toBe('$1,000.00');
    expect(formatCurrency(0)).toBe('$0.00');
    expect(formatCurrency(-500)).toBe('-$500.00');
  });

  it('should calculate percentage changes correctly', () => {
    const calculatePercentageChange = (current: number, previous: number) => {
      if (previous === 0) return 0;
      return ((current - previous) / previous) * 100;
    };
    
    expect(calculatePercentageChange(110, 100)).toBe(10);
    expect(calculatePercentageChange(90, 100)).toBe(-10);
    expect(calculatePercentageChange(100, 0)).toBe(0);
  });

  it('should validate domain names correctly', () => {
    const isValidDomainName = (name: string) => {
      const regex = /^[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9]$|^[a-zA-Z0-9]$/;
      return regex.test(name) && name.length >= 1 && name.length <= 63;
    };
    
    expect(isValidDomainName('test')).toBe(true);
    expect(isValidDomainName('test-domain')).toBe(true);
    expect(isValidDomainName('a')).toBe(true);
    expect(isValidDomainName('-test')).toBe(false);
    expect(isValidDomainName('test-')).toBe(false);
    expect(isValidDomainName('')).toBe(false);
  });
});