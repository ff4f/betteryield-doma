import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";

interface Settings {
  defaultTldMix: { com: number; ai: number; others: number };
  maxSlippageBps: number;
  notifications: boolean;
}

export default function Settings() {
  const [settings, setSettings] = useState<Settings>({
    defaultTldMix: { com: 40, ai: 30, others: 30 },
    maxSlippageBps: 500,
    notifications: true,
  });

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("by:settings");
    if (saved) {
      setSettings(JSON.parse(saved));
    }
  }, []);

  // Save to localStorage
  const updateSettings = (newSettings: Partial<Settings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    localStorage.setItem("by:settings", JSON.stringify(updated));
  };

  const updateTldMix = (type: 'com' | 'ai' | 'others', value: number) => {
    const total = 100;
    const otherKeys = Object.keys(settings.defaultTldMix).filter(k => k !== type) as Array<'com' | 'ai' | 'others'>;
    const otherSum = otherKeys.reduce((sum, key) => sum + settings.defaultTldMix[key], 0);
    const remaining = total - value;
    
    if (remaining >= 0 && otherSum > 0) {
      const scale = remaining / otherSum;
      const newMix = { ...settings.defaultTldMix, [type]: value };
      otherKeys.forEach(key => {
        newMix[key] = Math.round(settings.defaultTldMix[key] * scale);
      });
      updateSettings({ defaultTldMix: newMix });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Configure your trading preferences</p>
      </div>

      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          Subgraph/Poll/RPC not configured — mock mode ON
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Environment */}
        <Card>
          <CardHeader>
            <CardTitle>Environment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>GraphQL Endpoint</Label>
              <Input readOnly value="https://api.doma.xyz/graphql" />
            </div>
            <div className="space-y-2">
              <Label>Poll API URL</Label>
              <Input readOnly value="https://poll.doma.xyz" />
            </div>
            <div className="space-y-2">
              <Label>RPC URL</Label>
              <Input readOnly value="https://rpc.doma.xyz" />
            </div>
          </CardContent>
        </Card>

        {/* Risk/Rules */}
        <Card>
          <CardHeader>
            <CardTitle>Risk & Rules</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Default TLD Mix */}
            <div className="space-y-4">
              <h4 className="font-medium">Default TLD Allocation</h4>
              
              <div className="space-y-2">
                <Label>.COM: {settings.defaultTldMix.com}%</Label>
                <Slider
                  value={[settings.defaultTldMix.com]}
                  onValueChange={([value]) => updateTldMix('com', value)}
                  min={0}
                  max={100}
                  step={5}
                />
              </div>
              
              <div className="space-y-2">
                <Label>.AI: {settings.defaultTldMix.ai}%</Label>
                <Slider
                  value={[settings.defaultTldMix.ai]}
                  onValueChange={([value]) => updateTldMix('ai', value)}
                  min={0}
                  max={100}
                  step={5}
                />
              </div>
              
              <div className="space-y-2">
                <Label>Others: {settings.defaultTldMix.others}%</Label>
                <Slider
                  value={[settings.defaultTldMix.others]}
                  onValueChange={([value]) => updateTldMix('others', value)}
                  min={0}
                  max={100}
                  step={5}
                />
              </div>
              
              <div className="text-sm text-muted-foreground">
                Total: {settings.defaultTldMix.com + settings.defaultTldMix.ai + settings.defaultTldMix.others}%
              </div>
            </div>

            {/* Max Slippage */}
            <div className="space-y-2">
              <Label htmlFor="slippage">Max Slippage (bps)</Label>
              <Input
                id="slippage"
                type="number"
                value={settings.maxSlippageBps}
                onChange={(e) => updateSettings({ maxSlippageBps: parseInt(e.target.value) || 500 })}
              />
            </div>

            {/* Notifications */}
            <div className="flex items-center justify-between">
              <Label htmlFor="notifications">Enable Notifications</Label>
              <Switch
                id="notifications"
                checked={settings.notifications}
                onCheckedChange={(notifications) => updateSettings({ notifications })}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}