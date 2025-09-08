import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AllocationChart } from "@/components/AllocationChart";
import { PnLSparkline } from "@/components/PnLSparkline";
import { BacktestResults } from "@/components/BacktestResults";
import { OptimizerPanel } from "@/components/OptimizerPanel";
import { BacktestPanel } from "@/components/BacktestPanel";
import { StandingIntents } from "@/components/StandingIntents";
import { PortfolioSkeleton, ErrorState } from "@/components/LoadingStates";
import { usePortfolioQuery } from "@/hooks/usePortfolioQuery";
import { usePoller } from "@/hooks/usePoller";
import { orderbookSDK } from "@/lib/orderbook";
import { useAccount, useWalletClient } from "wagmi";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  PieChart,
  Eye,
  ExternalLink,
  Brain,
  BarChart3,
  Target
} from "lucide-react";

export default function Portfolio() {
  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();
  const { data: portfolio, isLoading, error } = usePortfolioQuery();
  
  // Start the event poller
  usePoller();

  const handleListDomain = async (tokenId: string, price: number) => {
    if (!address || !walletClient) return;
    
    try {
      await orderbookSDK.createListing({
        tokenId,
        price,
        currency: 'WETH'
      }, walletClient);
    } catch (error) {
      console.error('Failed to list domain:', error);
    }
  };

  if (isLoading) {
    return <PortfolioSkeleton />;
  }

  if (error) {
    return (
      <ErrorState
        title="Failed to load portfolio"
        message="Unable to fetch your portfolio data. Please check your connection and try again."
        onRetry={() => window.location.reload()}
      />
    );
  }

  const totalValue = portfolio?.holdings.reduce((sum, holding) => sum + 2500, 0) || 0; // Mock value
  const totalHoldings = portfolio?.holdings.length || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Portfolio</h1>
          <p className="text-muted-foreground">Track and optimize your domain holdings</p>
        </div>
        
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Value</p>
                <p className="text-2xl font-bold">${totalValue.toLocaleString()}</p>
              </div>
              <DollarSign className="h-8 w-8 text-primary" />
            </div>
            <div className="mt-4">
              <PnLSparkline />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Holdings</p>
                <p className="text-2xl font-bold">{totalHoldings}</p>
              </div>
              <PieChart className="h-8 w-8 text-secondary" />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Across {Object.keys(portfolio?.allocation || {}).length} TLDs
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Realized P&L</p>
                <p className={`text-2xl font-bold ${((portfolio?.pnl as any)?.realized || (portfolio?.pnl as any)?.realizedPnL || 0) >= 0 ? 'text-success' : 'text-destructive'}`}>
                    ${Math.abs((portfolio?.pnl as any)?.realized || (portfolio?.pnl as any)?.realizedPnL || 0).toLocaleString()}
                  </p>
                </div>
                {((portfolio?.pnl as any)?.realized || (portfolio?.pnl as any)?.realizedPnL || 0) >= 0 ? 
                  <TrendingUp className="h-8 w-8 text-success" /> : 
                  <TrendingDown className="h-8 w-8 text-destructive" />
                }
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {((portfolio?.pnl as any)?.realized || (portfolio?.pnl as any)?.realizedPnL || 0) >= 0 ? 'Profit' : 'Loss'} from closed positions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Unrealized P&L</p>
                <p className={`text-2xl font-bold ${((portfolio?.pnl as any)?.unrealized || (portfolio?.pnl as any)?.unrealizedPnL || 0) >= 0 ? 'text-success' : 'text-destructive'}`}>
                    ${Math.abs((portfolio?.pnl as any)?.unrealized || (portfolio?.pnl as any)?.unrealizedPnL || 0).toLocaleString()}
                  </p>
                </div>
                {((portfolio?.pnl as any)?.unrealized || (portfolio?.pnl as any)?.unrealizedPnL || 0) >= 0 ? 
                  <TrendingUp className="h-8 w-8 text-success" /> : 
                  <TrendingDown className="h-8 w-8 text-destructive" />
              }
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Current position value
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <PieChart className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="optimizer" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            AI Optimizer
          </TabsTrigger>
          <TabsTrigger value="backtest" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Backtest
          </TabsTrigger>
          <TabsTrigger value="intents" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Intents
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Analytics
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-6">
          {/* Charts and Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Allocation Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Allocation by TLD</CardTitle>
              </CardHeader>
              <CardContent>
                <AllocationChart />
              </CardContent>
            </Card>

            {/* Holdings Table */}
            <Card>
              <CardHeader>
                <CardTitle>Current Holdings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {portfolio?.holdings.slice(0, 8).map((holding) => (
                    <div
                      key={holding.tokenId}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/20 hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-medium">
                          .{holding.tld}
                        </div>
                        <div>
                          <p className="font-medium">{holding.name}.{holding.tld}</p>
                          <p className="text-xs text-muted-foreground">
                            Length: {holding.length} chars
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <p className="font-medium">
                            ${(Math.random() * 5000 + 1000).toFixed(0)}
                          </p>
                          <p className="text-xs text-muted-foreground">Est. Value</p>
                        </div>
                        
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleListDomain(holding.tokenId, Math.random() * 5000 + 1000)}
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  
                  {(portfolio?.holdings.length || 0) > 8 && (
                    <div className="text-center pt-2">
                      <Button variant="outline" size="sm">
                        View All {portfolio?.holdings.length} Holdings
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
          
          {/* Backtest Results */}
          <BacktestResults />
        </TabsContent>
        
        <TabsContent value="optimizer">
          <OptimizerPanel />
        </TabsContent>
        
        <TabsContent value="backtest">
          <BacktestPanel />
        </TabsContent>
        
        <TabsContent value="intents">
          <StandingIntents />
        </TabsContent>
        
        <TabsContent value="analytics">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Performance Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Total Return</span>
                    <span className="font-medium text-green-600">+24.5%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Sharpe Ratio</span>
                    <span className="font-medium">1.42</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Max Drawdown</span>
                    <span className="font-medium text-red-600">-8.3%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Volatility</span>
                    <span className="font-medium">15.2%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Risk Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Beta</span>
                    <span className="font-medium">0.85</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Alpha</span>
                    <span className="font-medium text-green-600">+3.2%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">VaR (95%)</span>
                    <span className="font-medium">-$1,250</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Correlation</span>
                    <span className="font-medium">0.72</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}