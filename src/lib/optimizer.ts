import { DomainToken, Listing, RebalanceItem } from '@/types/basic';

interface TargetWeights {
  com: number;
  ai: number;
  others: number;
}

interface RebalanceConstraints {
  maxLength: number;
  maxSlippageBps: number;
  budget?: number;
}

interface OptimizerInput {
  holdings: DomainToken[];
  market: Listing[];
  targetWeights: TargetWeights;
  constraints: RebalanceConstraints;
  keyword?: string;
}

interface OptimizerOutput {
  sells: RebalanceItem[];
  buys: RebalanceItem[];
}

interface TokenFeatures {
  keywordScore: number;
  liquidityScore: number;
  lengthScore: number;
  tldPremium: number;
}

interface MarketData {
  floorPrices: Record<string, number>;
  lastSales: Record<string, number>;
  volumeByTld: Record<string, number>;
}

// Helper functions for token scoring
const calculateKeywordScore = (name: string, keyword: string): number => {
  if (!keyword) return 0.5;
  const lowerName = name.toLowerCase();
  const lowerKeyword = keyword.toLowerCase();
  
  if (lowerName === lowerKeyword) return 1.0;
  if (lowerName.includes(lowerKeyword)) return 0.8;
  if (lowerName.startsWith(lowerKeyword)) return 0.9;
  if (lowerName.endsWith(lowerKeyword)) return 0.7;
  
  // Check for partial matches
  const similarity = lowerKeyword.split('').filter(char => lowerName.includes(char)).length / lowerKeyword.length;
  return Math.max(0.1, similarity * 0.6);
};

const calculateLengthScore = (length: number): number => {
  // Shorter domains are generally more valuable
  if (length <= 3) return 1.0;
  if (length <= 5) return 0.8;
  if (length <= 8) return 0.6;
  if (length <= 12) return 0.4;
  return 0.2;
};

const calculateLiquidityScore = (tld: string, volumeByTld: Record<string, number>): number => {
  const volume = volumeByTld[tld] || 0;
  const maxVolume = Math.max(...Object.values(volumeByTld));
  return maxVolume > 0 ? volume / maxVolume : 0.1;
};

const getTldPremium = (tld: string): number => {
  const premiums: Record<string, number> = {
    '.com': 1.0,
    '.ai': 0.9,
    '.io': 0.7,
    '.xyz': 0.5,
    '.org': 0.6
  };
  return premiums[tld] || 0.3;
};

const calculateTokenFeatures = (token: DomainToken, keyword: string, volumeByTld: Record<string, number>): TokenFeatures => {
  return {
    keywordScore: calculateKeywordScore(token.name, keyword),
    liquidityScore: calculateLiquidityScore(token.tld, volumeByTld),
    lengthScore: calculateLengthScore(token.length),
    tldPremium: getTldPremium(token.tld)
  };
};

const calculateMarketData = (market: Listing[]): MarketData => {
  const floorPrices: Record<string, number> = {};
  const lastSales: Record<string, number> = {};
  const volumeByTld: Record<string, number> = {};
  
  // Calculate floor prices by TLD
  market.forEach(listing => {
    const tld = listing.token.tld;
    if (!floorPrices[tld] || listing.price.amount < floorPrices[tld]) {
      floorPrices[tld] = listing.price.amount;
    }
    
    // Estimate volume (simplified)
    volumeByTld[tld] = (volumeByTld[tld] || 0) + 1;
    
    // Use listing price as proxy for last sale
    lastSales[listing.tokenId] = listing.price.amount;
  });
  
  return { floorPrices, lastSales, volumeByTld };
};

const calculateSlippage = (price: number, floorPrice: number): number => {
  return ((price - floorPrice) / floorPrice) * 10000; // in basis points
};

export const makeSuggestions = ({
  holdings,
  market,
  targetWeights,
  constraints,
  keyword = ""
}: OptimizerInput): OptimizerOutput => {
  const marketData = calculateMarketData(market);
  const totalValue = holdings.length;
  const budget = constraints.budget || 50000; // Default budget in USDC
  
  // Calculate current allocation
  const currentAllocation = holdings.reduce((acc, token) => {
    acc[token.tld] = (acc[token.tld] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Convert to percentages
  const currentWeights = Object.entries(currentAllocation).reduce((acc, [tld, count]) => {
    acc[tld] = (count / totalValue) * 100;
    return acc;
  }, {} as Record<string, number>);

  const sells: RebalanceItem[] = [];
  const buys: RebalanceItem[] = [];

  // SELL LOGIC: Find overweight positions with highest liquidity
  Object.entries(currentWeights).forEach(([tld, currentWeight]) => {
    let targetWeight = 0;
    if (tld === '.com') targetWeight = targetWeights.com;
    else if (tld === '.ai') targetWeight = targetWeights.ai;
    else targetWeight = targetWeights.others;

    if (currentWeight > targetWeight + 2) { // 2% threshold for more sensitivity
      const overweightTokens = holdings
        .filter(h => h.tld === tld)
        .map(token => {
          const features = calculateTokenFeatures(token, keyword, marketData.volumeByTld);
          const estimatedPrice = marketData.lastSales[token.tokenId] || marketData.floorPrices[tld] || 1000;
          
          return {
            token,
            features,
            estimatedPrice,
            liquidityScore: features.liquidityScore
          };
        })
        .sort((a, b) => b.liquidityScore - a.liquidityScore); // Sort by liquidity (easier to sell)

      const deviation = currentWeight - targetWeight;
      const tokensToSell = Math.min(3, Math.ceil(deviation / 10)); // Sell up to 3 tokens
      
      overweightTokens.slice(0, tokensToSell).forEach(({ token, estimatedPrice }) => {
        sells.push({
          tokenId: token.tokenId,
          name: token.name,
          tld: token.tld,
          length: token.length,
          price: { amount: estimatedPrice, currency: "USDC" },
          reason: `Overweight ${tld.toUpperCase()} (${currentWeight.toFixed(1)}% vs ${targetWeight}% target, high liquidity)`
        });
      });
    }
  });

  // BUY LOGIC: Greedy knapsack algorithm for underweight positions
  const targetTlds = ['.com', '.ai', '.xyz', '.io', '.org'];
  const buyOpportunities: Array<{
    listing: Listing;
    score: number;
    deviation: number;
    costEfficiency: number;
  }> = [];

  targetTlds.forEach(tld => {
    const currentWeight = currentWeights[tld] || 0;
    let targetWeight = 0;
    if (tld === '.com') targetWeight = targetWeights.com;
    else if (tld === '.ai') targetWeight = targetWeights.ai;
    else targetWeight = targetWeights.others;

    if (currentWeight < targetWeight - 1) { // 1% threshold for more sensitivity
      const deviation = targetWeight - currentWeight;
      const suitableListings = market.filter(listing => {
        const slippage = calculateSlippage(listing.price.amount, marketData.floorPrices[tld] || listing.price.amount);
        return (
          listing.token.tld === tld &&
          listing.token.length <= constraints.maxLength &&
          slippage <= constraints.maxSlippageBps &&
          listing.price.amount <= budget &&
          (keyword === "" || listing.token.name.includes(keyword.toLowerCase()))
        );
      });

      suitableListings.forEach(listing => {
        const features = calculateTokenFeatures(listing.token, keyword, marketData.volumeByTld);
        
        // Calculate composite score
        const qualityScore = (
          features.keywordScore * 0.3 +
          features.lengthScore * 0.25 +
          features.tldPremium * 0.25 +
          features.liquidityScore * 0.2
        );
        
        // Cost efficiency: deviation improvement per unit cost
        const costEfficiency = (deviation * qualityScore) / listing.price.amount;
        
        buyOpportunities.push({
          listing,
          score: qualityScore,
          deviation,
          costEfficiency
        });
      });
    }
  });

  // Sort by cost efficiency (greedy knapsack approach)
  buyOpportunities
    .sort((a, b) => b.costEfficiency - a.costEfficiency)
    .slice(0, 7) // Limit to top 7 opportunities
    .forEach(({ listing, score, deviation }) => {
      const slippage = calculateSlippage(listing.price.amount, marketData.floorPrices[listing.token.tld] || listing.price.amount);
      
      buys.push({
        tokenId: listing.tokenId,
        name: listing.token.name,
        tld: listing.token.tld,
        length: listing.token.length,
        price: listing.price,
        reason: `Underweight ${listing.token.tld.toUpperCase()} (${(currentWeights[listing.token.tld] || 0).toFixed(1)}% vs target), Quality Score: ${(score * 100).toFixed(0)}%, Slippage: ${(slippage / 100).toFixed(1)}%`
      });
    });

  return { 
    sells: sells.slice(0, 5), // Limit sells to 5
    buys: buys.slice(0, 5)    // Limit buys to 5
  };
};