import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { 
  ArrowRight, 
  PieChart, 
  Zap, 
  Shield, 
  BarChart3, 
  Shuffle,
  Target,
  TrendingUp,
  Clock
} from "lucide-react";

export default function Landing() {
  const stats = [
    { label: "Domains Listed", value: "364.3M", icon: BarChart3 },
    { label: "Industry Value", value: "$350B", icon: TrendingUp },
    { label: "Execution Speed", value: "1-click", icon: Clock },
  ];

  const features = [
    {
      icon: PieChart,
      title: "Smart Portfolio Analysis",
      description: "Real-time allocation tracking across TLDs with automated rebalancing suggestions"
    },
    {
      icon: Shuffle,
      title: "Intelligent Rebalancing",
      description: "Rule-based optimizer that identifies overweight positions and suggests optimal trades"
    },
    {
      icon: Target,
      title: "Precision Execution",
      description: "One-click auto-listing and auto-bidding with slippage protection"
    },
    {
      icon: Shield,
      title: "Risk Management",
      description: "Built-in constraints for length, slippage, and allocation limits"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      {/* Hero Section */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-accent opacity-30" />
        <div className="relative px-6 py-24 text-center max-w-4xl mx-auto">
          
          
          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent">
            BetterYield
          </h1>
          
          <p className="text-xl md:text-2xl font-medium mb-4 text-foreground">
            Smart Rebalancer + Auto-List
          </p>
          
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Optimize your domain portfolio with intelligent rebalancing, automated trading, 
            and real-time market insights. Built for DomainFi (Doma) ecosystem.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <Button asChild variant="hero" size="lg">
              <Link to="/portfolio">
                View Portfolio
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            
            <Button asChild variant="outline" size="lg">
              <Link to="/market">
                Explore Market
              </Link>
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {stats.map((stat) => (
              <Card key={stat.label} className="bg-card/50 backdrop-blur border-primary/10">
                <CardContent className="p-6 text-center">
                  <stat.icon className="h-8 w-8 text-primary mx-auto mb-3" />
                  <div className="text-3xl font-bold text-primary mb-1">
                    {stat.value}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {stat.label}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Problem Section */}
      <div className="px-6 py-16 max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4">The Problem</h2>
          <p className="text-lg text-muted-foreground">
            Domain portfolio management is complex, time-consuming, and error-prone
          </p>
        </div>
        
        <div className="bg-card/30 rounded-2xl p-8 border border-destructive/20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="font-semibold mb-3 text-destructive">Manual Tracking</h3>
              <p className="text-muted-foreground">
                Traders struggle to track allocation across TLDs, missing optimal rebalancing opportunities
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-3 text-destructive">Execution Friction</h3>
              <p className="text-muted-foreground">
                Multiple clicks, approvals, and manual order management create costly delays
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Solution Section */}
      <div className="px-6 py-16 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4">The Solution</h2>
          <p className="text-lg text-muted-foreground">
            Automated portfolio optimization with one-click execution
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {features.map((feature) => (
            <Card key={feature.title} className="bg-gradient-card border-primary/10 hover:border-primary/20 transition-all">
              <CardContent className="p-6">
                <feature.icon className="h-8 w-8 text-primary mb-4" />
                <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* How it Works */}
      <div className="px-6 py-16 max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4">How It Works</h2>
          <p className="text-lg text-muted-foreground">
            Three steps to optimized domain trading
          </p>
        </div>

        <div className="space-y-8">
          {[
            {
              step: "01",
              title: "Connect & Analyze",
              description: "Connect your wallet to automatically track your domain portfolio across all TLDs"
            },
            {
              step: "02", 
              title: "Set Targets",
              description: "Define your ideal allocation weights and risk constraints using our intuitive interface"
            },
            {
              step: "03",
              title: "Execute & Optimize", 
              description: "One-click auto-listing of overweight positions and auto-bidding on underweight targets"
            }
          ].map((item, index) => (
            <div key={item.step} className="flex items-start gap-6">
              <div className="flex-shrink-0 w-12 h-12 bg-gradient-primary text-white rounded-full flex items-center justify-center font-bold">
                {item.step}
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="px-6 py-16 text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold mb-6">
            Ready to Optimize Your Portfolio?
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Join the next generation of domain traders using intelligent automation
          </p>
          <Button asChild variant="hero" size="lg">
            <Link to="/portfolio">
              Get Started
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}