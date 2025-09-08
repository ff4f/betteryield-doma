import { create } from 'zustand';

interface MarketFilters {
  tlds: string[];
  keyword: string;
  length: [number, number];
  price: [number, number];
}

interface MarketSlice {
  filters: MarketFilters;
  pagination: {
    page: number;
    pageSize: number;
  };
  setFilters: (filters: Partial<MarketFilters>) => void;
  resetFilters: () => void;
  setPage: (page: number) => void;
}

const defaultFilters: MarketFilters = {
  tlds: [],
  keyword: "",
  length: [1, 20],
  price: [0, 10000],
};

export const useMarketSlice = create<MarketSlice>((set) => ({
  filters: defaultFilters,
  pagination: {
    page: 1,
    pageSize: 20,
  },
  
  setFilters: (newFilters) => set((state) => ({
    filters: { ...state.filters, ...newFilters },
    pagination: { ...state.pagination, page: 1 }, // Reset to first page
  })),
  
  resetFilters: () => set({
    filters: defaultFilters,
    pagination: { page: 1, pageSize: 20 },
  }),
  
  setPage: (page) => set((state) => ({
    pagination: { ...state.pagination, page },
  })),
}));