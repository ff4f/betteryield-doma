import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRebalanceSlice } from "@/store/useRebalanceSlice";
import { usePortfolioSlice } from "@/store/usePortfolioSlice";

import { makeSuggestions } from "@/lib/optimizer";
import { Shuffle } from "lucide-react";

export const RebalancePanel = () => {
  const {
    targetWeights,
    constraints,
    keyword,
    suggestedSells,
    suggestedBuys,
    selection,
    setTargetWeights,
    setConstraints,
    setKeyword,
    setSuggestedSells,
    setSuggestedBuys,
    toggleSellSelection,
    toggleBuySelection,
  } = useRebalanceSlice();
  
  const { holdings } = usePortfolioSlice();

  // Ensure weights sum to 100
  const updateWeight = (type: 'com' | 'ai' | 'others', value: number) => {
    const total = 100;
    const otherKeys = Object.keys(targetWeights).filter(k => k !== type) as Array<'com' | 'ai' | 'others'>;
    const otherSum = otherKeys.reduce((sum, key) => sum + targetWeights[key], 0);
    const remaining = total - value;
    
    if (remaining >= 0 && otherSum > 0) {
      const scale = remaining / otherSum;
      const newWeights = { ...targetWeights, [type]: value };
      otherKeys.forEach(key => {
        newWeights[key] = Math.round(targetWeights[key] * scale);
      });
      setTargetWeights(newWeights);
    }
  };

  const generateSuggestions = () => {
    const suggestions = makeSuggestions({
      holdings,
      market: [],
      targetWeights,
      constraints,
      keyword,
    });
    setSuggestedSells(suggestions.sells);
    setSuggestedBuys(suggestions.buys);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Configuration Panel */}
      <Card>
        <CardHeader>
          <CardTitle>Target Allocation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Target Weights */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>.COM: {targetWeights.com}%</Label>
              <Slider
                value={[targetWeights.com]}
                onValueChange={([value]) => updateWeight('com', value)}
                min={0}
                max={100}
                step={5}
              />
            </div>
            
            <div className="space-y-2">
              <Label>.AI: {targetWeights.ai}%</Label>
              <Slider
                value={[targetWeights.ai]}
                onValueChange={([value]) => updateWeight('ai', value)}
                min={0}
                max={100}
                step={5}
              />
            </div>
            
            <div className="space-y-2">
              <Label>Others: {targetWeights.others}%</Label>
              <Slider
                value={[targetWeights.others]}
                onValueChange={([value]) => updateWeight('others', value)}
                min={0}
                max={100}
                step={5}
              />
            </div>
            
            <div className="text-sm text-muted-foreground">
              Total: {targetWeights.com + targetWeights.ai + targetWeights.others}%
            </div>
          </div>

          {/* Constraints */}
          <div className="space-y-4">
            <h4 className="font-medium">Constraints & Filters</h4>
            
            <div className="space-y-2">
              <Label htmlFor="keyword">Keyword Filter</Label>
              <Input
                id="keyword"
                type="text"
                placeholder="e.g. crypto, ai, tech..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="budget">Budget (USDC)</Label>
              <Input
                id="budget"
                type="number"
                placeholder="50000"
                value={constraints.budget || ''}
                onChange={(e) => setConstraints({ ...constraints, budget: parseInt(e.target.value) || 50000 })}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="maxLength">Max Length</Label>
              <Input
                id="maxLength"
                type="number"
                value={constraints.maxLength}
                onChange={(e) => setConstraints({ ...constraints, maxLength: parseInt(e.target.value) || 10 })}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="maxSlippage">Max Slippage (bps)</Label>
              <Input
                id="maxSlippage"
                type="number"
                value={constraints.maxSlippageBps}
                onChange={(e) => setConstraints({ ...constraints, maxSlippageBps: parseInt(e.target.value) || 500 })}
              />
            </div>
          </div>

          <Button onClick={generateSuggestions} className="w-full">
            <Shuffle className="h-4 w-4 mr-2" />
            Generate Suggestions
          </Button>
        </CardContent>
      </Card>

      {/* Suggestions Panel */}
      <div className="space-y-4">
        {/* Suggested Sells */}
        <Card>
          <CardHeader>
            <CardTitle>Suggested Sells ({suggestedSells.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {suggestedSells.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12"></TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suggestedSells.map((item) => (
                    <TableRow key={item.tokenId}>
                      <TableCell>
                        <Checkbox
                          checked={selection.sells.has(item.tokenId)}
                          onCheckedChange={() => toggleSellSelection(item.tokenId)}
                        />
                      </TableCell>
                      <TableCell>
                        {item.name}{item.tld}
                      </TableCell>
                      <TableCell>
                        ${item.price.amount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {item.reason}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                No sells suggested. Run optimizer first.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Suggested Buys */}
        <Card>
          <CardHeader>
            <CardTitle>Suggested Buys ({suggestedBuys.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {suggestedBuys.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12"></TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suggestedBuys.map((item) => (
                    <TableRow key={item.tokenId}>
                      <TableCell>
                        <Checkbox
                          checked={selection.buys.has(item.tokenId)}
                          onCheckedChange={() => toggleBuySelection(item.tokenId)}
                        />
                      </TableCell>
                      <TableCell>
                        {item.name}{item.tld}
                      </TableCell>
                      <TableCell>
                        ${item.price.amount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {item.reason}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                No buys suggested. Run optimizer first.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};