import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { TrendingUp, TrendingDown, BarChart3, Play, Square, Clock, DollarSign, Target, AlertTriangle } from 'lucide-react';
import { useAccount } from 'wagmi';
import * as Comlink from 'comlink';
import type { BacktestConfig, BacktestResult, BacktestWorker } from '@/workers/backtest.worker';

interface BacktestPanelProps {
  domains?: {
    name: string;
    tld: string;
    currentPrice: number;
    priceHistory: { date: string; price: number; volume?: number }[];
  }[];
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const formatPercentage = (value: number) => {
  return `${(value * 100).toFixed(2)}%`;
};

const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleDateString();
};

export const BacktestPanel = ({ domains = [] }: BacktestPanelProps) => {
  const { address } = useAccount();
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const workerRef = useRef<Comlink.Remote<BacktestWorker> | null>(null);
  
  // Backtest configuration
  const [config, setConfig] = useState<Partial<BacktestConfig>>({
    startDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 1 year ago
    endDate: new Date().toISOString().split('T')[0], // today
    initialBalance: 10000,
    rebalanceFrequency: 'monthly',
    strategy: 'equal_weight',
    fees: {
      trading: 0.001, // 0.1%
      management: 0.01 // 1% annual
    },
    slippage: 0.001 // 0.1%
  });

  // Initialize worker
  useEffect(() => {
    const initWorker = async () => {
      try {
        const worker = new Worker(
          new URL('../workers/backtest.worker.ts', import.meta.url),
          { type: 'module' }
        );
        workerRef.current = Comlink.wrap<BacktestWorker>(worker);
      } catch (error) {
        console.error('Failed to initialize backtest worker:', error);
        setError('Failed to initialize backtest engine');
      }
    };

    initWorker();

    return () => {
      if (workerRef.current) {
        workerRef.current[Comlink.releaseProxy]();
      }
    };
  }, []);

  const convertDomainsToAssets = (domains: BacktestPanelProps['domains']): BacktestConfig['assets'] => {
    if (!domains || domains.length === 0) return [];
    
    return domains.map(domain => ({
      symbol: `${domain.name}.${domain.tld}`,
      weight: 1 / domains.length, // Equal weight initially
      priceHistory: domain.priceHistory.map(p => ({
        timestamp: new Date(p.date).getTime(),
        price: p.price,
        volume: p.volume || 0
      }))
    }));
  };

  const runBacktest = async () => {
    if (!workerRef.current || !config.startDate || !config.endDate || !config.initialBalance) {
      setError('Invalid configuration');
      return;
    }

    const assets = convertDomainsToAssets(domains);
    if (assets.length === 0) {
      setError('No domains available for backtesting');
      return;
    }

    setIsRunning(true);
    setProgress(0);
    setError(null);
    setResult(null);

    try {
      const backtestConfig: BacktestConfig = {
        ...config,
        assets,
      } as BacktestConfig;

      const result = await workerRef.current.runBacktest(
        backtestConfig,
        (progress: number) => setProgress(progress)
      );

      setResult(result);
    } catch (error) {
      console.error('Backtest failed:', error);
      setError(error instanceof Error ? error.message : 'Backtest failed');
    } finally {
      setIsRunning(false);
      setProgress(0);
    }
  };

  const cancelBacktest = async () => {
    if (workerRef.current) {
      await workerRef.current.cancelBacktest();
      setIsRunning(false);
      setProgress(0);
    }
  };

  if (!address) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Backtest Engine
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Connect wallet to access backtesting</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Backtest Engine
          {isRunning && <Badge variant="secondary">Running</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="config" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="config">Configuration</TabsTrigger>
            <TabsTrigger value="results" disabled={!result}>Results</TabsTrigger>
            <TabsTrigger value="analysis" disabled={!result}>Analysis</TabsTrigger>
          </TabsList>
          
          <TabsContent value="config" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={config.startDate}
                  onChange={(e) => setConfig(prev => ({ ...prev, startDate: e.target.value }))}
                  disabled={isRunning}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">End Date</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={config.endDate}
                  onChange={(e) => setConfig(prev => ({ ...prev, endDate: e.target.value }))}
                  disabled={isRunning}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="initialBalance">Initial Balance ($)</Label>
                <Input
                  id="initialBalance"
                  type="number"
                  value={config.initialBalance}
                  onChange={(e) => setConfig(prev => ({ ...prev, initialBalance: Number(e.target.value) }))}
                  disabled={isRunning}
                  min="1000"
                  step="1000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="strategy">Strategy</Label>
                <Select
                  value={config.strategy}
                  onValueChange={(value) => setConfig(prev => ({ ...prev, strategy: value as BacktestConfig['strategy'] }))}
                  disabled={isRunning}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="equal_weight">Equal Weight</SelectItem>
                    <SelectItem value="market_cap">Market Cap Weighted</SelectItem>
                    <SelectItem value="momentum">Momentum</SelectItem>
                    <SelectItem value="mean_reversion">Mean Reversion</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="rebalanceFrequency">Rebalance Frequency</Label>
              <Select
                value={config.rebalanceFrequency}
                onValueChange={(value) => setConfig(prev => ({ ...prev, rebalanceFrequency: value as BacktestConfig['rebalanceFrequency'] }))}
                disabled={isRunning}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {domains.length > 0 && (
              <div className="space-y-2">
                <Label>Domains ({domains.length})</Label>
                <div className="flex flex-wrap gap-2">
                  {domains.slice(0, 5).map((domain, index) => (
                    <Badge key={index} variant="outline">
                      {domain.name}.{domain.tld}
                    </Badge>
                  ))}
                  {domains.length > 5 && (
                    <Badge variant="secondary">+{domains.length - 5} more</Badge>
                  )}
                </div>
              </div>
            )}

            {isRunning && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Progress</span>
                  <span className="text-sm text-muted-foreground">{progress.toFixed(0)}%</span>
                </div>
                <Progress value={progress} className="w-full" />
              </div>
            )}

            {error && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                <div className="flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="text-sm font-medium">Error</span>
                </div>
                <p className="text-sm text-destructive/80 mt-1">{error}</p>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                onClick={runBacktest}
                disabled={isRunning || domains.length === 0}
                className="flex-1"
              >
                {isRunning ? (
                  <>
                    <Square className="h-4 w-4 mr-2" />
                    Running...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Run Backtest
                  </>
                )}
              </Button>
              {isRunning && (
                <Button variant="outline" onClick={cancelBacktest}>
                  Cancel
                </Button>
              )}
            </div>
          </TabsContent>

          <TabsContent value="results" className="space-y-4">
            {result && (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium">Total Return</span>
                      </div>
                      <div className="text-2xl font-bold text-green-600">
                        {formatPercentage(result.totalReturn)}
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium">Sharpe Ratio</span>
                      </div>
                      <div className="text-2xl font-bold text-blue-600">
                        {result.sharpeRatio.toFixed(2)}
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2">
                        <TrendingDown className="h-4 w-4 text-red-600" />
                        <span className="text-sm font-medium">Max Drawdown</span>
                      </div>
                      <div className="text-2xl font-bold text-red-600">
                        {formatPercentage(result.maxDrawdown)}
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4 text-purple-600" />
                        <span className="text-sm font-medium">Win Rate</span>
                      </div>
                      <div className="text-2xl font-bold text-purple-600">
                        {formatPercentage(result.winRate)}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Portfolio Performance</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={result.portfolioHistory.map(p => ({
                        date: formatDate(p.timestamp),
                        value: p.value
                      }))}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis tickFormatter={formatCurrency} />
                        <Tooltip formatter={(value) => [formatCurrency(value as number), 'Portfolio Value']} />
                        <Area type="monotone" dataKey="value" stroke="#8884d8" fill="#8884d8" fillOpacity={0.3} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          <TabsContent value="analysis" className="space-y-4">
            {result && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Performance Metrics</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span>Annualized Return</span>
                        <span className="font-mono">{formatPercentage(result.annualizedReturn)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Volatility</span>
                        <span className="font-mono">{formatPercentage(result.volatility)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Calmar Ratio</span>
                        <span className="font-mono">{result.metrics.calmarRatio.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Sortino Ratio</span>
                        <span className="font-mono">{result.metrics.sortinoRatio.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Information Ratio</span>
                        <span className="font-mono">{result.metrics.informationRatio.toFixed(2)}</span>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle>Trade Statistics</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span>Total Trades</span>
                        <span className="font-mono">{result.trades.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Win Rate</span>
                        <span className="font-mono">{formatPercentage(result.winRate)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Beta</span>
                        <span className="font-mono">{result.metrics.beta.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Alpha</span>
                        <span className="font-mono">{formatPercentage(result.metrics.alpha)}</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {result.trades.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Recent Trades</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {result.trades.slice(-10).reverse().map((trade, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                            <div className="flex items-center gap-2">
                              {trade.action === 'buy' ? (
                                <TrendingUp className="h-4 w-4 text-green-600" />
                              ) : (
                                <TrendingDown className="h-4 w-4 text-red-600" />
                              )}
                              <span className="font-medium">{trade.action.toUpperCase()}</span>
                              <span className="text-sm text-muted-foreground">{trade.asset}</span>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-mono">{formatCurrency(trade.price)}</div>
                              <div className="text-xs text-muted-foreground">{formatDate(trade.timestamp)}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};