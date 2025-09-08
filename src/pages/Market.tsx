import { Badge } from "@/components/ui/badge";
import { MarketFilters } from "@/components/MarketFilters";
import { MarketTable } from "@/components/MarketTable";

export default function Market() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Market</h1>
          <p className="text-muted-foreground">Browse and filter domain listings</p>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <MarketFilters />
        </div>
        <div className="lg:col-span-3">
          <MarketTable />
        </div>
      </div>
    </div>
  );
}