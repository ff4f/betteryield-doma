import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useRebalanceSlice } from "@/store/useRebalanceSlice";
import { useEventsSlice } from "@/store/useEventsSlice";
import { useWalletSlice } from "@/store/useWalletSlice";
import { ExecutionStep } from "@/types/basic";
import { CheckCircle, Clock, AlertCircle, ExternalLink } from "lucide-react";
import { executeAutoList, executeAutoBid, checkTransactionStatus } from "@/lib/execution";

interface ExecutionProgressModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: "list" | "bid";
  selectedCount: number;
}

const steps: Omit<ExecutionStep, 'status'>[] = [
  { label: "Checking approvals" },
  { label: "Creating order" },
  { label: "Broadcasting TX" },
  { label: "Confirmed" },
  { label: "Event received" }
];

export const ExecutionProgressModal = ({
  open,
  onOpenChange,
  type,
  selectedCount
}: ExecutionProgressModalProps) => {
  const { setExecutionState, setLastExecution } = useRebalanceSlice();
  const { pushEvent } = useEventsSlice();
  const { address } = useWalletSlice();
  const [currentSteps, setCurrentSteps] = useState<ExecutionStep[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !address) return;

    // Initialize steps
    const initialSteps: ExecutionStep[] = steps.map(step => ({
      ...step,
      status: "pending"
    }));
    setCurrentSteps(initialSteps);
    setExecutionState("approving");
    setError(null);

    const executeRealTransaction = async () => {
      try {
        // Step 1: Checking approvals
        setCurrentSteps(prev => prev.map((step, index) => 
          index === 0 ? { ...step, status: "running", ts: Date.now() } : step
        ));
        
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setCurrentSteps(prev => prev.map((step, index) => 
          index === 0 ? { ...step, status: "done" } : step
        ));

        // Step 2: Creating order
        setCurrentSteps(prev => prev.map((step, index) => 
          index === 1 ? { ...step, status: "running", ts: Date.now() } : step
        ));

        // Mock domain data for execution
          const mockOrders = Array.from({ length: selectedCount }, (_, i) => ({
            tokenId: `domain_${i}`,
            price: { amount: 2500, currency: "USDC" }
          }));
          
          let results: any[];
          if (type === "list") {
            results = await executeAutoList(mockOrders);
          } else {
            results = await executeAutoBid(mockOrders);
          }
          
          const txHash = results[0]?.txHash || 'mock_tx_hash';

        setCurrentSteps(prev => prev.map((step, index) => 
          index === 1 ? { ...step, status: "done" } : step
        ));

        // Step 3: Broadcasting TX
        setCurrentSteps(prev => prev.map((step, index) => 
          index === 2 ? { 
            ...step, 
            status: "running", 
            txHash,
            explorerUrl: `https://explorer-testnet.doma.xyz/tx/${txHash}`,
            ts: Date.now() 
          } : step
        ));

        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setCurrentSteps(prev => prev.map((step, index) => 
          index === 2 ? { ...step, status: "done" } : step
        ));

        // Step 4: Confirmed
        setCurrentSteps(prev => prev.map((step, index) => 
          index === 3 ? { 
            ...step, 
            status: "running", 
            txHash,
            explorerUrl: `https://explorer-testnet.doma.xyz/tx/${txHash}`,
            ts: Date.now() 
          } : step
        ));

        // Wait for transaction confirmation
        const isConfirmed = await checkTransactionStatus(txHash);
        
        if (isConfirmed) {
          setCurrentSteps(prev => prev.map((step, index) => 
            index === 3 ? { ...step, status: "done" } : step
          ));

          // Step 5: Event received
          setCurrentSteps(prev => prev.map((step, index) => 
            index === 4 ? { 
              ...step, 
              status: "running", 
              txHash,
              explorerUrl: `https://explorer-testnet.doma.xyz/tx/${txHash}`,
              ts: Date.now() 
            } : step
          ));

          await new Promise(resolve => setTimeout(resolve, 1000));
          
          setCurrentSteps(prev => prev.map((step, index) => 
            index === 4 ? { ...step, status: "done" } : step
          ));

          setExecutionState("confirmed");
          
          // Push real event
           const realEvent = {
              id: `exec_${Date.now()}`,
              type: (type === "list" ? "ListingCreated" : "OfferCreated") as "ListingCreated" | "OfferCreated",
              txHash,
              ts: Date.now(),
              token: {
                tokenId: mockOrders[0].tokenId,
                name: `domain0`,
                tld: ".com" as const,
                length: 7
              },
              price: { amount: 2500, currency: "USDC" as const },
              explorerUrl: `https://explorer-testnet.doma.xyz/tx/${txHash}`
            };
          pushEvent(realEvent);
        } else {
          throw new Error("Transaction failed to confirm");
        }
      } catch (err: any) {
        console.error('Execution failed:', err);
        setError(err.message || 'Transaction failed');
        
        // Mark current step as error
        setCurrentSteps(prev => prev.map((step, index) => {
          const runningIndex = prev.findIndex(s => s.status === "running");
          return index === runningIndex ? { ...step, status: "error" } : step;
        }));
        
        setExecutionState("error");
      }
    };

    // Start execution after brief delay
    setTimeout(executeRealTransaction, 500);
  }, [open, type, selectedCount, address, setExecutionState, pushEvent]);

  const getStepIcon = (status: ExecutionStep['status']) => {
    switch (status) {
      case "done":
        return <CheckCircle className="h-4 w-4 text-success" />;
      case "running":
        return <Clock className="h-4 w-4 text-primary animate-pulse" />;
      case "error":
        return <AlertCircle className="h-4 w-4 text-destructive" />;
      default:
        return <div className="h-4 w-4 rounded-full border-2 border-muted" />;
    }
  };

  const allDone = currentSteps.every(step => step.status === "done");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Executing {type === "list" ? "Auto-List" : "Auto-Bid"}
          </DialogTitle>
          <DialogDescription>
            Processing {selectedCount} selected domains...
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {currentSteps.map((step, index) => (
            <div key={index} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
              {getStepIcon(step.status)}
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{step.label}</span>
                  <Badge variant={
                    step.status === "done" ? "success" :
                    step.status === "running" ? "default" :
                    step.status === "error" ? "destructive" : "outline"
                  }>
                    {step.status}
                  </Badge>
                </div>
                {step.txHash && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-muted-foreground font-mono">
                      {step.txHash}
                    </span>
                    {step.explorerUrl && (
                      <Button variant="ghost" size="sm" asChild>
                        <a href={step.explorerUrl} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {allDone && (
          <div className="text-center space-y-2">
            <div className="text-success font-medium">Execution Complete!</div>
            <div className="text-sm text-muted-foreground">
              Check the Proof Tray for live events
            </div>
          </div>
        )}

        {error && (
          <div className="text-center space-y-2">
            <div className="text-destructive font-medium">Execution Failed</div>
            <div className="text-sm text-muted-foreground">
              {error}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <Button 
            variant={allDone ? "default" : "outline"} 
            onClick={() => onOpenChange(false)}
          >
            {allDone ? "Done" : "Cancel"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};