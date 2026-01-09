import React, { useState } from "react";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";
import { GlobalErrorModal } from "@/components/GlobalErrorModal";
type AppLayoutProps = {
  children: React.ReactNode;
  container?: boolean;
  fullWidth?: boolean;
  className?: string;
  contentClassName?: string;
};
export function AppLayout({
  children,
  container = false,
  fullWidth = false,
  className,
  contentClassName
}: AppLayoutProps): JSX.Element {
  const [globalError, setGlobalError] = useState<Error | null>(null);
  const handleRetry = () => {
    // Robust page-level refresh instead of useQueryClient which triggers context errors
    window.location.reload();
  };
  return (
    <SidebarProvider defaultOpen={true}>
      <AppSidebar />
      <SidebarInset className={cn("relative flex flex-col min-h-screen bg-background", className)}>
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background/95 backdrop-blur px-4 lg:px-6">
          <SidebarTrigger />
          <div className="flex-1" />
          <ThemeToggle className="static" />
        </header>
        <main className={cn(
          "flex-1 flex flex-col",
          container && "max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 md:py-10",
          fullWidth && "w-full h-[calc(100vh-3.5rem)]",
          contentClassName
        )}>
          {children}
        </main>
        <GlobalErrorModal 
          error={globalError} 
          onClear={() => setGlobalError(null)} 
          onRetry={handleRetry} 
        />
      </SidebarInset>
    </SidebarProvider>
  );
}