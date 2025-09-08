import * as Comlink from 'comlink';
import { z } from 'zod';

// Types for optimizer worker
const AssetDataSchema = z.object({
  symbol: z.string(),
  expectedReturn: z.number(),
  volatility: z.number(),
  priceHistory: z.array(z.object({
    timestamp: z.number(),
    price: z.number().positive()
  })),
  marketCap: z.number().optional(),
  liquidity: z.number().optional()
});

const OptimizationConfigSchema = z.object({
  assets: z.array(AssetDataSchema),
  constraints: z.object({
    minWeight: z.number().min(0).max(1).default(0),
    maxWeight: z.number().min(0).max(1).default(1),
    maxAssets: z.number().int().positive().optional(),
    minAssets: z.number().int().positive().default(1),
    targetReturn: z.number().optional(),
    maxRisk: z.number().positive().optional(),
    sectorLimits: z.record(z.number().min(0).max(1)).optional()
  }),
  objective: z.enum(['max_sharpe', 'min_risk', 'max_return', 'risk_parity']),
  riskFreeRate: z.number().default(0.02),
  lookbackPeriod: z.number().int().positive().default(252), // days
  rebalanceFrequency: z.enum(['daily', 'weekly', 'monthly']).default('monthly'),
  transactionCosts: z.number().min(0).max(1).default(0.001)
});

const OptimizationResultSchema = z.object({
  weights: z.record(z.number()),
  expectedReturn: z.number(),
  expectedRisk: z.number(),
  sharpeRatio: z.number(),
  metrics: z.object({
    diversificationRatio: z.number(),
    concentrationIndex: z.number(),
    turnover: z.number(),
    trackingError: z.number().optional(),
    informationRatio: z.number().optional(),
    maxDrawdown: z.number(),
    calmarRatio: z.number(),
    sortinoRatio: z.number()
  }),
  correlationMatrix: z.array(z.array(z.number())),
  riskContribution: z.record(z.number()),
  convergenceHistory: z.array(z.object({
    iteration: z.number(),
    bestFitness: z.number(),
    avgFitness: z.number()
  })),
  constraints: z.object({
    satisfied: z.boolean(),
    violations: z.array(z.string())
  })
});

export type AssetData = z.infer<typeof AssetDataSchema>;
export type OptimizationConfig = z.infer<typeof OptimizationConfigSchema>;
export type OptimizationResult = z.infer<typeof OptimizationResultSchema>;

/**
 * Portfolio Optimizer Worker Class
 * Implements genetic algorithm and modern portfolio theory
 */
class OptimizerWorker {
  private isRunning = false;
  private shouldCancel = false;
  private populationSize = 100;
  private maxGenerations = 500;
  private mutationRate = 0.1;
  private crossoverRate = 0.8;
  private elitismRate = 0.1;

  /**
   * Optimize portfolio weights
   */
  async optimizePortfolio(
    config: OptimizationConfig,
    onProgress?: (progress: number, generation: number, bestFitness: number) => void
  ): Promise<OptimizationResult> {
    try {
      const validConfig = OptimizationConfigSchema.parse(config);
      
      this.isRunning = true;
      this.shouldCancel = false;

      // Calculate asset statistics
      const assetStats = this.calculateAssetStatistics(validConfig.assets, validConfig.lookbackPeriod);
      const correlationMatrix = this.calculateCorrelationMatrix(validConfig.assets);
      const covarianceMatrix = this.calculateCovarianceMatrix(assetStats, correlationMatrix);

      // Initialize genetic algorithm
      let population = this.initializePopulation(validConfig.assets.length);
      const convergenceHistory: OptimizationResult['convergenceHistory'] = [];
      let bestSolution: number[] = [];
      let bestFitness = -Infinity;

      // Evolution loop
      for (let generation = 0; generation < this.maxGenerations; generation++) {
        if (this.shouldCancel) {
          throw new Error('Optimization cancelled');
        }

        // Evaluate fitness for each individual
        const fitnessScores = population.map(individual => 
          this.evaluateFitness(individual, assetStats, covarianceMatrix, validConfig)
        );

        // Track best solution
        const currentBestIndex = fitnessScores.indexOf(Math.max(...fitnessScores));
        const currentBestFitness = fitnessScores[currentBestIndex];
        
        if (currentBestFitness > bestFitness) {
          bestFitness = currentBestFitness;
          bestSolution = [...population[currentBestIndex]];
        }

        // Record convergence
        const avgFitness = fitnessScores.reduce((sum, f) => sum + f, 0) / fitnessScores.length;
        convergenceHistory.push({
          iteration: generation,
          bestFitness,
          avgFitness
        });

        // Check convergence
        if (this.hasConverged(convergenceHistory, generation)) {
          break;
        }

        // Selection, crossover, and mutation
        const newPopulation = this.evolvePopulation(
          population,
          fitnessScores,
          validConfig.assets.length
        );
        
        population = newPopulation;

        // Update progress
        if (onProgress) {
          const progress = ((generation + 1) / this.maxGenerations) * 100;
          onProgress(progress, generation + 1, bestFitness);
        }

        // Yield control
        await new Promise(resolve => setTimeout(resolve, 0));
      }

      // Normalize best solution to ensure weights sum to 1
      const normalizedWeights = this.normalizeWeights(bestSolution);
      
      // Create weights object
      const weights: Record<string, number> = {};
      validConfig.assets.forEach((asset, index) => {
        weights[asset.symbol] = normalizedWeights[index];
      });

      // Calculate portfolio metrics
      const portfolioMetrics = this.calculatePortfolioMetrics(
        normalizedWeights,
        assetStats,
        covarianceMatrix,
        validConfig
      );

      // Calculate risk contribution
      const riskContribution = this.calculateRiskContribution(
        normalizedWeights,
        covarianceMatrix,
        validConfig.assets
      );

      // Validate constraints
      const constraintValidation = this.validateConstraints(
        normalizedWeights,
        validConfig
      );

      const result: OptimizationResult = {
        weights,
        expectedReturn: portfolioMetrics.expectedReturn,
        expectedRisk: portfolioMetrics.expectedRisk,
        sharpeRatio: portfolioMetrics.sharpeRatio,
        metrics: {
          diversificationRatio: portfolioMetrics.diversificationRatio,
          concentrationIndex: portfolioMetrics.concentrationIndex,
          turnover: portfolioMetrics.turnover,
          maxDrawdown: portfolioMetrics.maxDrawdown,
          calmarRatio: portfolioMetrics.calmarRatio,
          sortinoRatio: portfolioMetrics.sortinoRatio
        },
        correlationMatrix,
        riskContribution,
        convergenceHistory,
        constraints: constraintValidation
      };

      this.isRunning = false;
      return OptimizationResultSchema.parse(result);

    } catch (error) {
      this.isRunning = false;
      throw new Error(`Optimization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Cancel running optimization
   */
  cancelOptimization(): void {
    this.shouldCancel = true;
  }

  /**
   * Check if optimization is running
   */
  isOptimizationRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Calculate asset statistics from price history
   */
  private calculateAssetStatistics(assets: AssetData[], lookbackPeriod: number) {
    return assets.map(asset => {
      const prices = asset.priceHistory.slice(-lookbackPeriod).map(p => p.price);
      const returns = [];
      
      for (let i = 1; i < prices.length; i++) {
        returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
      }

      const meanReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
      const variance = returns.reduce((sum, r) => sum + Math.pow(r - meanReturn, 2), 0) / returns.length;
      const volatility = Math.sqrt(variance);

      return {
        symbol: asset.symbol,
        expectedReturn: meanReturn * 252, // Annualized
        volatility: volatility * Math.sqrt(252), // Annualized
        returns
      };
    });
  }

  /**
   * Calculate correlation matrix
   */
  private calculateCorrelationMatrix(assets: AssetData[]): number[][] {
    const n = assets.length;
    const matrix: number[][] = Array(n).fill(null).map(() => Array(n).fill(0));
    
    const assetReturns = assets.map(asset => {
      const prices = asset.priceHistory.map(p => p.price);
      const returns = [];
      for (let i = 1; i < prices.length; i++) {
        returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
      }
      return returns;
    });

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i === j) {
          matrix[i][j] = 1;
        } else {
          matrix[i][j] = this.calculateCorrelation(assetReturns[i], assetReturns[j]);
        }
      }
    }

    return matrix;
  }

  /**
   * Calculate correlation between two return series
   */
  private calculateCorrelation(returns1: number[], returns2: number[]): number {
    const n = Math.min(returns1.length, returns2.length);
    if (n < 2) return 0;

    const mean1 = returns1.slice(0, n).reduce((sum, r) => sum + r, 0) / n;
    const mean2 = returns2.slice(0, n).reduce((sum, r) => sum + r, 0) / n;

    let numerator = 0;
    let sum1Sq = 0;
    let sum2Sq = 0;

    for (let i = 0; i < n; i++) {
      const diff1 = returns1[i] - mean1;
      const diff2 = returns2[i] - mean2;
      numerator += diff1 * diff2;
      sum1Sq += diff1 * diff1;
      sum2Sq += diff2 * diff2;
    }

    const denominator = Math.sqrt(sum1Sq * sum2Sq);
    return denominator > 0 ? numerator / denominator : 0;
  }

  /**
   * Calculate covariance matrix
   */
  private calculateCovarianceMatrix(
    assetStats: ReturnType<typeof this.calculateAssetStatistics>,
    correlationMatrix: number[][]
  ): number[][] {
    const n = assetStats.length;
    const covMatrix: number[][] = Array(n).fill(null).map(() => Array(n).fill(0));

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        covMatrix[i][j] = correlationMatrix[i][j] * 
          assetStats[i].volatility * assetStats[j].volatility;
      }
    }

    return covMatrix;
  }

  /**
   * Initialize random population
   */
  private initializePopulation(numAssets: number): number[][] {
    const population: number[][] = [];
    
    for (let i = 0; i < this.populationSize; i++) {
      const individual = Array(numAssets).fill(0).map(() => Math.random());
      const sum = individual.reduce((s, w) => s + w, 0);
      const normalized = individual.map(w => w / sum);
      population.push(normalized);
    }

    return population;
  }

  /**
   * Evaluate fitness of an individual
   */
  private evaluateFitness(
    weights: number[],
    assetStats: ReturnType<typeof this.calculateAssetStatistics>,
    covarianceMatrix: number[][],
    config: OptimizationConfig
  ): number {
    // Calculate portfolio return
    const portfolioReturn = weights.reduce((sum, weight, i) => 
      sum + weight * assetStats[i].expectedReturn, 0
    );

    // Calculate portfolio risk
    let portfolioVariance = 0;
    for (let i = 0; i < weights.length; i++) {
      for (let j = 0; j < weights.length; j++) {
        portfolioVariance += weights[i] * weights[j] * covarianceMatrix[i][j];
      }
    }
    const portfolioRisk = Math.sqrt(portfolioVariance);

    // Calculate fitness based on objective
    let fitness = 0;
    
    switch (config.objective) {
      case 'max_sharpe':
        fitness = portfolioRisk > 0 ? (portfolioReturn - config.riskFreeRate) / portfolioRisk : 0;
        break;
      case 'min_risk':
        fitness = -portfolioRisk;
        break;
      case 'max_return':
        fitness = portfolioReturn;
        break;
      case 'risk_parity':
        // Risk parity: minimize difference in risk contributions
        const riskContributions = this.calculateRiskContributionArray(weights, covarianceMatrix);
        const targetContribution = 1 / weights.length;
        const deviations = riskContributions.map(rc => Math.abs(rc - targetContribution));
        fitness = -deviations.reduce((sum, dev) => sum + dev, 0);
        break;
    }

    // Apply constraint penalties
    const penalty = this.calculateConstraintPenalty(weights, config);
    fitness -= penalty;

    return fitness;
  }

  /**
   * Calculate constraint penalty
   */
  private calculateConstraintPenalty(weights: number[], config: OptimizationConfig): number {
    let penalty = 0;
    const constraints = config.constraints;

    // Weight constraints
    for (const weight of weights) {
      if (weight < constraints.minWeight) {
        penalty += (constraints.minWeight - weight) * 100;
      }
      if (weight > constraints.maxWeight) {
        penalty += (weight - constraints.maxWeight) * 100;
      }
    }

    // Number of assets constraints
    const activeAssets = weights.filter(w => w > 0.001).length;
    if (constraints.maxAssets && activeAssets > constraints.maxAssets) {
      penalty += (activeAssets - constraints.maxAssets) * 10;
    }
    if (activeAssets < constraints.minAssets) {
      penalty += (constraints.minAssets - activeAssets) * 10;
    }

    // Sum to 1 constraint
    const weightSum = weights.reduce((sum, w) => sum + w, 0);
    penalty += Math.abs(weightSum - 1) * 1000;

    return penalty;
  }

  /**
   * Evolve population using genetic operators
   */
  private evolvePopulation(
    population: number[][],
    fitnessScores: number[],
    numAssets: number
  ): number[][] {
    const newPopulation: number[][] = [];
    const eliteCount = Math.floor(this.populationSize * this.elitismRate);

    // Elitism: keep best individuals
    const sortedIndices = fitnessScores
      .map((fitness, index) => ({ fitness, index }))
      .sort((a, b) => b.fitness - a.fitness)
      .map(item => item.index);

    for (let i = 0; i < eliteCount; i++) {
      newPopulation.push([...population[sortedIndices[i]]]);
    }

    // Generate offspring
    while (newPopulation.length < this.populationSize) {
      const parent1 = this.tournamentSelection(population, fitnessScores);
      const parent2 = this.tournamentSelection(population, fitnessScores);
      
      let offspring1, offspring2;
      if (Math.random() < this.crossoverRate) {
        [offspring1, offspring2] = this.crossover(parent1, parent2);
      } else {
        offspring1 = [...parent1];
        offspring2 = [...parent2];
      }

      if (Math.random() < this.mutationRate) {
        offspring1 = this.mutate(offspring1);
      }
      if (Math.random() < this.mutationRate) {
        offspring2 = this.mutate(offspring2);
      }

      newPopulation.push(this.normalizeWeights(offspring1));
      if (newPopulation.length < this.populationSize) {
        newPopulation.push(this.normalizeWeights(offspring2));
      }
    }

    return newPopulation;
  }

  /**
   * Tournament selection
   */
  private tournamentSelection(population: number[][], fitnessScores: number[]): number[] {
    const tournamentSize = 3;
    let bestIndex = Math.floor(Math.random() * population.length);
    let bestFitness = fitnessScores[bestIndex];

    for (let i = 1; i < tournamentSize; i++) {
      const candidateIndex = Math.floor(Math.random() * population.length);
      if (fitnessScores[candidateIndex] > bestFitness) {
        bestIndex = candidateIndex;
        bestFitness = fitnessScores[candidateIndex];
      }
    }

    return [...population[bestIndex]];
  }

  /**
   * Crossover operation
   */
  private crossover(parent1: number[], parent2: number[]): [number[], number[]] {
    const crossoverPoint = Math.floor(Math.random() * parent1.length);
    
    const offspring1 = [
      ...parent1.slice(0, crossoverPoint),
      ...parent2.slice(crossoverPoint)
    ];
    
    const offspring2 = [
      ...parent2.slice(0, crossoverPoint),
      ...parent1.slice(crossoverPoint)
    ];

    return [offspring1, offspring2];
  }

  /**
   * Mutation operation
   */
  private mutate(individual: number[]): number[] {
    const mutated = [...individual];
    const mutationIndex = Math.floor(Math.random() * mutated.length);
    const mutationStrength = 0.1;
    
    mutated[mutationIndex] += (Math.random() - 0.5) * mutationStrength;
    mutated[mutationIndex] = Math.max(0, mutated[mutationIndex]);
    
    return mutated;
  }

  /**
   * Normalize weights to sum to 1
   */
  private normalizeWeights(weights: number[]): number[] {
    const sum = weights.reduce((s, w) => s + Math.max(0, w), 0);
    return sum > 0 ? weights.map(w => Math.max(0, w) / sum) : weights.map(() => 1 / weights.length);
  }

  /**
   * Check convergence
   */
  private hasConverged(history: OptimizationResult['convergenceHistory'], generation: number): boolean {
    if (generation < 50) return false;
    
    const recentHistory = history.slice(-20);
    const fitnessValues = recentHistory.map(h => h.bestFitness);
    const maxFitness = Math.max(...fitnessValues);
    const minFitness = Math.min(...fitnessValues);
    
    return (maxFitness - minFitness) < 0.0001;
  }

  /**
   * Calculate portfolio metrics
   */
  private calculatePortfolioMetrics(
    weights: number[],
    assetStats: ReturnType<typeof this.calculateAssetStatistics>,
    covarianceMatrix: number[][],
    config: OptimizationConfig
  ) {
    const expectedReturn = weights.reduce((sum, weight, i) => 
      sum + weight * assetStats[i].expectedReturn, 0
    );

    let portfolioVariance = 0;
    for (let i = 0; i < weights.length; i++) {
      for (let j = 0; j < weights.length; j++) {
        portfolioVariance += weights[i] * weights[j] * covarianceMatrix[i][j];
      }
    }
    const expectedRisk = Math.sqrt(portfolioVariance);

    const sharpeRatio = expectedRisk > 0 ? (expectedReturn - config.riskFreeRate) / expectedRisk : 0;

    // Diversification ratio
    const weightedAvgVol = weights.reduce((sum, weight, i) => 
      sum + weight * assetStats[i].volatility, 0
    );
    const diversificationRatio = expectedRisk > 0 ? weightedAvgVol / expectedRisk : 1;

    // Concentration index (Herfindahl)
    const concentrationIndex = weights.reduce((sum, weight) => sum + weight * weight, 0);

    // Simplified metrics (would need historical data for accurate calculation)
    const turnover = 0; // Would need previous weights
    const maxDrawdown = expectedRisk * 2; // Simplified estimate
    const calmarRatio = maxDrawdown > 0 ? expectedReturn / maxDrawdown : 0;
    const sortinoRatio = sharpeRatio * 1.2; // Simplified estimate

    return {
      expectedReturn,
      expectedRisk,
      sharpeRatio,
      diversificationRatio,
      concentrationIndex,
      turnover,
      maxDrawdown,
      calmarRatio,
      sortinoRatio
    };
  }

  /**
   * Calculate risk contribution for each asset
   */
  private calculateRiskContribution(
    weights: number[],
    covarianceMatrix: number[][],
    assets: AssetData[]
  ): Record<string, number> {
    const riskContributions = this.calculateRiskContributionArray(weights, covarianceMatrix);
    const result: Record<string, number> = {};
    
    assets.forEach((asset, index) => {
      result[asset.symbol] = riskContributions[index];
    });

    return result;
  }

  /**
   * Calculate risk contribution array
   */
  private calculateRiskContributionArray(weights: number[], covarianceMatrix: number[][]): number[] {
    const n = weights.length;
    const marginalContributions = Array(n).fill(0);
    
    // Calculate portfolio variance
    let portfolioVariance = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        portfolioVariance += weights[i] * weights[j] * covarianceMatrix[i][j];
      }
    }
    
    const portfolioRisk = Math.sqrt(portfolioVariance);
    
    if (portfolioRisk === 0) {
      return Array(n).fill(1 / n);
    }

    // Calculate marginal risk contributions
    for (let i = 0; i < n; i++) {
      let marginalRisk = 0;
      for (let j = 0; j < n; j++) {
        marginalRisk += weights[j] * covarianceMatrix[i][j];
      }
      marginalContributions[i] = (weights[i] * marginalRisk) / portfolioVariance;
    }

    return marginalContributions;
  }

  /**
   * Validate constraints
   */
  private validateConstraints(
    weights: number[],
    config: OptimizationConfig
  ): { satisfied: boolean; violations: string[] } {
    const violations: string[] = [];
    const constraints = config.constraints;

    // Check weight constraints
    weights.forEach((weight, index) => {
      if (weight < constraints.minWeight) {
        violations.push(`Asset ${index} weight ${weight.toFixed(4)} below minimum ${constraints.minWeight}`);
      }
      if (weight > constraints.maxWeight) {
        violations.push(`Asset ${index} weight ${weight.toFixed(4)} above maximum ${constraints.maxWeight}`);
      }
    });

    // Check sum constraint
    const weightSum = weights.reduce((sum, w) => sum + w, 0);
    if (Math.abs(weightSum - 1) > 0.001) {
      violations.push(`Weights sum to ${weightSum.toFixed(4)}, should be 1.000`);
    }

    // Check asset count constraints
    const activeAssets = weights.filter(w => w > 0.001).length;
    if (constraints.maxAssets && activeAssets > constraints.maxAssets) {
      violations.push(`${activeAssets} active assets exceeds maximum ${constraints.maxAssets}`);
    }
    if (activeAssets < constraints.minAssets) {
      violations.push(`${activeAssets} active assets below minimum ${constraints.minAssets}`);
    }

    return {
      satisfied: violations.length === 0,
      violations
    };
  }
}

// Export worker API
const optimizerWorker = new OptimizerWorker();
Comlink.expose(optimizerWorker);

export default optimizerWorker;
export type { OptimizerWorker };