import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RebalancePanel } from "@/components/RebalancePanel";
import { ExecutionProgressModal } from "@/components/ExecutionProgressModal";
import { RiskWarning } from "@/components/RiskWarning";
import { RebalanceSkeleton, ErrorState } from "@/components/LoadingStates";
import { useRebalanceSlice } from "@/store/useRebalanceSlice";

export default function Rebalance() {
  const [executionModal, setExecutionModal] = useState<{open: boolean, type: "list" | "bid"}>({
    open: false,
    type: "list"
  });
  
  const { selection } = useRebalanceSlice();
  const selectedSells = selection?.sells?.size || 0;
  const selectedBuys = selection?.buys?.size || 0;

  const handleAutoList = () => {
    setExecutionModal({ open: true, type: "list" });
  };

  const handleAutoBid = () => {
    setExecutionModal({ open: true, type: "bid" });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Rebalance</h1>
        <p className="text-muted-foreground">Optimize your portfolio allocation</p>
      </div>

      <RebalancePanel />

      {/* Risk Assessment */}
      <RiskWarning 
        assessment={{
          passed: true,
          violations: [],
          warnings: [],
          riskScore: 20
        }}
        onAccept={() => console.log('Risk assessment accepted')}
        onCancel={() => console.log('Risk assessment cancelled')}
        showActions={selectedSells > 0 || selectedBuys > 0}
      />

      <div className="flex gap-4 justify-end">
        <Button 
          onClick={handleAutoList}
          disabled={selectedSells === 0}
        >
          Auto-List Selected ({selectedSells})
        </Button>
        <Button 
          onClick={handleAutoBid}
          disabled={selectedBuys === 0}
        >
          Auto-Bid Selected ({selectedBuys})
        </Button>
      </div>

      <ExecutionProgressModal
        open={executionModal.open}
        onOpenChange={(open) => setExecutionModal({...executionModal, open})}
        type={executionModal.type}
        selectedCount={executionModal.type === "list" ? selectedSells : selectedBuys}
      />
    </div>
  );
}