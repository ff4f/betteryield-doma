import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { WalletButton } from "@/components/WalletButton";
import { ChainBadge } from "@/components/ChainBadge";
import { ProofTray } from "@/components/ProofTray";
import { Button } from "@/components/ui/button";
import { Search, Bell } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState } from "react";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [showProofTray, setShowProofTray] = useState(false);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          {/* Topbar */}
          <header className="h-16 border-b border-border bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/20">
            <div className="h-full px-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <SidebarTrigger />
                
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search domains..."
                    className="pl-9 w-64 bg-muted/50"
                    disabled
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <ChainBadge />
                
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowProofTray(true)}
                  className="relative"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute -top-1 -right-1 h-3 w-3 bg-primary rounded-full text-[10px] flex items-center justify-center text-white">
                    3
                  </span>
                </Button>
                
                <WalletButton />
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-6">
            {children}
          </main>
        </div>

        {/* Proof Tray */}
        <ProofTray 
          open={showProofTray} 
          onOpenChange={setShowProofTray}
        />
      </div>
    </SidebarProvider>
  );
}