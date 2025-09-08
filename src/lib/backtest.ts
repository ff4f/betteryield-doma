import { Listing, DomainToken, Price } from '../types';

// Extended interface for backtesting
export interface DomainListing {
  id: string;
  domain: string;
  price: number;
  seller: string;
  listedAt: number;
  expiresAt: number;
  tld: string;
  length: number;
  premium: boolean;
  verified: boolean;
}

// Types for backtesting
export interface HistoricalSnapshot {
  timestamp: number;
  tld: string;
  listings: DomainListing[];
  floorPrice: number;
  volume24h: number;
  marketCap: number;
}

export interface BacktestResult {
  strategy: string;
  startDate: number;
  endDate: number;
  initialCapital: number;
  finalValue: number;
  totalReturn: number;
  annualizedReturn: number;
  sharpeRatio: number;
  maxDrawdown: number;
  volatility: number;
  trades: BacktestTrade[];
  dailyReturns: number[];
  portfolioValues: { timestamp: number; value: number }[];
}

export interface BacktestTrade {
  timestamp: number;
  action: 'buy' | 'sell';
  domain: string;
  price: number;
  quantity: number;
  fees: number;
}

export interface BacktestConfig {
  startDate: number;
  endDate: number;
  initialCapital: number;
  rebalanceFrequency: 'daily' | 'weekly' | 'monthly';
  maxPositions: number;
  transactionFee: number; // in percentage
  slippageTolerance: number; // in percentage
}

// Mock historical data generator
export function generateMockHistoricalData(
  tlds: string[],
  startDate: number,
  endDate: number,
  intervalDays: number = 1
): HistoricalSnapshot[] {
  const snapshots: HistoricalSnapshot[] = [];
  const currentDate = new Date(startDate);
  const end = new Date(endDate);

  while (currentDate <= end) {
    for (const tld of tlds) {
      // Generate mock listings with realistic price movements
      const basePrice = 100 + Math.random() * 900; // Base price 100-1000
      const volatility = 0.02 + Math.random() * 0.08; // 2-10% daily volatility
      const trend = (Math.random() - 0.5) * 0.001; // Small trend component
      
      const listings: DomainListing[] = [];
      const numListings = 10 + Math.floor(Math.random() * 20);
      
      for (let i = 0; i < numListings; i++) {
        const priceMultiplier = 1 + (Math.random() - 0.5) * volatility + trend;
        const price = basePrice * priceMultiplier * (1 + i * 0.1);
        
        listings.push({
          id: `${tld}-domain-${i}-${currentDate.getTime()}`,
          domain: `domain${i}.${tld}`,
          price: Math.round(price * 100) / 100,
          seller: `0x${Math.random().toString(16).substr(2, 40)}`,
          listedAt: currentDate.getTime(),
          expiresAt: currentDate.getTime() + 30 * 24 * 60 * 60 * 1000,
          tld,
          length: 6 + Math.floor(Math.random() * 10),
          premium: Math.random() > 0.8,
          verified: Math.random() > 0.3
        });
      }
      
      snapshots.push({
        timestamp: currentDate.getTime(),
        tld,
        listings,
        floorPrice: Math.min(...listings.map(l => l.price)),
        volume24h: Math.random() * 10000,
        marketCap: Math.random() * 1000000
      });
    }
    
    currentDate.setDate(currentDate.getDate() + intervalDays);
  }
  
  return snapshots;
}

// Buy and Hold Strategy
export class BuyAndHoldStrategy {
  private config: BacktestConfig;
  private portfolio: Map<string, number> = new Map();
  private cash: number;
  private trades: BacktestTrade[] = [];
  
  constructor(config: BacktestConfig) {
    this.config = config;
    this.cash = config.initialCapital;
  }
  
  execute(snapshots: HistoricalSnapshot[]): BacktestResult {
    const portfolioValues: { timestamp: number; value: number }[] = [];
    const dailyReturns: number[] = [];
    let previousValue = this.config.initialCapital;
    
    // Initial purchase - buy top domains by volume
    const firstSnapshot = snapshots[0];
    if (firstSnapshot) {
      this.initialPurchase(firstSnapshot);
    }
    
    // Track portfolio value over time
    for (const snapshot of snapshots) {
      const currentValue = this.calculatePortfolioValue(snapshot);
      portfolioValues.push({
        timestamp: snapshot.timestamp,
        value: currentValue
      });
      
      if (previousValue > 0) {
        const dailyReturn = (currentValue - previousValue) / previousValue;
        dailyReturns.push(dailyReturn);
      }
      previousValue = currentValue;
    }
    
    return this.generateResult('Buy & Hold', portfolioValues, dailyReturns);
  }
  
  private initialPurchase(snapshot: HistoricalSnapshot): void {
    const availableCash = this.cash * 0.95; // Keep 5% as cash buffer
    const targetDomains = snapshot.listings
      .sort((a, b) => b.price - a.price)
      .slice(0, this.config.maxPositions);
    
    const investmentPerDomain = availableCash / targetDomains.length;
    
    for (const domain of targetDomains) {
      const quantity = Math.floor(investmentPerDomain / domain.price);
      if (quantity > 0) {
        const cost = quantity * domain.price;
        const fees = cost * (this.config.transactionFee / 100);
        
        this.portfolio.set(domain.domain, quantity);
        this.cash -= (cost + fees);
        
        this.trades.push({
          timestamp: snapshot.timestamp,
          action: 'buy',
          domain: domain.domain,
          price: domain.price,
          quantity,
          fees
        });
      }
    }
  }
  
  private calculatePortfolioValue(snapshot: HistoricalSnapshot): number {
    let totalValue = this.cash;
    
    for (const [domain, quantity] of this.portfolio) {
      const listing = snapshot.listings.find(l => l.domain === domain);
      if (listing) {
        totalValue += listing.price * quantity;
      }
    }
    
    return totalValue;
  }
  
  private generateResult(
    strategy: string,
    portfolioValues: { timestamp: number; value: number }[],
    dailyReturns: number[]
  ): BacktestResult {
    const finalValue = portfolioValues[portfolioValues.length - 1]?.value || this.config.initialCapital;
    const totalReturn = (finalValue - this.config.initialCapital) / this.config.initialCapital;
    
    const daysDiff = (this.config.endDate - this.config.startDate) / (1000 * 60 * 60 * 24);
    const annualizedReturn = Math.pow(1 + totalReturn, 365 / daysDiff) - 1;
    
    const avgReturn = dailyReturns.reduce((sum, r) => sum + r, 0) / dailyReturns.length;
    const variance = dailyReturns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / dailyReturns.length;
    const volatility = Math.sqrt(variance * 365); // Annualized volatility
    
    const sharpeRatio = volatility > 0 ? (annualizedReturn - 0.02) / volatility : 0; // Assuming 2% risk-free rate
    
    // Calculate max drawdown
    let maxDrawdown = 0;
    let peak = portfolioValues[0]?.value || this.config.initialCapital;
    
    for (const point of portfolioValues) {
      if (point.value > peak) {
        peak = point.value;
      }
      const drawdown = (peak - point.value) / peak;
      maxDrawdown = Math.max(maxDrawdown, drawdown);
    }
    
    return {
      strategy,
      startDate: this.config.startDate,
      endDate: this.config.endDate,
      initialCapital: this.config.initialCapital,
      finalValue,
      totalReturn,
      annualizedReturn,
      sharpeRatio,
      maxDrawdown,
      volatility,
      trades: this.trades,
      dailyReturns,
      portfolioValues
    };
  }
}

// Optimizer Strategy with Weekly Rebalancing
export class OptimizerStrategy {
  private config: BacktestConfig;
  private portfolio: Map<string, number> = new Map();
  private cash: number;
  private trades: BacktestTrade[] = [];
  private lastRebalance: number = 0;
  
  constructor(config: BacktestConfig) {
    this.config = config;
    this.cash = config.initialCapital;
  }
  
  execute(snapshots: HistoricalSnapshot[]): BacktestResult {
    const portfolioValues: { timestamp: number; value: number }[] = [];
    const dailyReturns: number[] = [];
    let previousValue = this.config.initialCapital;
    
    for (const snapshot of snapshots) {
      // Check if rebalancing is needed
      if (this.shouldRebalance(snapshot.timestamp)) {
        this.rebalance(snapshot);
        this.lastRebalance = snapshot.timestamp;
      }
      
      const currentValue = this.calculatePortfolioValue(snapshot);
      portfolioValues.push({
        timestamp: snapshot.timestamp,
        value: currentValue
      });
      
      if (previousValue > 0) {
        const dailyReturn = (currentValue - previousValue) / previousValue;
        dailyReturns.push(dailyReturn);
      }
      previousValue = currentValue;
    }
    
    return this.generateResult('Optimizer (Weekly Rebalance)', portfolioValues, dailyReturns);
  }
  
  private shouldRebalance(timestamp: number): boolean {
    if (this.lastRebalance === 0) return true; // First rebalance
    
    const daysSinceRebalance = (timestamp - this.lastRebalance) / (1000 * 60 * 60 * 24);
    
    switch (this.config.rebalanceFrequency) {
      case 'daily': return daysSinceRebalance >= 1;
      case 'weekly': return daysSinceRebalance >= 7;
      case 'monthly': return daysSinceRebalance >= 30;
      default: return false;
    }
  }
  
  private rebalance(snapshot: HistoricalSnapshot): void {
    // Sell all current positions
    this.liquidatePortfolio(snapshot);
    
    // Calculate momentum and value scores
    const scoredDomains = this.scoreDomainsForOptimization(snapshot);
    
    // Buy top-scored domains
    const availableCash = this.cash * 0.95;
    const targetDomains = scoredDomains.slice(0, this.config.maxPositions);
    const investmentPerDomain = availableCash / targetDomains.length;
    
    for (const { domain } of targetDomains) {
      const listing = snapshot.listings.find(l => l.domain === domain.domain);
      if (listing) {
        const quantity = Math.floor(investmentPerDomain / listing.price);
        if (quantity > 0) {
          const cost = quantity * listing.price;
          const fees = cost * (this.config.transactionFee / 100);
          
          this.portfolio.set(listing.domain, quantity);
          this.cash -= (cost + fees);
          
          this.trades.push({
            timestamp: snapshot.timestamp,
            action: 'buy',
            domain: listing.domain,
            price: listing.price,
            quantity,
            fees
          });
        }
      }
    }
  }
  
  private liquidatePortfolio(snapshot: HistoricalSnapshot): void {
    for (const [domain, quantity] of this.portfolio) {
      const listing = snapshot.listings.find(l => l.domain === domain);
      if (listing && quantity > 0) {
        const proceeds = quantity * listing.price;
        const fees = proceeds * (this.config.transactionFee / 100);
        
        this.cash += (proceeds - fees);
        
        this.trades.push({
          timestamp: snapshot.timestamp,
          action: 'sell',
          domain,
          price: listing.price,
          quantity,
          fees
        });
      }
    }
    
    this.portfolio.clear();
  }
  
  private scoreDomainsForOptimization(snapshot: HistoricalSnapshot): { domain: DomainListing; score: number }[] {
    return snapshot.listings.map(domain => {
      let score = 0;
      
      // Value score (lower price relative to length is better)
      const pricePerChar = domain.price / domain.length;
      score += (1 / pricePerChar) * 100;
      
      // Premium domains get bonus
      if (domain.premium) score += 50;
      
      // Verified domains get bonus
      if (domain.verified) score += 30;
      
      // Shorter domains get bonus (more valuable)
      if (domain.length <= 4) score += 100;
      else if (domain.length <= 6) score += 50;
      
      // Random factor for diversification
      score += Math.random() * 20;
      
      return { domain, score };
    }).sort((a, b) => b.score - a.score);
  }
  
  private calculatePortfolioValue(snapshot: HistoricalSnapshot): number {
    let totalValue = this.cash;
    
    for (const [domain, quantity] of this.portfolio) {
      const listing = snapshot.listings.find(l => l.domain === domain);
      if (listing) {
        totalValue += listing.price * quantity;
      }
    }
    
    return totalValue;
  }
  
  private generateResult(
    strategy: string,
    portfolioValues: { timestamp: number; value: number }[],
    dailyReturns: number[]
  ): BacktestResult {
    const finalValue = portfolioValues[portfolioValues.length - 1]?.value || this.config.initialCapital;
    const totalReturn = (finalValue - this.config.initialCapital) / this.config.initialCapital;
    
    const daysDiff = (this.config.endDate - this.config.startDate) / (1000 * 60 * 60 * 24);
    const annualizedReturn = Math.pow(1 + totalReturn, 365 / daysDiff) - 1;
    
    const avgReturn = dailyReturns.reduce((sum, r) => sum + r, 0) / dailyReturns.length;
    const variance = dailyReturns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / dailyReturns.length;
    const volatility = Math.sqrt(variance * 365);
    
    const sharpeRatio = volatility > 0 ? (annualizedReturn - 0.02) / volatility : 0;
    
    let maxDrawdown = 0;
    let peak = portfolioValues[0]?.value || this.config.initialCapital;
    
    for (const point of portfolioValues) {
      if (point.value > peak) {
        peak = point.value;
      }
      const drawdown = (peak - point.value) / peak;
      maxDrawdown = Math.max(maxDrawdown, drawdown);
    }
    
    return {
      strategy,
      startDate: this.config.startDate,
      endDate: this.config.endDate,
      initialCapital: this.config.initialCapital,
      finalValue,
      totalReturn,
      annualizedReturn,
      sharpeRatio,
      maxDrawdown,
      volatility,
      trades: this.trades,
      dailyReturns,
      portfolioValues
    };
  }
}

// Main backtesting function
export async function runBacktest(
  config: BacktestConfig,
  tlds: string[] = ['eth', 'com', 'xyz']
): Promise<{ baseline: BacktestResult; optimizer: BacktestResult }> {
  // Generate historical data
  const historicalData = generateMockHistoricalData(
    tlds,
    config.startDate,
    config.endDate
  );
  
  // Run baseline strategy
  const baselineStrategy = new BuyAndHoldStrategy(config);
  const baseline = baselineStrategy.execute(historicalData);
  
  // Run optimizer strategy
  const optimizerStrategy = new OptimizerStrategy(config);
  const optimizer = optimizerStrategy.execute(historicalData);
  
  return { baseline, optimizer };
}

// Utility function to calculate uplift
export function calculateUplift(baseline: BacktestResult, optimizer: BacktestResult) {
  return {
    totalReturnUplift: optimizer.totalReturn - baseline.totalReturn,
    sharpeRatioUplift: optimizer.sharpeRatio - baseline.sharpeRatio,
    maxDrawdownImprovement: baseline.maxDrawdown - optimizer.maxDrawdown,
    finalValueUplift: optimizer.finalValue - baseline.finalValue,
    relativeUplift: ((optimizer.finalValue - baseline.finalValue) / baseline.finalValue) * 100
  };
}