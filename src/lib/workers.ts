import * as Comlink from 'comlink';
import type { BacktestWorker, BacktestConfig, BacktestResult } from '../workers/backtest.worker';
import type { OptimizerWorker, OptimizationConfig, OptimizationResult } from '../workers/optimizer.worker';

/**
 * Worker Manager
 * Handles Web Worker lifecycle and communication using Comlink
 */
class WorkerManager {
  private backtestWorker: Comlink.Remote<BacktestWorker> | null = null;
  private optimizerWorker: Comlink.Remote<OptimizerWorker> | null = null;
  private backtestWorkerInstance: Worker | null = null;
  private optimizerWorkerInstance: Worker | null = null;

  /**
   * Initialize backtest worker
   */
  private async initBacktestWorker(): Promise<Comlink.Remote<BacktestWorker>> {
    if (this.backtestWorker) {
      return this.backtestWorker;
    }

    try {
      // Create worker instance
      this.backtestWorkerInstance = new Worker(
        new URL('../workers/backtest.worker.ts', import.meta.url),
        { type: 'module' }
      );

      // Wrap with Comlink
      this.backtestWorker = Comlink.wrap<BacktestWorker>(this.backtestWorkerInstance);
      
      console.log('Backtest worker initialized');
      return this.backtestWorker;
    } catch (error) {
      console.error('Failed to initialize backtest worker:', error);
      throw new Error('Backtest worker initialization failed');
    }
  }

  /**
   * Initialize optimizer worker
   */
  private async initOptimizerWorker(): Promise<Comlink.Remote<OptimizerWorker>> {
    if (this.optimizerWorker) {
      return this.optimizerWorker;
    }

    try {
      // Create worker instance
      this.optimizerWorkerInstance = new Worker(
        new URL('../workers/optimizer.worker.ts', import.meta.url),
        { type: 'module' }
      );

      // Wrap with Comlink
      this.optimizerWorker = Comlink.wrap<OptimizerWorker>(this.optimizerWorkerInstance);
      
      console.log('Optimizer worker initialized');
      return this.optimizerWorker;
    } catch (error) {
      console.error('Failed to initialize optimizer worker:', error);
      throw new Error('Optimizer worker initialization failed');
    }
  }

  /**
   * Run portfolio backtest
   */
  async runBacktest(
    config: BacktestConfig,
    onProgress?: (progress: number) => void
  ): Promise<BacktestResult> {
    try {
      const worker = await this.initBacktestWorker();
      
      // Create progress callback proxy if provided
      const progressCallback = onProgress ? Comlink.proxy(onProgress) : undefined;
      
      const result = await worker.runBacktest(config, progressCallback);
      return result;
    } catch (error) {
      console.error('Backtest execution failed:', error);
      throw new Error(`Backtest failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Cancel running backtest
   */
  async cancelBacktest(): Promise<void> {
    if (this.backtestWorker) {
      try {
        await this.backtestWorker.cancelBacktest();
      } catch (error) {
        console.error('Failed to cancel backtest:', error);
      }
    }
  }

  /**
   * Check if backtest is running
   */
  async isBacktestRunning(): Promise<boolean> {
    if (!this.backtestWorker) {
      return false;
    }
    
    try {
      return await this.backtestWorker.isBacktestRunning();
    } catch (error) {
      console.error('Failed to check backtest status:', error);
      return false;
    }
  }

  /**
   * Optimize portfolio
   */
  async optimizePortfolio(
    config: OptimizationConfig,
    onProgress?: (progress: number, generation: number, bestFitness: number) => void
  ): Promise<OptimizationResult> {
    try {
      const worker = await this.initOptimizerWorker();
      
      // Create progress callback proxy if provided
      const progressCallback = onProgress ? Comlink.proxy(onProgress) : undefined;
      
      const result = await worker.optimizePortfolio(config, progressCallback);
      return result;
    } catch (error) {
      console.error('Portfolio optimization failed:', error);
      throw new Error(`Optimization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Cancel running optimization
   */
  async cancelOptimization(): Promise<void> {
    if (this.optimizerWorker) {
      try {
        await this.optimizerWorker.cancelOptimization();
      } catch (error) {
        console.error('Failed to cancel optimization:', error);
      }
    }
  }

  /**
   * Check if optimization is running
   */
  async isOptimizationRunning(): Promise<boolean> {
    if (!this.optimizerWorker) {
      return false;
    }
    
    try {
      return await this.optimizerWorker.isOptimizationRunning();
    } catch (error) {
      console.error('Failed to check optimization status:', error);
      return false;
    }
  }

  /**
   * Terminate all workers
   */
  async terminateAll(): Promise<void> {
    const promises: Promise<void>[] = [];

    if (this.backtestWorkerInstance) {
      promises.push(this.terminateBacktestWorker());
    }

    if (this.optimizerWorkerInstance) {
      promises.push(this.terminateOptimizerWorker());
    }

    await Promise.all(promises);
    console.log('All workers terminated');
  }

  /**
   * Terminate backtest worker
   */
  async terminateBacktestWorker(): Promise<void> {
    if (this.backtestWorkerInstance) {
      try {
        // Cancel any running operations
        if (this.backtestWorker) {
          await this.backtestWorker.cancelBacktest();
        }
        
        // Terminate worker
        this.backtestWorkerInstance.terminate();
        this.backtestWorkerInstance = null;
        this.backtestWorker = null;
        
        console.log('Backtest worker terminated');
      } catch (error) {
        console.error('Error terminating backtest worker:', error);
      }
    }
  }

  /**
   * Terminate optimizer worker
   */
  async terminateOptimizerWorker(): Promise<void> {
    if (this.optimizerWorkerInstance) {
      try {
        // Cancel any running operations
        if (this.optimizerWorker) {
          await this.optimizerWorker.cancelOptimization();
        }
        
        // Terminate worker
        this.optimizerWorkerInstance.terminate();
        this.optimizerWorkerInstance = null;
        this.optimizerWorker = null;
        
        console.log('Optimizer worker terminated');
      } catch (error) {
        console.error('Error terminating optimizer worker:', error);
      }
    }
  }

  /**
   * Get worker status
   */
  async getWorkerStatus(): Promise<{
    backtest: {
      initialized: boolean;
      running: boolean;
    };
    optimizer: {
      initialized: boolean;
      running: boolean;
    };
  }> {
    const [backtestRunning, optimizerRunning] = await Promise.all([
      this.isBacktestRunning(),
      this.isOptimizationRunning()
    ]);

    return {
      backtest: {
        initialized: this.backtestWorker !== null,
        running: backtestRunning
      },
      optimizer: {
        initialized: this.optimizerWorker !== null,
        running: optimizerRunning
      }
    };
  }

  /**
   * Restart worker (useful for error recovery)
   */
  async restartWorker(type: 'backtest' | 'optimizer'): Promise<void> {
    switch (type) {
      case 'backtest':
        await this.terminateBacktestWorker();
        await this.initBacktestWorker();
        break;
      case 'optimizer':
        await this.terminateOptimizerWorker();
        await this.initOptimizerWorker();
        break;
    }
  }

  /**
   * Warm up workers (initialize without running tasks)
   */
  async warmUp(): Promise<void> {
    try {
      await Promise.all([
        this.initBacktestWorker(),
        this.initOptimizerWorker()
      ]);
      console.log('Workers warmed up successfully');
    } catch (error) {
      console.error('Worker warm-up failed:', error);
    }
  }
}

// Singleton instance
const workerManager = new WorkerManager();

// Cleanup on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    workerManager.terminateAll().catch(console.error);
  });
}

export { workerManager };
export type { BacktestConfig, BacktestResult, OptimizationConfig, OptimizationResult };

/**
 * React hook for using workers
 */
export const useWorkers = () => {
  return {
    // Backtest methods
    runBacktest: workerManager.runBacktest.bind(workerManager),
    cancelBacktest: workerManager.cancelBacktest.bind(workerManager),
    isBacktestRunning: workerManager.isBacktestRunning.bind(workerManager),
    
    // Optimization methods
    optimizePortfolio: workerManager.optimizePortfolio.bind(workerManager),
    cancelOptimization: workerManager.cancelOptimization.bind(workerManager),
    isOptimizationRunning: workerManager.isOptimizationRunning.bind(workerManager),
    
    // Management methods
    getWorkerStatus: workerManager.getWorkerStatus.bind(workerManager),
    restartWorker: workerManager.restartWorker.bind(workerManager),
    warmUp: workerManager.warmUp.bind(workerManager),
    terminateAll: workerManager.terminateAll.bind(workerManager)
  };
};

/**
 * Utility functions for worker data preparation
 */
export const WorkerUtils = {
  /**
   * Prepare asset data for optimization
   */
  prepareAssetData: (holdings: any[], priceHistory: any[]) => {
    // Transform holdings and price data into format expected by workers
    return holdings.map(holding => ({
      symbol: holding.symbol,
      expectedReturn: 0.1, // Would calculate from price history
      volatility: 0.2, // Would calculate from price history
      priceHistory: priceHistory
        .filter(p => p.symbol === holding.symbol)
        .map(p => ({
          timestamp: new Date(p.timestamp).getTime(),
          price: p.price
        })),
      marketCap: holding.marketCap,
      liquidity: holding.volume
    }));
  },

  /**
   * Prepare backtest configuration
   */
  prepareBacktestConfig: (
    assets: any[],
    startDate: string,
    endDate: string,
    strategy: string = 'equal_weight'
  ): BacktestConfig => {
    return {
      startDate,
      endDate,
      initialBalance: 10000,
      rebalanceFrequency: 'monthly' as const,
      strategy: strategy as any,
      assets: assets.map(asset => ({
        symbol: asset.symbol,
        weight: asset.weight || 1 / assets.length,
        priceHistory: asset.priceHistory || []
      })),
      fees: {
        trading: 0.001, // 0.1%
        management: 0.01 // 1% annual
      },
      slippage: 0.001 // 0.1%
    };
  },

  /**
   * Prepare optimization configuration
   */
  prepareOptimizationConfig: (
    assets: any[],
    objective: string = 'max_sharpe',
    constraints: any = {}
  ): OptimizationConfig => {
    return {
      assets,
      constraints: {
        minWeight: constraints.minWeight || 0,
        maxWeight: constraints.maxWeight || 1,
        maxAssets: constraints.maxAssets,
        minAssets: constraints.minAssets || 1,
        targetReturn: constraints.targetReturn,
        maxRisk: constraints.maxRisk,
        sectorLimits: constraints.sectorLimits
      },
      objective: objective as any,
      riskFreeRate: 0.02,
      lookbackPeriod: 252,
      rebalanceFrequency: 'monthly',
      transactionCosts: 0.001
    };
  }
};