import { create } from 'zustand';
import { RebalanceItem, ExecutionStep, TargetWeights, RebalanceConstraints } from '@/types';

interface RebalanceSlice {
  targetWeights: TargetWeights;
  constraints: RebalanceConstraints;
  keyword: string;
  suggestedSells: RebalanceItem[];
  suggestedBuys: RebalanceItem[];
  executionState: "idle" | "approving" | "posting" | "confirmed" | "error";
  lastExecution: ExecutionStep[];
  selection: {
    sells: Set<string>;
    buys: Set<string>;
  };
  
  setTargetWeights: (weights: TargetWeights) => void;
  setConstraints: (constraints: RebalanceConstraints) => void;
  setKeyword: (keyword: string) => void;
  setSuggestedSells: (sells: RebalanceItem[]) => void;
  setSuggestedBuys: (buys: RebalanceItem[]) => void;
  setExecutionState: (state: RebalanceSlice['executionState']) => void;
  setLastExecution: (steps: ExecutionStep[]) => void;
  toggleSellSelection: (id: string) => void;
  toggleBuySelection: (id: string) => void;
}

export const useRebalanceSlice = create<RebalanceSlice>((set) => ({
  targetWeights: { com: 50, ai: 30, others: 20 },
  constraints: { maxLength: 10, maxSlippageBps: 500, budget: 50000 },
  keyword: "",
  suggestedSells: [],
  suggestedBuys: [],
  executionState: "idle",
  lastExecution: [],
  selection: {
    sells: new Set<string>(),
    buys: new Set<string>()
  },
  
  setTargetWeights: (targetWeights) => set({ targetWeights }),
  setConstraints: (constraints) => set({ constraints }),
  setKeyword: (keyword) => set({ keyword }),
  setSuggestedSells: (suggestedSells) => set({ suggestedSells }),
  setSuggestedBuys: (suggestedBuys) => set({ suggestedBuys }),
  setExecutionState: (executionState) => set({ executionState }),
  setLastExecution: (lastExecution) => set({ lastExecution }),
  
  toggleSellSelection: (id) => set((state) => {
    const newSells = new Set(state.selection.sells);
    if (newSells.has(id)) {
      newSells.delete(id);
    } else {
      newSells.add(id);
    }
    return {
      selection: {
        ...state.selection,
        sells: newSells
      }
    };
  }),
  
  toggleBuySelection: (id) => set((state) => {
    const newBuys = new Set(state.selection.buys);
    if (newBuys.has(id)) {
      newBuys.delete(id);
    } else {
      newBuys.add(id);
    }
    return {
      selection: {
        ...state.selection,
        buys: newBuys
      }
    };
  }),
}));