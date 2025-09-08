import { defineChain } from 'viem';

/**
 * Doma Testnet Chain Configuration
 * Based on official docs: https://docs.doma.xyz/api-reference/doma-network-information
 */
export const domaTestnet = defineChain({
  id: 97476,
  name: 'Doma Testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'Doma',
    symbol: 'DOMA',
  },
  rpcUrls: {
    default: {
      http: [import.meta.env.VITE_DOMA_RPC || 'https://rpc-testnet.doma.xyz'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Doma Testnet Explorer',
      url: import.meta.env.VITE_DOMA_EXPLORER_BASE || 'https://explorer-testnet.doma.xyz',
    },
  },
  testnet: true,
});

/**
 * CAIP-10 helpers for Doma ecosystem
 * Format: eip155:97476:<address>
 */
export const toCAIP10 = (evmAddress: string): string => {
  if (!evmAddress) throw new Error('EVM address is required');
  
  // Ensure address is checksummed and lowercased for consistency
  const normalizedAddress = evmAddress.toLowerCase();
  
  return `eip155:${domaTestnet.id}:${normalizedAddress}`;
};

export const fromCAIP10 = (caip10: string): string => {
  const parts = caip10.split(':');
  if (parts.length !== 3 || parts[0] !== 'eip155') {
    throw new Error('Invalid CAIP-10 format');
  }
  
  const chainId = parseInt(parts[1]);
  if (chainId !== domaTestnet.id) {
    throw new Error(`Invalid chain ID. Expected ${domaTestnet.id}, got ${chainId}`);
  }
  
  return parts[2];
};

/**
 * Chain validation helpers
 */
export const isDomaTestnet = (chainId: number): boolean => {
  return chainId === domaTestnet.id;
};

export const getExplorerUrl = (type: 'tx' | 'address', hash: string): string => {
  const baseUrl = import.meta.env.VITE_DOMA_EXPLORER_BASE || 'https://explorer-testnet.doma.xyz';
  return `${baseUrl}/${type}/${hash}`;
};

/**
 * Environment validation
 */
export const validateChainConfig = (): boolean => {
  const requiredEnvs = [
    'VITE_DOMA_CHAIN_ID',
    'VITE_DOMA_RPC',
    'VITE_DOMA_EXPLORER_BASE',
    'VITE_DOMA_GRAPHQL_URL',
    'VITE_DOMA_API_BASE'
  ];
  
  const missing = requiredEnvs.filter(env => !import.meta.env[env]);
  
  if (missing.length > 0) {
    console.warn('Missing Doma chain configuration:', missing);
    return false;
  }
  
  return true;
};

/**
 * Chain switching helper for wagmi
 */
export const switchToDomaTestnet = async (switchChain: any) => {
  try {
    await switchChain({ chainId: domaTestnet.id });
    return true;
  } catch (error) {
    console.error('Failed to switch to Doma Testnet:', error);
    return false;
  }
};