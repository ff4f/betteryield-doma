import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Progress } from './ui/progress';
import { TrendingUp, TrendingDown, BarChart3, Calendar, DollarSign, Target } from 'lucide-react';
import { BacktestResult, calculateUplift } from '../lib/backtest';
import { useBacktestPeriods, useBacktestRunner } from '../hooks/useBacktestQuery';


interface BacktestResultsProps {
  className?: string;
}

export function BacktestResults({ className }: BacktestResultsProps) {
  const periods = useBacktestPeriods();
  const { runBacktest, isRunning, results, error } = useBacktestRunner();
  const [selectedPeriod, setSelectedPeriod] = React.useState<'30' | '90' | '180'>('30');

  const handleRunBacktest = (period: '30' | '90' | '180') => {
    setSelectedPeriod(period);
    const config = period === '30' ? periods.last30Days : 
                  period === '90' ? periods.last90Days : 
                  periods.last180Days;
    runBacktest(config, ['eth', 'com', 'xyz']);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${(value * 100).toFixed(2)}%`;
  };

  const uplift = results ? calculateUplift(results.baseline, results.optimizer) : null;

  return (
    <div className={className}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Backtest Results
          </CardTitle>
          <CardDescription>
            Historical performance comparison: Buy & Hold vs Better Yield Optimizer
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Period Selection */}
          <div className="flex gap-2">
            <Button
              variant={selectedPeriod === '30' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleRunBacktest('30')}
              disabled={isRunning}
            >
              <Calendar className="h-4 w-4 mr-1" />
              30 Days
            </Button>
            <Button
              variant={selectedPeriod === '90' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleRunBacktest('90')}
              disabled={isRunning}
            >
              <Calendar className="h-4 w-4 mr-1" />
              90 Days
            </Button>
            <Button
              variant={selectedPeriod === '180' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleRunBacktest('180')}
              disabled={isRunning}
            >
              <Calendar className="h-4 w-4 mr-1" />
              180 Days
            </Button>
          </div>

          {/* Loading State */}
          {isRunning && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <span className="text-sm text-muted-foreground">Running backtest simulation...</span>
              </div>
              <Progress value={33} className="w-full" />
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="p-4 border border-destructive/20 bg-destructive/10 rounded-lg">
              <p className="text-sm text-destructive">Error: {error}</p>
            </div>
          )}

          {/* Results */}
          {results && uplift && (
            <Tabs defaultValue="summary" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="summary">Summary</TabsTrigger>
                <TabsTrigger value="performance">Performance</TabsTrigger>
                <TabsTrigger value="trades">Trades</TabsTrigger>
              </TabsList>

              <TabsContent value="summary" className="space-y-4">
                {/* Key Metrics Comparison */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">Total Return</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Buy & Hold</span>
                          <span className="text-sm font-medium">
                            {formatPercentage(results.baseline.totalReturn)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Better Yield</span>
                          <span className="text-sm font-medium text-green-600">
                            {formatPercentage(results.optimizer.totalReturn)}
                          </span>
                        </div>
                        <div className="pt-2 border-t">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium">Uplift</span>
                            <div className="flex items-center gap-1">
                              {uplift.totalReturnUplift > 0 ? (
                                <TrendingUp className="h-3 w-3 text-green-600" />
                              ) : (
                                <TrendingDown className="h-3 w-3 text-red-600" />
                              )}
                              <span className={`text-sm font-medium ${
                                uplift.totalReturnUplift > 0 ? 'text-green-600' : 'text-red-600'
                              }`}>
                                {formatPercentage(Math.abs(uplift.totalReturnUplift))}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">Final Value</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Buy & Hold</span>
                          <span className="text-sm font-medium">
                            {formatCurrency(results.baseline.finalValue)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Better Yield</span>
                          <span className="text-sm font-medium text-green-600">
                            {formatCurrency(results.optimizer.finalValue)}
                          </span>
                        </div>
                        <div className="pt-2 border-t">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium">Difference</span>
                            <span className={`text-sm font-medium ${
                              uplift.finalValueUplift > 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {uplift.finalValueUplift > 0 ? '+' : ''}{formatCurrency(uplift.finalValueUplift)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">Sharpe Ratio</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Buy & Hold</span>
                          <span className="text-sm font-medium">
                            {results.baseline.sharpeRatio.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Better Yield</span>
                          <span className="text-sm font-medium text-green-600">
                            {results.optimizer.sharpeRatio.toFixed(2)}
                          </span>
                        </div>
                        <div className="pt-2 border-t">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium">Improvement</span>
                            <span className={`text-sm font-medium ${
                              uplift.sharpeRatioUplift > 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {uplift.sharpeRatioUplift > 0 ? '+' : ''}{uplift.sharpeRatioUplift.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Uplift Highlight */}
                <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-green-800">Better Yield Advantage</h3>
                        <p className="text-sm text-green-600">
                          {uplift.relativeUplift > 0 ? '+' : ''}{uplift.relativeUplift.toFixed(1)}% better performance
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-green-800">
                          {formatCurrency(Math.abs(uplift.finalValueUplift))}
                        </div>
                        <div className="text-sm text-green-600">additional value</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="performance" className="space-y-4">
                {/* Portfolio Value Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Portfolio Value Over Time</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-64 flex items-center justify-center bg-muted/20 rounded">
                      <div className="text-center">
                        <BarChart3 className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">
                          Portfolio performance chart
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Baseline: {formatCurrency(results.baseline.portfolioValues[0]?.value || 0)} → {formatCurrency(results.baseline.finalValue)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Optimizer: {formatCurrency(results.optimizer.portfolioValues[0]?.value || 0)} → {formatCurrency(results.optimizer.finalValue)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Risk Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">Max Drawdown</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-xs text-muted-foreground">Buy & Hold</span>
                          <span className="text-sm font-medium text-red-600">
                            -{formatPercentage(results.baseline.maxDrawdown)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-xs text-muted-foreground">Better Yield</span>
                          <span className="text-sm font-medium text-red-600">
                            -{formatPercentage(results.optimizer.maxDrawdown)}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">Volatility</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-xs text-muted-foreground">Buy & Hold</span>
                          <span className="text-sm font-medium">
                            {formatPercentage(results.baseline.volatility)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-xs text-muted-foreground">Better Yield</span>
                          <span className="text-sm font-medium">
                            {formatPercentage(results.optimizer.volatility)}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="trades" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Trading Activity</CardTitle>
                    <CardDescription>
                      Recent trades from the optimizer strategy
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {results.optimizer.trades.slice(-10).reverse().map((trade, index) => (
                        <div key={index} className="flex items-center justify-between p-2 border rounded">
                          <div className="flex items-center gap-2">
                            <Badge variant={trade.action === 'buy' ? 'default' : 'secondary'}>
                              {trade.action.toUpperCase()}
                            </Badge>
                            <span className="text-sm font-medium">{trade.domain}</span>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-medium">
                              {formatCurrency(trade.price * trade.quantity)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {trade.quantity} @ {formatCurrency(trade.price)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}

          {/* Initial State */}
          {!results && !isRunning && !error && (
            <div className="text-center py-8">
              <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Ready to Run Backtest</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Select a time period above to compare Better Yield performance against buy & hold strategy
              </p>
              <Button onClick={() => handleRunBacktest('30')}>
                Run 30-Day Backtest
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}