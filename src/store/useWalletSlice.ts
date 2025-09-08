import { create } from 'zustand';
import { WalletState } from '@/types';

interface WalletSlice extends WalletState {
  connect: () => Promise<void>;
  disconnect: () => void;
}

const DOMA_TESTNET_CONFIG = {
  chainId: '0x17CC4', // 97476 in hex
  chainName: 'Doma Testnet',
  nativeCurrency: {
    name: 'Test ETH',
    symbol: 'ETH',
    decimals: 18,
  },
  rpcUrls: ['https://rpc-testnet.doma.xyz'],
  blockExplorerUrls: ['https://explorer-testnet.doma.xyz'],
};

export const useWalletSlice = create<WalletSlice>((set, get) => ({
  connected: false,
  address: null,
  chainLabel: "Doma Testnet (97476)",
  
  connect: async () => {
    try {
      if (!window.ethereum) {
        throw new Error('MetaMask not installed');
      }

      // Add Doma Testnet to MetaMask
      try {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [DOMA_TESTNET_CONFIG],
        });
      } catch (addError: any) {
        // Chain might already exist, try to switch
        if (addError.code === 4902) {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: DOMA_TESTNET_CONFIG.chainId }],
          });
        }
      }

      // Request account access
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });

      if (accounts.length > 0) {
        set({ 
          connected: true, 
          address: accounts[0]
        });
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      throw error;
    }
  },
  
  disconnect: () => set({ 
    connected: false, 
    address: null 
  }),
}));

// Auto-connect if already connected
if (typeof window !== 'undefined' && window.ethereum) {
  window.ethereum.request({ method: 'eth_accounts' })
    .then((accounts: string[]) => {
      if (accounts.length > 0) {
        useWalletSlice.getState().connect();
      }
    })
    .catch(console.error);

  // Listen for account changes
  window.ethereum.on('accountsChanged', (accounts: string[]) => {
    if (accounts.length === 0) {
      useWalletSlice.getState().disconnect();
    } else {
      useWalletSlice.setState({ address: accounts[0] });
    }
  });

  // Listen for chain changes
  window.ethereum.on('chainChanged', () => {
    window.location.reload();
  });
}