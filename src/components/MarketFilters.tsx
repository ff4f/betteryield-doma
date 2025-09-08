import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useMarketSlice } from "@/store/useMarketSlice";
import { X, RotateCcw } from "lucide-react";

const AVAILABLE_TLDS = [".com", ".ai", ".xyz", ".io", ".org"];

export const MarketFilters = () => {
  const { filters, setFilters, resetFilters } = useMarketSlice();

  const toggleTld = (tld: string) => {
    const newTlds = filters.tlds.includes(tld)
      ? filters.tlds.filter(t => t !== tld)
      : [...filters.tlds, tld];
    setFilters({ tlds: newTlds });
  };

  return (
    <div className="space-y-6 p-6 bg-card rounded-lg border">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Filters</h3>
        <Button variant="outline" size="sm" onClick={resetFilters}>
          <RotateCcw className="h-4 w-4 mr-2" />
          Reset
        </Button>
      </div>

      {/* TLD Chips */}
      <div className="space-y-2">
        <Label>Top Level Domains</Label>
        <div className="flex flex-wrap gap-2">
          {AVAILABLE_TLDS.map((tld) => (
            <Badge
              key={tld}
              variant={filters.tlds.includes(tld) ? "default" : "outline"}
              className="cursor-pointer hover:opacity-80"
              onClick={() => toggleTld(tld)}
            >
              {tld}
              {filters.tlds.includes(tld) && (
                <X className="h-3 w-3 ml-1" />
              )}
            </Badge>
          ))}
        </div>
      </div>

      {/* Keyword Search */}
      <div className="space-y-2">
        <Label htmlFor="keyword">Keyword</Label>
        <Input
          id="keyword"
          placeholder="Search domain names..."
          value={filters.keyword}
          onChange={(e) => setFilters({ keyword: e.target.value })}
        />
      </div>

      {/* Length Range */}
      <div className="space-y-2">
        <Label>Length Range: {filters.length[0]} - {filters.length[1]} chars</Label>
        <Slider
          value={filters.length}
          onValueChange={(value) => setFilters({ length: value as [number, number] })}
          min={1}
          max={20}
          step={1}
          className="w-full"
        />
      </div>

      {/* Price Range */}
      <div className="space-y-2">
        <Label>Price Range: ${filters.price[0]} - ${filters.price[1]} USDC</Label>
        <Slider
          value={filters.price}
          onValueChange={(value) => setFilters({ price: value as [number, number] })}
          min={0}
          max={10000}
          step={100}
          className="w-full"
        />
      </div>
    </div>
  );
};