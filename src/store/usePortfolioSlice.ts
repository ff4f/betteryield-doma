import { create } from 'zustand';
import { DomainToken } from '@/types/basic';
import { PnLData, PriceSnapshot } from '@/lib/pnl';

interface PortfolioSlice {
  holdings: DomainToken[];
  allocationByTld: Record<string, number>;
  pnl: PnLData;
  snapshots: PriceSnapshot[];
  setHoldings: (holdings: DomainToken[]) => void;
  setAllocation: (allocation: Record<string, number>) => void;
  setPnL: (pnl: PnLData) => void;
  setSnapshots: (snapshots: PriceSnapshot[]) => void;
}

export const usePortfolioSlice = create<PortfolioSlice>((set) => ({
  holdings: [],
  allocationByTld: {},
  pnl: { realized: 0, unrealized: 0 },
  snapshots: [],
  
  setHoldings: (holdings) => set({ holdings }),
  setAllocation: (allocationByTld) => set({ allocationByTld }),
  setPnL: (pnl) => set({ pnl }),
  setSnapshots: (snapshots) => set({ snapshots }),
}));