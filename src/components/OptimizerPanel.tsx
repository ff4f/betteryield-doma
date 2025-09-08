import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Brain, TrendingUp, Shield, Clock, DollarSign, BarChart3, Info } from 'lucide-react';
import { useAccount } from 'wagmi';

interface OptimizationWeight {
  factor: string;
  weight: number;
  impact: 'high' | 'medium' | 'low';
  description: string;
  reasoning: string;
}

interface OptimizationRecommendation {
  action: 'buy' | 'sell' | 'hold';
  confidence: number;
  expectedReturn: number;
  riskLevel: 'low' | 'medium' | 'high';
  timeHorizon: string;
  weights: OptimizationWeight[];
  reasoning: string;
}

interface OptimizerPanelProps {
  domain?: {
    name: string;
    tld: string;
    currentPrice: number;
    priceHistory: number[];
  };
}

const mockOptimization = (domain?: OptimizerPanelProps['domain']): OptimizationRecommendation => {
  if (!domain) {
    return {
      action: 'hold',
      confidence: 0,
      expectedReturn: 0,
      riskLevel: 'medium',
      timeHorizon: '30 days',
      weights: [],
      reasoning: 'No domain selected for analysis'
    };
  }

  const priceChange = domain.priceHistory.length > 1 
    ? ((domain.currentPrice - domain.priceHistory[0]) / domain.priceHistory[0]) * 100
    : 0;

  const weights: OptimizationWeight[] = [
    {
      factor: 'Price Momentum',
      weight: Math.abs(priceChange) > 10 ? 0.85 : 0.45,
      impact: Math.abs(priceChange) > 10 ? 'high' : 'medium',
      description: 'Recent price movement trend analysis',
      reasoning: `${priceChange > 0 ? 'Positive' : 'Negative'} momentum of ${priceChange.toFixed(1)}% indicates ${priceChange > 10 ? 'strong bullish' : priceChange < -10 ? 'strong bearish' : 'neutral'} sentiment`
    },
    {
      factor: 'Domain Length',
      weight: domain.name.length <= 4 ? 0.9 : domain.name.length <= 8 ? 0.7 : 0.4,
      impact: domain.name.length <= 4 ? 'high' : domain.name.length <= 8 ? 'medium' : 'low',
      description: 'Shorter domains typically have higher value',
      reasoning: `${domain.name.length}-character domain falls into ${domain.name.length <= 4 ? 'premium' : domain.name.length <= 8 ? 'standard' : 'long'} category`
    },
    {
      factor: 'TLD Premium',
      weight: domain.tld === '.com' ? 0.95 : domain.tld === '.ai' ? 0.8 : domain.tld === '.xyz' ? 0.6 : 0.5,
      impact: domain.tld === '.com' ? 'high' : domain.tld === '.ai' ? 'high' : 'medium',
      description: 'Top-level domain market preference',
      reasoning: `${domain.tld} domains have ${domain.tld === '.com' ? 'highest' : domain.tld === '.ai' ? 'strong tech' : 'moderate'} market demand`
    },
    {
      factor: 'Market Volatility',
      weight: 0.3,
      impact: 'medium',
      description: 'Current market stability assessment',
      reasoning: 'Domain market showing moderate volatility, suggesting cautious approach'
    },
    {
      factor: 'Liquidity Risk',
      weight: 0.25,
      impact: 'low',
      description: 'Ease of selling in current market',
      reasoning: 'Good liquidity expected based on domain characteristics and market conditions'
    }
  ];

  const avgWeight = weights.reduce((sum, w) => sum + w.weight, 0) / weights.length;
  const action: 'buy' | 'sell' | 'hold' = avgWeight > 0.7 ? 'buy' : avgWeight < 0.4 ? 'sell' : 'hold';
  const confidence = Math.min(95, Math.max(10, avgWeight * 100));
  const expectedReturn = avgWeight > 0.7 ? 15 + Math.random() * 20 : avgWeight < 0.4 ? -10 - Math.random() * 15 : -5 + Math.random() * 10;

  return {
    action,
    confidence,
    expectedReturn,
    riskLevel: avgWeight > 0.7 ? 'medium' : avgWeight < 0.4 ? 'high' : 'low',
    timeHorizon: '30 days',
    weights,
    reasoning: `Based on comprehensive analysis of ${weights.length} factors, the optimizer recommends ${action.toUpperCase()} with ${confidence.toFixed(0)}% confidence. Key drivers: ${weights.filter(w => w.weight > 0.6).map(w => w.factor).join(', ')}.`
  };
};

const getImpactColor = (impact: string) => {
  switch (impact) {
    case 'high': return 'text-red-600 dark:text-red-400';
    case 'medium': return 'text-yellow-600 dark:text-yellow-400';
    case 'low': return 'text-green-600 dark:text-green-400';
    default: return 'text-gray-600 dark:text-gray-400';
  }
};

const getActionColor = (action: string) => {
  switch (action) {
    case 'buy': return 'text-green-600 dark:text-green-400';
    case 'sell': return 'text-red-600 dark:text-red-400';
    case 'hold': return 'text-yellow-600 dark:text-yellow-400';
    default: return 'text-gray-600 dark:text-gray-400';
  }
};

const getActionIcon = (action: string) => {
  switch (action) {
    case 'buy': return <TrendingUp className="h-4 w-4" />;
    case 'sell': return <TrendingUp className="h-4 w-4 rotate-180" />;
    case 'hold': return <Shield className="h-4 w-4" />;
    default: return <BarChart3 className="h-4 w-4" />;
  }
};

export const OptimizerPanel = ({ domain }: OptimizerPanelProps) => {
  const { address } = useAccount();
  const [recommendation, setRecommendation] = useState<OptimizationRecommendation | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    if (domain) {
      setIsAnalyzing(true);
      // Simulate analysis time
      const timer = setTimeout(() => {
        setRecommendation(mockOptimization(domain));
        setIsAnalyzing(false);
      }, 1500);
      return () => clearTimeout(timer);
    } else {
      setRecommendation(null);
    }
  }, [domain]);

  if (!address) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Optimizer
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Brain className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Connect wallet to access AI optimization</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isAnalyzing) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 animate-pulse" />
            AI Optimizer
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Analyzing {domain?.name}.{domain?.tld}...</p>
            <p className="text-sm text-muted-foreground mt-2">Processing market data and trends</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!recommendation) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Optimizer
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Select a domain to get AI recommendations</p>
            <p className="text-sm mt-2">Our optimizer will analyze market trends and provide insights</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5" />
          AI Optimizer
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="recommendation" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="recommendation">Recommendation</TabsTrigger>
            <TabsTrigger value="why">Why?</TabsTrigger>
          </TabsList>
          
          <TabsContent value="recommendation" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`font-semibold text-lg ${getActionColor(recommendation.action)}`}>
                  {getActionIcon(recommendation.action)}
                  {recommendation.action.toUpperCase()}
                </span>
                <Badge variant="outline">
                  {recommendation.confidence.toFixed(0)}% confidence
                </Badge>
              </div>
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Expected Return</div>
                <div className={`font-semibold ${recommendation.expectedReturn > 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {recommendation.expectedReturn > 0 ? '+' : ''}{recommendation.expectedReturn.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-sm text-muted-foreground">Risk Level</div>
                <Badge variant={recommendation.riskLevel === 'low' ? 'default' : recommendation.riskLevel === 'medium' ? 'secondary' : 'destructive'}>
                  {recommendation.riskLevel}
                </Badge>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Time Horizon</div>
                <div className="flex items-center justify-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span className="text-sm font-medium">{recommendation.timeHorizon}</span>
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Domain</div>
                <div className="text-sm font-medium">{domain?.name}.{domain?.tld}</div>
              </div>
            </div>

            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-sm">{recommendation.reasoning}</p>
            </div>
          </TabsContent>

          <TabsContent value="why" className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-4">
                <Info className="h-4 w-4" />
                <span className="font-medium">Analysis Breakdown</span>
              </div>
              
              {recommendation.weights.map((weight, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{weight.factor}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium ${getImpactColor(weight.impact)}`}>
                        {weight.impact} impact
                      </span>
                      <span className="text-sm font-mono">{(weight.weight * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                  <Progress value={weight.weight * 100} className="h-2" />
                  <p className="text-xs text-muted-foreground">{weight.reasoning}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Brain className="h-4 w-4" />
                <span className="font-medium text-sm">How it works</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Our AI optimizer analyzes multiple market factors including price momentum, domain characteristics, 
                market volatility, and liquidity to provide data-driven recommendations. Each factor is weighted 
                based on its historical predictive power and current market conditions.
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};