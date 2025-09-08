import * as Comlink from 'comlink';
import { z } from 'zod';

// Types for backtest worker
const BacktestConfigSchema = z.object({
  startDate: z.string(),
  endDate: z.string(),
  initialBalance: z.number().positive(),
  rebalanceFrequency: z.enum(['daily', 'weekly', 'monthly']),
  strategy: z.enum(['equal_weight', 'market_cap', 'momentum', 'mean_reversion']),
  assets: z.array(z.object({
    symbol: z.string(),
    weight: z.number().min(0).max(1),
    priceHistory: z.array(z.object({
      timestamp: z.number(),
      price: z.number().positive(),
      volume: z.number().nonnegative()
    }))
  })),
  fees: z.object({
    trading: z.number().min(0).max(1), // percentage
    management: z.number().min(0).max(1) // annual percentage
  }),
  slippage: z.number().min(0).max(1) // percentage
});

const BacktestResultSchema = z.object({
  totalReturn: z.number(),
  annualizedReturn: z.number(),
  volatility: z.number(),
  sharpeRatio: z.number(),
  maxDrawdown: z.number(),
  winRate: z.number(),
  trades: z.array(z.object({
    timestamp: z.number(),
    asset: z.string(),
    action: z.enum(['buy', 'sell']),
    quantity: z.number(),
    price: z.number(),
    fees: z.number(),
    portfolioValue: z.number()
  })),
  portfolioHistory: z.array(z.object({
    timestamp: z.number(),
    value: z.number(),
    holdings: z.record(z.number())
  })),
  metrics: z.object({
    calmarRatio: z.number(),
    sortinoRatio: z.number(),
    beta: z.number(),
    alpha: z.number(),
    informationRatio: z.number()
  })
});

export type BacktestConfig = z.infer<typeof BacktestConfigSchema>;
export type BacktestResult = z.infer<typeof BacktestResultSchema>;

/**
 * Backtest Worker Class
 * Handles portfolio backtesting computations in a separate thread
 */
class BacktestWorker {
  private isRunning = false;
  private shouldCancel = false;

  /**
   * Run portfolio backtest simulation
   */
  async runBacktest(
    config: BacktestConfig,
    onProgress?: (progress: number) => void
  ): Promise<BacktestResult> {
    try {
      // Validate input
      const validConfig = BacktestConfigSchema.parse(config);
      
      this.isRunning = true;
      this.shouldCancel = false;

      // Initialize portfolio state
      let portfolioValue = validConfig.initialBalance;
      let holdings: Record<string, number> = {};
      const trades: BacktestResult['trades'] = [];
      const portfolioHistory: BacktestResult['portfolioHistory'] = [];

      // Calculate rebalance dates
      const rebalanceDates = this.calculateRebalanceDates(
        validConfig.startDate,
        validConfig.endDate,
        validConfig.rebalanceFrequency
      );

      const totalSteps = rebalanceDates.length;
      let currentStep = 0;

      // Run simulation for each rebalance period
      for (const rebalanceDate of rebalanceDates) {
        if (this.shouldCancel) {
          throw new Error('Backtest cancelled');
        }

        // Get asset prices at rebalance date
        const assetPrices = this.getAssetPricesAtDate(
          validConfig.assets,
          rebalanceDate
        );

        // Calculate target weights based on strategy
        const targetWeights = this.calculateTargetWeights(
          validConfig.strategy,
          validConfig.assets,
          rebalanceDate
        );

        // Rebalance portfolio
        const rebalanceResult = this.rebalancePortfolio(
          holdings,
          portfolioValue,
          targetWeights,
          assetPrices,
          validConfig.fees,
          validConfig.slippage
        );

        holdings = rebalanceResult.newHoldings;
        portfolioValue = rebalanceResult.newValue;
        trades.push(...rebalanceResult.trades.map(trade => ({
          ...trade,
          timestamp: rebalanceDate
        })));

        // Record portfolio state
        portfolioHistory.push({
          timestamp: rebalanceDate,
          value: portfolioValue,
          holdings: { ...holdings }
        });

        // Update progress
        currentStep++;
        if (onProgress) {
          onProgress((currentStep / totalSteps) * 100);
        }

        // Yield control to prevent blocking
        await new Promise(resolve => setTimeout(resolve, 0));
      }

      // Calculate performance metrics
      const metrics = this.calculateMetrics(
        portfolioHistory,
        validConfig.initialBalance
      );

      const result: BacktestResult = {
        totalReturn: (portfolioValue - validConfig.initialBalance) / validConfig.initialBalance,
        annualizedReturn: metrics.annualizedReturn,
        volatility: metrics.volatility,
        sharpeRatio: metrics.sharpeRatio,
        maxDrawdown: metrics.maxDrawdown,
        winRate: metrics.winRate,
        trades,
        portfolioHistory,
        metrics: {
          calmarRatio: metrics.calmarRatio,
          sortinoRatio: metrics.sortinoRatio,
          beta: metrics.beta,
          alpha: metrics.alpha,
          informationRatio: metrics.informationRatio
        }
      };

      this.isRunning = false;
      return BacktestResultSchema.parse(result);

    } catch (error) {
      this.isRunning = false;
      throw new Error(`Backtest failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Cancel running backtest
   */
  cancelBacktest(): void {
    this.shouldCancel = true;
  }

  /**
   * Check if backtest is currently running
   */
  isBacktestRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Calculate rebalance dates based on frequency
   */
  private calculateRebalanceDates(
    startDate: string,
    endDate: string,
    frequency: BacktestConfig['rebalanceFrequency']
  ): number[] {
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    const dates: number[] = [];

    let current = start;
    const intervalMs = {
      daily: 24 * 60 * 60 * 1000,
      weekly: 7 * 24 * 60 * 60 * 1000,
      monthly: 30 * 24 * 60 * 60 * 1000
    }[frequency];

    while (current <= end) {
      dates.push(current);
      current += intervalMs;
    }

    return dates;
  }

  /**
   * Get asset prices at specific date
   */
  private getAssetPricesAtDate(
    assets: BacktestConfig['assets'],
    timestamp: number
  ): Record<string, number> {
    const prices: Record<string, number> = {};

    for (const asset of assets) {
      // Find closest price to timestamp
      let closestPrice = asset.priceHistory[0];
      let minDiff = Math.abs(asset.priceHistory[0].timestamp - timestamp);

      for (const pricePoint of asset.priceHistory) {
        const diff = Math.abs(pricePoint.timestamp - timestamp);
        if (diff < minDiff) {
          minDiff = diff;
          closestPrice = pricePoint;
        }
      }

      prices[asset.symbol] = closestPrice.price;
    }

    return prices;
  }

  /**
   * Calculate target weights based on strategy
   */
  private calculateTargetWeights(
    strategy: BacktestConfig['strategy'],
    assets: BacktestConfig['assets'],
    timestamp: number
  ): Record<string, number> {
    const weights: Record<string, number> = {};

    switch (strategy) {
      case 'equal_weight':
        const equalWeight = 1 / assets.length;
        assets.forEach(asset => {
          weights[asset.symbol] = equalWeight;
        });
        break;

      case 'market_cap':
        // Use predefined weights as proxy for market cap
        assets.forEach(asset => {
          weights[asset.symbol] = asset.weight;
        });
        break;

      case 'momentum':
        // Calculate momentum based on recent price performance
        const momentumScores = assets.map(asset => {
          const recentPrices = asset.priceHistory
            .filter(p => p.timestamp <= timestamp)
            .slice(-30); // Last 30 data points
          
          if (recentPrices.length < 2) return { symbol: asset.symbol, score: 0 };
          
          const startPrice = recentPrices[0].price;
          const endPrice = recentPrices[recentPrices.length - 1].price;
          const momentum = (endPrice - startPrice) / startPrice;
          
          return { symbol: asset.symbol, score: momentum };
        });

        const totalMomentum = momentumScores.reduce((sum, item) => sum + Math.max(0, item.score), 0);
        momentumScores.forEach(item => {
          weights[item.symbol] = totalMomentum > 0 ? Math.max(0, item.score) / totalMomentum : 1 / assets.length;
        });
        break;

      case 'mean_reversion':
        // Inverse momentum strategy
        const reversionScores = assets.map(asset => {
          const recentPrices = asset.priceHistory
            .filter(p => p.timestamp <= timestamp)
            .slice(-30);
          
          if (recentPrices.length < 2) return { symbol: asset.symbol, score: 1 };
          
          const startPrice = recentPrices[0].price;
          const endPrice = recentPrices[recentPrices.length - 1].price;
          const momentum = (endPrice - startPrice) / startPrice;
          
          return { symbol: asset.symbol, score: 1 - momentum }; // Inverse
        });

        const totalReversion = reversionScores.reduce((sum, item) => sum + Math.max(0, item.score), 0);
        reversionScores.forEach(item => {
          weights[item.symbol] = totalReversion > 0 ? Math.max(0, item.score) / totalReversion : 1 / assets.length;
        });
        break;
    }

    return weights;
  }

  /**
   * Rebalance portfolio to target weights
   */
  private rebalancePortfolio(
    currentHoldings: Record<string, number>,
    portfolioValue: number,
    targetWeights: Record<string, number>,
    assetPrices: Record<string, number>,
    fees: BacktestConfig['fees'],
    slippage: number
  ) {
    const trades: Array<{
      asset: string;
      action: 'buy' | 'sell';
      quantity: number;
      price: number;
      fees: number;
      portfolioValue: number;
    }> = [];

    const newHoldings = { ...currentHoldings };
    let newValue = portfolioValue;
    let totalFees = 0;

    // Calculate target quantities
    for (const [symbol, targetWeight] of Object.entries(targetWeights)) {
      const targetValue = portfolioValue * targetWeight;
      const currentQuantity = newHoldings[symbol] || 0;
      const currentValue = currentQuantity * assetPrices[symbol];
      const targetQuantity = targetValue / assetPrices[symbol];
      const quantityDiff = targetQuantity - currentQuantity;

      if (Math.abs(quantityDiff) > 0.001) { // Minimum trade threshold
        const action: 'buy' | 'sell' = quantityDiff > 0 ? 'buy' : 'sell';
        const quantity = Math.abs(quantityDiff);
        const price = assetPrices[symbol] * (1 + (action === 'buy' ? slippage : -slippage));
        const tradeValue = quantity * price;
        const tradeFees = tradeValue * fees.trading;

        trades.push({
          asset: symbol,
          action,
          quantity,
          price,
          fees: tradeFees,
          portfolioValue: newValue
        });

        newHoldings[symbol] = targetQuantity;
        totalFees += tradeFees;
      }
    }

    // Apply management fees (prorated)
    const managementFees = portfolioValue * (fees.management / 365); // Daily fee
    totalFees += managementFees;

    newValue -= totalFees;

    return {
      newHoldings,
      newValue,
      trades
    };
  }

  /**
   * Calculate performance metrics
   */
  private calculateMetrics(
    portfolioHistory: BacktestResult['portfolioHistory'],
    initialBalance: number
  ) {
    if (portfolioHistory.length < 2) {
      return {
        annualizedReturn: 0,
        volatility: 0,
        sharpeRatio: 0,
        maxDrawdown: 0,
        winRate: 0,
        calmarRatio: 0,
        sortinoRatio: 0,
        beta: 0,
        alpha: 0,
        informationRatio: 0
      };
    }

    // Calculate returns
    const returns = [];
    for (let i = 1; i < portfolioHistory.length; i++) {
      const prevValue = portfolioHistory[i - 1].value;
      const currentValue = portfolioHistory[i].value;
      returns.push((currentValue - prevValue) / prevValue);
    }

    // Annualized return
    const totalReturn = (portfolioHistory[portfolioHistory.length - 1].value - initialBalance) / initialBalance;
    const timeSpan = (portfolioHistory[portfolioHistory.length - 1].timestamp - portfolioHistory[0].timestamp) / (365.25 * 24 * 60 * 60 * 1000);
    const annualizedReturn = Math.pow(1 + totalReturn, 1 / timeSpan) - 1;

    // Volatility
    const meanReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - meanReturn, 2), 0) / returns.length;
    const volatility = Math.sqrt(variance) * Math.sqrt(252); // Annualized

    // Sharpe ratio (assuming 0% risk-free rate)
    const sharpeRatio = volatility > 0 ? annualizedReturn / volatility : 0;

    // Maximum drawdown
    let maxDrawdown = 0;
    let peak = portfolioHistory[0].value;
    for (const point of portfolioHistory) {
      if (point.value > peak) {
        peak = point.value;
      }
      const drawdown = (peak - point.value) / peak;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    }

    // Win rate
    const positiveReturns = returns.filter(r => r > 0).length;
    const winRate = returns.length > 0 ? positiveReturns / returns.length : 0;

    // Additional metrics
    const calmarRatio = maxDrawdown > 0 ? annualizedReturn / maxDrawdown : 0;
    
    const negativeReturns = returns.filter(r => r < 0);
    const downstideDeviation = negativeReturns.length > 0 ? 
      Math.sqrt(negativeReturns.reduce((sum, r) => sum + r * r, 0) / negativeReturns.length) * Math.sqrt(252) : 0;
    const sortinoRatio = downstideDeviation > 0 ? annualizedReturn / downstideDeviation : 0;

    return {
      annualizedReturn,
      volatility,
      sharpeRatio,
      maxDrawdown,
      winRate,
      calmarRatio,
      sortinoRatio,
      beta: 1, // Simplified - would need benchmark data
      alpha: annualizedReturn, // Simplified
      informationRatio: sharpeRatio // Simplified
    };
  }
}

// Export worker API
const backtestWorker = new BacktestWorker();
Comlink.expose(backtestWorker);

export default backtestWorker;
export type { BacktestWorker };