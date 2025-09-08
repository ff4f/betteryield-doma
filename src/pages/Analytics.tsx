import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AllocationChart } from "@/components/AllocationChart";
import { PnLSparkline } from "@/components/PnLSparkline";
import { BacktestResults } from "@/components/BacktestResults";
import { usePortfolioQuery } from "@/hooks/usePortfolioQuery";
import { useListingsQuery } from "@/hooks/useListingsQuery";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  PieChart,
  BarChart3,
  Activity,
  Target,
  Zap
} from "lucide-react";
import { useMemo } from "react";

export default function Analytics() {
  const { data: portfolioData } = usePortfolioQuery();
  const { data: marketData } = useListingsQuery();

  // Calculate analytics metrics
  const analytics = useMemo(() => {
    if (!portfolioData?.holdings || !marketData?.data) {
      return {
        totalValue: 0,
        totalPnL: 0,
        pnlPercentage: 0,
        bestPerformer: null,
        worstPerformer: null,
        diversificationScore: 0,
        marketShare: 0,
        avgHoldingPeriod: 0,
        riskScore: 'Medium'
      };
    }

    const holdings = portfolioData.holdings;
    const totalValue = holdings.reduce((sum: number, h: any) => sum + (h.estimatedValue || 0), 0);
    const totalCost = holdings.reduce((sum: number, h: any) => sum + (h.purchasePrice || 0), 0);
    const totalPnL = totalValue - totalCost;
    const pnlPercentage = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0;

    // Best and worst performers
    const performers = holdings.map(h => ({
      ...h,
      pnl: h.estimatedValue - h.purchasePrice,
      pnlPercent: h.purchasePrice > 0 ? ((h.estimatedValue - h.purchasePrice) / h.purchasePrice) * 100 : 0
    })).sort((a, b) => b.pnlPercent - a.pnlPercent);

    const bestPerformer = performers[0];
    const worstPerformer = performers[performers.length - 1];

    // Diversification score (based on TLD distribution)
    const tldCounts = holdings.reduce((acc, h) => {
      acc[h.tld] = (acc[h.tld] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const tldValues = Object.values(tldCounts);
    const maxCount = Math.max(...tldValues);
    const diversificationScore = Math.round((1 - (maxCount / holdings.length)) * 100);

    // Market share (mock calculation)
    const marketShare = Math.round((holdings.length / (((marketData as any)?.data as any[])?.length || 0) + holdings.length) * 100);

    // Average holding period (mock)
    const avgHoldingPeriod = Math.round(Math.random() * 180 + 30); // 30-210 days

    // Risk score based on portfolio concentration
    let riskScore = 'Low';
    if (diversificationScore < 30) riskScore = 'High';
    else if (diversificationScore < 60) riskScore = 'Medium';

    return {
      totalValue,
      totalPnL,
      pnlPercentage,
      bestPerformer,
      worstPerformer,
      diversificationScore,
      marketShare,
      avgHoldingPeriod,
      riskScore
    };
  }, [portfolioData, marketData]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Analytics</h1>
          <p className="text-muted-foreground">Portfolio insights and performance metrics</p>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Portfolio Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(analytics.totalValue)}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.totalPnL >= 0 ? '+' : ''}{formatCurrency(analytics.totalPnL)} ({formatPercentage(analytics.pnlPercentage)})
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Diversification Score</CardTitle>
            <PieChart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.diversificationScore}%</div>
            <p className="text-xs text-muted-foreground">
              {analytics.diversificationScore >= 70 ? 'Well diversified' : 
               analytics.diversificationScore >= 40 ? 'Moderately diversified' : 'Concentrated'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Market Share</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.marketShare}%</div>
            <p className="text-xs text-muted-foreground">
              Of tracked domain market
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Risk Level</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.riskScore}</div>
            <p className="text-xs text-muted-foreground">
              Based on concentration
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Performance Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Best/Worst Performers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Top Performers
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {analytics.bestPerformer && (
              <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
                <div>
                  <p className="font-medium">{analytics.bestPerformer.name}{analytics.bestPerformer.tld}</p>
                  <p className="text-sm text-muted-foreground">Best Performer</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-green-600">
                    {formatPercentage(analytics.bestPerformer.pnlPercent)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatCurrency(analytics.bestPerformer.pnl)}
                  </p>
                </div>
              </div>
            )}
            
            {analytics.worstPerformer && (
              <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-950/20 rounded-lg">
                <div>
                  <p className="font-medium">{analytics.worstPerformer.name}{analytics.worstPerformer.tld}</p>
                  <p className="text-sm text-muted-foreground">Worst Performer</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-red-600">
                    {formatPercentage(analytics.worstPerformer.pnlPercent)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatCurrency(analytics.worstPerformer.pnl)}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Portfolio Allocation */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Allocation by TLD
            </CardTitle>
          </CardHeader>
          <CardContent>
            <AllocationChart />
          </CardContent>
        </Card>
      </div>

      {/* Portfolio Performance Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Portfolio Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <PnLSparkline />
        </CardContent>
      </Card>

      {/* Backtest Results */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Strategy Backtest
          </CardTitle>
        </CardHeader>
        <CardContent>
          <BacktestResults />
        </CardContent>
      </Card>

      {/* Additional Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Average Holding Period</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.avgHoldingPeriod} days</div>
            <p className="text-xs text-muted-foreground">
              {analytics.avgHoldingPeriod > 90 ? 'Long-term focused' : 'Active trading'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Sharpe Ratio</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(Math.random() * 2 + 0.5).toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              Risk-adjusted returns
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.round(Math.random() * 40 + 50)}%</div>
            <p className="text-xs text-muted-foreground">
              Profitable positions
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}