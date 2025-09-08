import { RebalanceConstraints } from '../types';

// Risk management configuration
export interface RiskConfig {
  // Slippage controls
  maxSlippageBps: number; // Maximum slippage in basis points
  slippageWarningBps: number; // Warning threshold for slippage
  
  // Budget controls
  maxBudgetPerSession: number; // Maximum budget per rebalance session
  maxBudgetPercentage: number; // Maximum percentage of portfolio to rebalance
  
  // Order controls
  maxOrdersPerSession: number; // Maximum number of orders per session
  maxOrderValue: number; // Maximum value per individual order
  minOrderValue: number; // Minimum value per individual order
  
  // Exposure controls
  maxExposurePerTLD: number; // Maximum exposure percentage per TLD
  maxConcentrationRisk: number; // Maximum concentration in single domain
  
  // Domain validation
  allowedTLDs: string[]; // Whitelist of allowed TLDs
  minDomainLength: number; // Minimum domain length
  maxDomainLength: number; // Maximum domain length
  
  // Time controls
  minTimeBetweenRebalances: number; // Minimum time between rebalances (ms)
  maxExecutionTime: number; // Maximum execution time per session (ms)
}

// Default risk configuration
export const DEFAULT_RISK_CONFIG: RiskConfig = {
  maxSlippageBps: 200, // 2%
  slippageWarningBps: 100, // 1%
  maxBudgetPerSession: 50000, // $50k
  maxBudgetPercentage: 0.25, // 25%
  maxOrdersPerSession: 20,
  maxOrderValue: 10000, // $10k
  minOrderValue: 100, // $100
  maxExposurePerTLD: 0.4, // 40%
  maxConcentrationRisk: 0.1, // 10%
  allowedTLDs: ['eth', 'com', 'xyz', 'ai', 'io', 'org', 'net'],
  minDomainLength: 3,
  maxDomainLength: 20,
  minTimeBetweenRebalances: 6 * 60 * 60 * 1000, // 6 hours
  maxExecutionTime: 30 * 60 * 1000 // 30 minutes
};

// Risk violation types
export type RiskViolationType = 
  | 'SLIPPAGE_EXCEEDED'
  | 'BUDGET_EXCEEDED'
  | 'ORDER_LIMIT_EXCEEDED'
  | 'ORDER_VALUE_INVALID'
  | 'EXPOSURE_EXCEEDED'
  | 'CONCENTRATION_RISK'
  | 'INVALID_TLD'
  | 'INVALID_DOMAIN_LENGTH'
  | 'REBALANCE_TOO_FREQUENT'
  | 'EXECUTION_TIMEOUT';

export interface RiskViolation {
  type: RiskViolationType;
  message: string;
  severity: 'warning' | 'error' | 'critical';
  value?: number;
  limit?: number;
  suggestion?: string;
}

export interface RiskAssessment {
  passed: boolean;
  violations: RiskViolation[];
  warnings: RiskViolation[];
  riskScore: number; // 0-100, higher is riskier
}

// Domain validation
export interface DomainValidation {
  domain: string;
  tld: string;
  length: number;
  isValid: boolean;
  violations: RiskViolation[];
}

// Order validation
export interface OrderValidation {
  orderId: string;
  domain: string;
  value: number;
  slippageBps: number;
  isValid: boolean;
  violations: RiskViolation[];
}

// Portfolio exposure analysis
export interface ExposureAnalysis {
  tldExposures: Record<string, number>; // TLD -> percentage
  concentrationRisks: Array<{ domain: string; percentage: number }>;
  totalExposure: number;
  diversificationScore: number; // 0-100, higher is better
}

// Risk Engine class
export class RiskEngine {
  private config: RiskConfig;
  private lastRebalanceTime: number = 0;
  private sessionStartTime: number = 0;
  private sessionOrderCount: number = 0;
  private sessionBudgetUsed: number = 0;

  constructor(config: Partial<RiskConfig> = {}) {
    this.config = { ...DEFAULT_RISK_CONFIG, ...config };
  }

  // Update risk configuration
  updateConfig(config: Partial<RiskConfig>): void {
    this.config = { ...this.config, ...config };
  }

  // Start a new rebalance session
  startSession(): RiskAssessment {
    const now = Date.now();
    const violations: RiskViolation[] = [];
    
    // Check minimum time between rebalances
    if (this.lastRebalanceTime > 0) {
      const timeSinceLastRebalance = now - this.lastRebalanceTime;
      if (timeSinceLastRebalance < this.config.minTimeBetweenRebalances) {
        violations.push({
          type: 'REBALANCE_TOO_FREQUENT',
          message: `Rebalance attempted too soon. Wait ${Math.ceil((this.config.minTimeBetweenRebalances - timeSinceLastRebalance) / (60 * 1000))} more minutes.`,
          severity: 'error',
          value: timeSinceLastRebalance,
          limit: this.config.minTimeBetweenRebalances,
          suggestion: 'Wait for the minimum time interval before rebalancing again.'
        });
      }
    }

    this.sessionStartTime = now;
    this.sessionOrderCount = 0;
    this.sessionBudgetUsed = 0;

    return {
      passed: violations.length === 0,
      violations,
      warnings: [],
      riskScore: violations.length > 0 ? 80 : 20
    };
  }

  // Validate a domain
  validateDomain(domain: string): DomainValidation {
    const violations: RiskViolation[] = [];
    const parts = domain.split('.');
    const tld = parts[parts.length - 1]?.toLowerCase() || '';
    const name = parts.slice(0, -1).join('.');
    const length = name.length;

    // Check TLD whitelist
    if (!this.config.allowedTLDs.includes(tld)) {
      violations.push({
        type: 'INVALID_TLD',
        message: `TLD '${tld}' is not in the allowed list: ${this.config.allowedTLDs.join(', ')}`,
        severity: 'error',
        suggestion: `Use one of the allowed TLDs: ${this.config.allowedTLDs.join(', ')}`
      });
    }

    // Check domain length
    if (length < this.config.minDomainLength) {
      violations.push({
        type: 'INVALID_DOMAIN_LENGTH',
        message: `Domain name '${name}' is too short (${length} chars). Minimum: ${this.config.minDomainLength}`,
        severity: 'error',
        value: length,
        limit: this.config.minDomainLength,
        suggestion: 'Use a longer domain name to meet minimum requirements.'
      });
    }

    if (length > this.config.maxDomainLength) {
      violations.push({
        type: 'INVALID_DOMAIN_LENGTH',
        message: `Domain name '${name}' is too long (${length} chars). Maximum: ${this.config.maxDomainLength}`,
        severity: 'error',
        value: length,
        limit: this.config.maxDomainLength,
        suggestion: 'Use a shorter domain name to meet maximum requirements.'
      });
    }

    return {
      domain,
      tld,
      length,
      isValid: violations.length === 0,
      violations
    };
  }

  // Validate an order
  validateOrder(
    orderId: string,
    domain: string,
    value: number,
    expectedPrice: number,
    actualPrice: number
  ): OrderValidation {
    const violations: RiskViolation[] = [];
    const slippageBps = Math.abs((actualPrice - expectedPrice) / expectedPrice) * 10000;

    // Check order value limits
    if (value < this.config.minOrderValue) {
      violations.push({
        type: 'ORDER_VALUE_INVALID',
        message: `Order value $${value} is below minimum $${this.config.minOrderValue}`,
        severity: 'error',
        value,
        limit: this.config.minOrderValue,
        suggestion: 'Increase order size or combine with other orders.'
      });
    }

    if (value > this.config.maxOrderValue) {
      violations.push({
        type: 'ORDER_VALUE_INVALID',
        message: `Order value $${value} exceeds maximum $${this.config.maxOrderValue}`,
        severity: 'error',
        value,
        limit: this.config.maxOrderValue,
        suggestion: 'Split large orders into smaller ones.'
      });
    }

    // Check slippage
    if (slippageBps > this.config.maxSlippageBps) {
      violations.push({
        type: 'SLIPPAGE_EXCEEDED',
        message: `Slippage ${(slippageBps / 100).toFixed(2)}% exceeds maximum ${(this.config.maxSlippageBps / 100).toFixed(2)}%`,
        severity: 'error',
        value: slippageBps,
        limit: this.config.maxSlippageBps,
        suggestion: 'Wait for better market conditions or increase slippage tolerance.'
      });
    } else if (slippageBps > this.config.slippageWarningBps) {
      violations.push({
        type: 'SLIPPAGE_EXCEEDED',
        message: `High slippage detected: ${(slippageBps / 100).toFixed(2)}%`,
        severity: 'warning',
        value: slippageBps,
        limit: this.config.slippageWarningBps,
        suggestion: 'Consider waiting for better market conditions.'
      });
    }

    // Check session limits
    if (this.sessionOrderCount >= this.config.maxOrdersPerSession) {
      violations.push({
        type: 'ORDER_LIMIT_EXCEEDED',
        message: `Maximum orders per session (${this.config.maxOrdersPerSession}) exceeded`,
        severity: 'error',
        value: this.sessionOrderCount + 1,
        limit: this.config.maxOrdersPerSession,
        suggestion: 'Complete current session before placing more orders.'
      });
    }

    if (this.sessionBudgetUsed + value > this.config.maxBudgetPerSession) {
      violations.push({
        type: 'BUDGET_EXCEEDED',
        message: `Session budget limit $${this.config.maxBudgetPerSession} would be exceeded`,
        severity: 'error',
        value: this.sessionBudgetUsed + value,
        limit: this.config.maxBudgetPerSession,
        suggestion: 'Reduce order size or complete current session.'
      });
    }

    return {
      orderId,
      domain,
      value,
      slippageBps,
      isValid: violations.filter(v => v.severity === 'error').length === 0,
      violations
    };
  }

  // Analyze portfolio exposure
  analyzeExposure(portfolio: Array<{ domain: string; value: number; tld: string }>): ExposureAnalysis {
    const totalValue = portfolio.reduce((sum, item) => sum + item.value, 0);
    const tldExposures: Record<string, number> = {};
    const concentrationRisks: Array<{ domain: string; percentage: number }> = [];

    // Calculate TLD exposures
    for (const item of portfolio) {
      const tldExposure = (tldExposures[item.tld] || 0) + item.value;
      tldExposures[item.tld] = tldExposure;

      // Check individual domain concentration
      const domainPercentage = item.value / totalValue;
      if (domainPercentage > this.config.maxConcentrationRisk) {
        concentrationRisks.push({
          domain: item.domain,
          percentage: domainPercentage
        });
      }
    }

    // Convert to percentages
    for (const tld in tldExposures) {
      tldExposures[tld] = tldExposures[tld] / totalValue;
    }

    // Calculate diversification score
    const numTLDs = Object.keys(tldExposures).length;
    const maxExposure = Math.max(...Object.values(tldExposures));
    const diversificationScore = Math.max(0, 100 - (maxExposure * 100) - (concentrationRisks.length * 20));

    return {
      tldExposures,
      concentrationRisks,
      totalExposure: totalValue,
      diversificationScore
    };
  }

  // Record successful order execution
  recordOrderExecution(value: number): void {
    this.sessionOrderCount++;
    this.sessionBudgetUsed += value;
  }

  // Complete rebalance session
  completeSession(): void {
    this.lastRebalanceTime = Date.now();
  }

  // Check if session has timed out
  checkSessionTimeout(): boolean {
    if (this.sessionStartTime === 0) return false;
    return (Date.now() - this.sessionStartTime) > this.config.maxExecutionTime;
  }

  // Get current risk metrics
  getCurrentMetrics() {
    return {
      sessionOrderCount: this.sessionOrderCount,
      sessionBudgetUsed: this.sessionBudgetUsed,
      sessionBudgetRemaining: this.config.maxBudgetPerSession - this.sessionBudgetUsed,
      ordersRemaining: this.config.maxOrdersPerSession - this.sessionOrderCount,
      timeSinceLastRebalance: this.lastRebalanceTime > 0 ? Date.now() - this.lastRebalanceTime : 0,
      sessionDuration: this.sessionStartTime > 0 ? Date.now() - this.sessionStartTime : 0
    };
  }
}

// Global risk engine instance
export const riskEngine = new RiskEngine();

// Utility functions
export function formatRiskViolation(violation: RiskViolation): string {
  let message = `[${violation.severity.toUpperCase()}] ${violation.message}`;
  if (violation.suggestion) {
    message += ` Suggestion: ${violation.suggestion}`;
  }
  return message;
}

export function calculateRiskScore(violations: RiskViolation[]): number {
  let score = 0;
  for (const violation of violations) {
    switch (violation.severity) {
      case 'critical': score += 40; break;
      case 'error': score += 25; break;
      case 'warning': score += 10; break;
    }
  }
  return Math.min(100, score);
}

export function isHighRisk(assessment: RiskAssessment): boolean {
  return assessment.riskScore > 60 || 
         assessment.violations.some(v => v.severity === 'critical');
}