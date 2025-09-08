import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { WagmiProvider } from 'wagmi';
import { RainbowKitProvider, getDefaultConfig } from '@rainbow-me/rainbowkit';
import '@rainbow-me/rainbowkit/styles.css';
import { Layout } from "@/components/Layout";
import { ToastProvider } from "@/components/GlobalToast";
import { ChainGate } from "@/components/ChainGate";
import { domaTestnet } from "@/lib/chain";
import Landing from "./pages/Landing";
import Portfolio from "./pages/Portfolio";
import Market from "./pages/Market";
import Rebalance from "./pages/Rebalance";
import Orders from "./pages/Orders";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 10, // 10 minutes
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

// Wagmi configuration
const wagmiConfig = getDefaultConfig({
  appName: 'BetterYield - Doma Portfolio Optimizer',
  projectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || 'betteryield-doma',
  chains: [domaTestnet],
  ssr: false,
});

// Protected routes that require wallet connection and correct chain
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => (
  <ChainGate>
    <Layout>{children}</Layout>
  </ChainGate>
);

const App = () => (
  <WagmiProvider config={wagmiConfig}>
    <QueryClientProvider client={queryClient}>
      <RainbowKitProvider
        showRecentTransactions={true}
        coolMode={true}
      >
        <TooltipProvider>
          <ToastProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route 
                  path="/portfolio" 
                  element={
                    <ProtectedRoute>
                      <Portfolio />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/market" 
                  element={
                    <ProtectedRoute>
                      <Market />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/rebalance" 
                  element={
                    <ProtectedRoute>
                      <Rebalance />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/orders" 
                  element={
                    <ProtectedRoute>
                      <Orders />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/analytics" 
                  element={
                    <ProtectedRoute>
                      <Analytics />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/settings" 
                  element={
                    <ProtectedRoute>
                      <Settings />
                    </ProtectedRoute>
                  } 
                />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </TooltipProvider>
      </RainbowKitProvider>
    </QueryClientProvider>
  </WagmiProvider>
);

export default App;
