import { Badge } from "@/components/ui/badge";
import { useWalletSlice } from "@/store/useWalletSlice";
import { Network } from "lucide-react";

export const ChainBadge = () => {
  const { chainLabel } = useWalletSlice();

  return (
    <Badge variant="chain" className="gap-1">
      <Network className="h-3 w-3" />
      {chainLabel}
    </Badge>
  );
};