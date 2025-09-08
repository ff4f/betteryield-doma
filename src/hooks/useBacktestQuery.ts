import React, { useMemo, useState, useEffect } from 'react';
import { runBacktest, BacktestConfig, BacktestResult, calculateUplift } from '../lib/backtest';

// Mock GraphQL-like interface for historical data
// In production, this would integrate with Doma's actual subgraph

export interface BacktestQueryResult {
  baseline: BacktestResult | null;
  optimizer: BacktestResult | null;
  uplift: ReturnType<typeof calculateUplift> | null;
  loading: boolean;
  error: any;
  refetch: () => void;
}

export function useBacktestQuery(
  config: BacktestConfig,
  tlds: string[] = ['eth', 'com', 'xyz']
): BacktestQueryResult {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);
  const [results, setResults] = useState<{
    baseline: BacktestResult | null;
    optimizer: BacktestResult | null;
    uplift: ReturnType<typeof calculateUplift> | null;
  }>({ baseline: null, optimizer: null, uplift: null });

  const runBacktestAsync = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Run backtest with mock data
      const backtestResults = await runBacktest(config, tlds);
      const uplift = calculateUplift(backtestResults.baseline, backtestResults.optimizer);
      
      setResults({
        baseline: backtestResults.baseline,
        optimizer: backtestResults.optimizer,
        uplift
      });
    } catch (err) {
      console.error('Backtest execution failed:', err);
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runBacktestAsync();
  }, [config.startDate, config.endDate, JSON.stringify(tlds)]);

  return {
    baseline: results.baseline,
    optimizer: results.optimizer,
    uplift: results.uplift,
    loading,
    error,
    refetch: runBacktestAsync
  };
}

// Hook for getting predefined backtest periods
export function useBacktestPeriods() {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  
  return {
    last30Days: {
      startDate: now - (30 * day),
      endDate: now,
      initialCapital: 10000,
      rebalanceFrequency: 'weekly' as const,
      maxPositions: 10,
      transactionFee: 0.5,
      slippageTolerance: 2.0
    },
    last90Days: {
      startDate: now - (90 * day),
      endDate: now,
      initialCapital: 10000,
      rebalanceFrequency: 'weekly' as const,
      maxPositions: 10,
      transactionFee: 0.5,
      slippageTolerance: 2.0
    },
    last180Days: {
      startDate: now - (180 * day),
      endDate: now,
      initialCapital: 10000,
      rebalanceFrequency: 'weekly' as const,
      maxPositions: 15,
      transactionFee: 0.5,
      slippageTolerance: 2.0
    }
  };
}

// Hook for real-time backtest execution
export function useBacktestRunner() {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<{
    baseline: BacktestResult | null;
    optimizer: BacktestResult | null;
    uplift: ReturnType<typeof calculateUplift> | null;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runBacktestAsync = async (config: BacktestConfig, tlds: string[]) => {
    setIsRunning(true);
    setError(null);
    
    try {
      const backtestResults = await runBacktest(config, tlds);
      const uplift = calculateUplift(backtestResults.baseline, backtestResults.optimizer);
      
      setResults({
        baseline: backtestResults.baseline,
        optimizer: backtestResults.optimizer,
        uplift
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backtest failed');
    } finally {
      setIsRunning(false);
    }
  };

  return {
    runBacktest: runBacktestAsync,
    isRunning,
    results,
    error,
    clearResults: () => setResults(null),
    clearError: () => setError(null)
  };
}