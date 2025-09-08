import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Target, 
  Plus, 
  Play, 
  Pause, 
  Trash2, 
  Edit, 
  TrendingUp, 
  TrendingDown, 
  DollarSign,
  Clock,
  AlertTriangle,
  CheckCircle,
  Settings,
  Zap
} from 'lucide-react';
import { useAccount } from 'wagmi';

type IntentType = 'buy_limit' | 'sell_limit' | 'stop_loss' | 'take_profit' | 'dca' | 'rebalance';
type IntentStatus = 'active' | 'paused' | 'completed' | 'cancelled' | 'failed';
type ExecutionMode = 'simulate' | 'execute';

interface StandingIntent {
  id: string;
  type: IntentType;
  name: string;
  description: string;
  domain: string;
  targetPrice?: number;
  amount?: number;
  conditions: {
    priceAbove?: number;
    priceBelow?: number;
    volumeAbove?: number;
    timeframe?: string;
    maxSlippage?: number;
  };
  status: IntentStatus;
  createdAt: number;
  lastExecuted?: number;
  executionCount: number;
  estimatedGas?: number;
  priority: 'low' | 'medium' | 'high';
}

interface StandingIntentsProps {
  domains?: {
    name: string;
    tld: string;
    currentPrice: number;
    volume24h?: number;
  }[];
}

const intentTypeLabels: Record<IntentType, string> = {
  buy_limit: 'Buy Limit',
  sell_limit: 'Sell Limit',
  stop_loss: 'Stop Loss',
  take_profit: 'Take Profit',
  dca: 'DCA (Dollar Cost Average)',
  rebalance: 'Portfolio Rebalance'
};

const intentTypeIcons: Record<IntentType, React.ReactNode> = {
  buy_limit: <TrendingUp className="h-4 w-4 text-green-600" />,
  sell_limit: <TrendingDown className="h-4 w-4 text-red-600" />,
  stop_loss: <AlertTriangle className="h-4 w-4 text-orange-600" />,
  take_profit: <CheckCircle className="h-4 w-4 text-blue-600" />,
  dca: <Clock className="h-4 w-4 text-purple-600" />,
  rebalance: <Settings className="h-4 w-4 text-gray-600" />
};

const statusColors: Record<IntentStatus, string> = {
  active: 'bg-green-100 text-green-800 border-green-200',
  paused: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  completed: 'bg-blue-100 text-blue-800 border-blue-200',
  cancelled: 'bg-gray-100 text-gray-800 border-gray-200',
  failed: 'bg-red-100 text-red-800 border-red-200'
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
};

const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const StandingIntents = ({ domains = [] }: StandingIntentsProps) => {
  const { address } = useAccount();
  const [executionMode, setExecutionMode] = useState<ExecutionMode>('simulate');
  const [intents, setIntents] = useState<StandingIntent[]>([]);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedIntent, setSelectedIntent] = useState<StandingIntent | null>(null);
  
  // New intent form state
  const [newIntent, setNewIntent] = useState<Partial<StandingIntent>>({
    type: 'buy_limit',
    name: '',
    description: '',
    domain: '',
    priority: 'medium',
    conditions: {}
  });

  // Mock data for demonstration
  useEffect(() => {
    if (address) {
      setIntents([
        {
          id: '1',
          type: 'buy_limit',
          name: 'Buy premium.eth below $500',
          description: 'Automatically purchase premium.eth when price drops below $500',
          domain: 'premium.eth',
          targetPrice: 500,
          amount: 1000,
          conditions: {
            priceBelow: 500,
            maxSlippage: 0.01
          },
          status: 'active',
          createdAt: Date.now() - 86400000,
          executionCount: 0,
          estimatedGas: 0.002,
          priority: 'high'
        },
        {
          id: '2',
          type: 'dca',
          name: 'DCA into crypto.eth',
          description: 'Buy $100 worth of crypto.eth every week',
          domain: 'crypto.eth',
          amount: 100,
          conditions: {
            timeframe: 'weekly'
          },
          status: 'active',
          createdAt: Date.now() - 172800000,
          lastExecuted: Date.now() - 86400000,
          executionCount: 3,
          estimatedGas: 0.001,
          priority: 'medium'
        },
        {
          id: '3',
          type: 'stop_loss',
          name: 'Stop loss for defi.eth',
          description: 'Sell defi.eth if price drops below $200',
          domain: 'defi.eth',
          targetPrice: 200,
          conditions: {
            priceBelow: 200
          },
          status: 'paused',
          createdAt: Date.now() - 259200000,
          executionCount: 0,
          estimatedGas: 0.0015,
          priority: 'high'
        }
      ]);
    }
  }, [address]);

  const createIntent = () => {
    if (!newIntent.name || !newIntent.domain || !newIntent.type) return;
    
    const intent: StandingIntent = {
      id: Date.now().toString(),
      type: newIntent.type,
      name: newIntent.name,
      description: newIntent.description || '',
      domain: newIntent.domain,
      targetPrice: newIntent.targetPrice,
      amount: newIntent.amount,
      conditions: newIntent.conditions || {},
      status: 'active',
      createdAt: Date.now(),
      executionCount: 0,
      priority: newIntent.priority || 'medium'
    };
    
    setIntents(prev => [intent, ...prev]);
    setNewIntent({
      type: 'buy_limit',
      name: '',
      description: '',
      domain: '',
      priority: 'medium',
      conditions: {}
    });
    setIsCreateDialogOpen(false);
  };

  const toggleIntentStatus = (id: string) => {
    setIntents(prev => prev.map(intent => {
      if (intent.id === id) {
        return {
          ...intent,
          status: intent.status === 'active' ? 'paused' : 'active'
        };
      }
      return intent;
    }));
  };

  const deleteIntent = (id: string) => {
    setIntents(prev => prev.filter(intent => intent.id !== id));
  };

  const activeIntents = intents.filter(intent => intent.status === 'active');
  const pausedIntents = intents.filter(intent => intent.status === 'paused');
  const completedIntents = intents.filter(intent => ['completed', 'cancelled', 'failed'].includes(intent.status));

  if (!address) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Standing Intents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Connect wallet to manage standing intents</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Standing Intents
            <Badge variant="secondary">{activeIntents.length} active</Badge>
          </CardTitle>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="execution-mode" className="text-sm font-medium">
                Mode:
              </Label>
              <div className="flex items-center gap-2">
                <span className={`text-sm ${executionMode === 'simulate' ? 'font-medium' : 'text-muted-foreground'}`}>
                  SIMULATE
                </span>
                <Switch
                  id="execution-mode"
                  checked={executionMode === 'execute'}
                  onCheckedChange={(checked) => setExecutionMode(checked ? 'execute' : 'simulate')}
                />
                <span className={`text-sm ${executionMode === 'execute' ? 'font-medium' : 'text-muted-foreground'}`}>
                  EXECUTE
                </span>
              </div>
            </div>
            
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  New Intent
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Create Standing Intent</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="intent-type">Intent Type</Label>
                    <Select
                      value={newIntent.type}
                      onValueChange={(value) => setNewIntent(prev => ({ ...prev, type: value as IntentType }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(intentTypeLabels).map(([key, label]) => (
                          <SelectItem key={key} value={key}>
                            <div className="flex items-center gap-2">
                              {intentTypeIcons[key as IntentType]}
                              {label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="intent-name">Name</Label>
                    <Input
                      id="intent-name"
                      value={newIntent.name}
                      onChange={(e) => setNewIntent(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., Buy premium.eth below $500"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="intent-domain">Domain</Label>
                    <Select
                      value={newIntent.domain}
                      onValueChange={(value) => setNewIntent(prev => ({ ...prev, domain: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select domain" />
                      </SelectTrigger>
                      <SelectContent>
                        {domains.map((domain, index) => (
                          <SelectItem key={index} value={`${domain.name}.${domain.tld}`}>
                            {domain.name}.{domain.tld} - {formatCurrency(domain.currentPrice)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="target-price">Target Price ($)</Label>
                      <Input
                        id="target-price"
                        type="number"
                        value={newIntent.targetPrice || ''}
                        onChange={(e) => setNewIntent(prev => ({ ...prev, targetPrice: Number(e.target.value) }))}
                        placeholder="0.00"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="amount">Amount ($)</Label>
                      <Input
                        id="amount"
                        type="number"
                        value={newIntent.amount || ''}
                        onChange={(e) => setNewIntent(prev => ({ ...prev, amount: Number(e.target.value) }))}
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="description">Description (Optional)</Label>
                    <Textarea
                      id="description"
                      value={newIntent.description}
                      onChange={(e) => setNewIntent(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Describe the intent conditions..."
                      rows={2}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="priority">Priority</Label>
                    <Select
                      value={newIntent.priority}
                      onValueChange={(value) => setNewIntent(prev => ({ ...prev, priority: value as 'low' | 'medium' | 'high' }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button onClick={createIntent} className="flex-1">
                      Create Intent
                    </Button>
                    <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        
        {executionMode === 'simulate' && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-2 text-blue-700">
              <Zap className="h-4 w-4" />
              <span className="text-sm font-medium">Simulation Mode</span>
            </div>
            <p className="text-sm text-blue-600 mt-1">
              Intents will be simulated without executing real transactions. Switch to EXECUTE mode to enable live trading.
            </p>
          </div>
        )}
      </CardHeader>
      
      <CardContent>
        <Tabs defaultValue="active" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="active">Active ({activeIntents.length})</TabsTrigger>
            <TabsTrigger value="paused">Paused ({pausedIntents.length})</TabsTrigger>
            <TabsTrigger value="history">History ({completedIntents.length})</TabsTrigger>
          </TabsList>
          
          <TabsContent value="active" className="space-y-3">
            {activeIntents.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Target className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No active intents</p>
                <p className="text-sm">Create your first standing intent to get started</p>
              </div>
            ) : (
              activeIntents.map((intent) => (
                <Card key={intent.id} className="border-l-4 border-l-green-500">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {intentTypeIcons[intent.type]}
                          <h4 className="font-medium">{intent.name}</h4>
                          <Badge className={statusColors[intent.status]}>
                            {intent.status}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {intent.priority}
                          </Badge>
                        </div>
                        
                        <p className="text-sm text-muted-foreground mb-3">
                          {intent.description}
                        </p>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-muted-foreground">Domain:</span>
                            <span className="ml-2 font-mono">{intent.domain}</span>
                          </div>
                          {intent.targetPrice && (
                            <div>
                              <span className="text-muted-foreground">Target:</span>
                              <span className="ml-2 font-mono">{formatCurrency(intent.targetPrice)}</span>
                            </div>
                          )}
                          {intent.amount && (
                            <div>
                              <span className="text-muted-foreground">Amount:</span>
                              <span className="ml-2 font-mono">{formatCurrency(intent.amount)}</span>
                            </div>
                          )}
                          <div>
                            <span className="text-muted-foreground">Created:</span>
                            <span className="ml-2">{formatDate(intent.createdAt)}</span>
                          </div>
                        </div>
                        
                        {intent.estimatedGas && (
                          <div className="mt-2 text-xs text-muted-foreground">
                            Est. Gas: {intent.estimatedGas} ETH
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2 ml-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleIntentStatus(intent.id)}
                        >
                          <Pause className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedIntent(intent)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deleteIntent(intent.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
          
          <TabsContent value="paused" className="space-y-3">
            {pausedIntents.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Pause className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No paused intents</p>
              </div>
            ) : (
              pausedIntents.map((intent) => (
                <Card key={intent.id} className="border-l-4 border-l-yellow-500">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {intentTypeIcons[intent.type]}
                          <h4 className="font-medium">{intent.name}</h4>
                          <Badge className={statusColors[intent.status]}>
                            {intent.status}
                          </Badge>
                        </div>
                        
                        <p className="text-sm text-muted-foreground mb-2">
                          {intent.description}
                        </p>
                        
                        <div className="text-sm text-muted-foreground">
                          Domain: {intent.domain} • Created: {formatDate(intent.createdAt)}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 ml-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleIntentStatus(intent.id)}
                        >
                          <Play className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deleteIntent(intent.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
          
          <TabsContent value="history" className="space-y-3">
            {completedIntents.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No completed intents</p>
              </div>
            ) : (
              completedIntents.map((intent) => (
                <Card key={intent.id} className="border-l-4 border-l-gray-300">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {intentTypeIcons[intent.type]}
                          <h4 className="font-medium">{intent.name}</h4>
                          <Badge className={statusColors[intent.status]}>
                            {intent.status}
                          </Badge>
                        </div>
                        
                        <p className="text-sm text-muted-foreground mb-2">
                          {intent.description}
                        </p>
                        
                        <div className="text-sm text-muted-foreground">
                          Domain: {intent.domain} • Executions: {intent.executionCount}
                          {intent.lastExecuted && ` • Last: ${formatDate(intent.lastExecuted)}`}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};