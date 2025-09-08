import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { ToastProvider } from "@/components/GlobalToast";
import { ChainGate } from "@/components/ChainGate";
import { WalletProvider } from "@/providers/WalletProvider";
import Landing from "./pages/Landing";
import Portfolio from "./pages/Portfolio";
import Market from "./pages/Market";
import Rebalance from "./pages/Rebalance";
import Orders from "./pages/Orders";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import DomaTransactionDemo from "./components/DomaTransactionDemo";



// Protected routes that require wallet connection and correct chain
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => (
  <ChainGate>
    <Layout>{children}</Layout>
  </ChainGate>
);

const App = () => (
  <WalletProvider>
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
                <Route 
                  path="/demo" 
                  element={
                    <ProtectedRoute>
                      <DomaTransactionDemo />
                    </ProtectedRoute>
                  } 
                />
                <Route path="*" element={<NotFound />} />
              </Routes>
        </BrowserRouter>
      </ToastProvider>
    </TooltipProvider>
  </WalletProvider>
);

export default App;
