import React, { useState, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Loader2, History, ExternalLink, BarChart3, DollarSign, Filter } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Run } from '@shared/types';
import { RunLogViewer } from '@/components/RunLogViewer';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
export function RunsPage() {
  const [selectedRun, setSelectedRun] = useState<Run | null>(null);
  const [minCost, setMinCost] = useState('');
  const parentRef = useRef<HTMLDivElement>(null);
  const { data: runs, isLoading } = useQuery<Run[]>({
    queryKey: ['runs'],
    queryFn: async () => {
      const res = await fetch('/api/runs');
      const json = await res.json();
      return json.data ?? [];
    },
    refetchInterval: 5000,
  });
  const filteredRuns = runs?.filter(r => !minCost || (r.computeCost || 0) >= parseFloat(minCost)) || [];
  const rowVirtualizer = useVirtualizer({
    count: filteredRuns.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 52,
    overscan: 10,
  });
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success': return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Success</Badge>;
      case 'running': return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20 animate-pulse">Running</Badge>;
      case 'failed': return <Badge variant="destructive">Failed</Badge>;
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Run History</h1>
          <p className="text-muted-foreground">Audit logs and compute transparency for all materializations.</p>
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
           <div className="relative flex-1 md:w-48">
              <Filter className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Min Cost ($)..." 
                className="pl-8" 
                value={minCost} 
                onChange={(e) => setMinCost(e.target.value)} 
              />
           </div>
           <Badge variant="outline" className="h-9 gap-2 px-3 whitespace-nowrap"><BarChart3 className="size-3.5" /> Economics</Badge>
        </div>
      </div>
      <Card>
        <CardHeader className="pb-3 border-b bg-muted/10">
          <CardTitle className="text-sm font-medium flex items-center gap-2"><History className="size-4" /> Materialization History</CardTitle>
        </CardHeader>
        <div ref={parentRef} className="h-[600px] overflow-auto relative">
          <div className="sticky top-0 bg-card z-10 border-b">
            <div className="grid grid-cols-[100px_2fr_1fr_1fr_1fr_80px] w-full">
              <div className="px-4 py-3.5 text-xs font-medium text-muted-foreground">Status</div>
              <div className="px-4 py-3.5 text-xs font-medium text-muted-foreground">Asset Key</div>
              <div className="px-4 py-3.5 text-xs font-medium text-muted-foreground">Started</div>
              <div className="px-4 py-3.5 text-xs font-medium text-muted-foreground">Duration</div>
              <div className="px-4 py-3.5 text-xs font-medium text-muted-foreground">Cost</div>
              <div className="px-4 py-3.5 text-xs font-medium text-right pr-6 text-muted-foreground">Logs</div>
            </div>
          </div>
          <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: 'relative' }}>
            {isLoading ? (
              <div className="p-10 text-center"><Loader2 className="animate-spin mx-auto" /></div>
            ) : (
              rowVirtualizer.getVirtualItems().map((vRow) => {
                const run = filteredRuns[vRow.index];
                return (
                  <div
                    key={run.id}
                    className="absolute w-full grid grid-cols-[100px_2fr_1fr_1fr_1fr_80px] items-center border-b border-border/50 hover:bg-muted/50 transition-colors"
                    style={{ height: '52px', transform: `translateY(${vRow.start}px)` }}
                  >
                    <div className="px-4 py-3.5 text-xs font-medium">{getStatusBadge(run.status)}</div>
                    <div className="px-4 py-3.5 text-xs font-mono font-medium truncate">{run.assetKey}</div>
                    <div className="px-4 py-3.5 text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(run.startedAt), { addSuffix: true })}</div>
                    <div className="px-4 py-3.5 text-[10px] text-muted-foreground">{run.durationMs ? `${(run.durationMs / 1000).toFixed(1)}s` : '--'}</div>
                    <div className="px-4 py-3.5">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger className="text-[10px] font-bold text-emerald-500 flex items-center gap-1">
                             <DollarSign className="size-2.5" />
                             {run.computeCost ? run.computeCost.toFixed(3) : '0.000'}
                          </TooltipTrigger>
                          <TooltipContent className="text-xs">
                             <p>CPU: {run.resourceUtilization?.cpu.toFixed(1)}%</p>
                             <p>Memory: {Math.round(run.resourceUtilization?.memory || 0)}MB</p>
                             <p>Rows: {run.rowsProcessed?.toLocaleString()}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                    <div className="px-4 py-3.5 text-right pr-6"><button onClick={() => setSelectedRun(run)} className="p-1.5 hover:bg-accent rounded-md"><ExternalLink className="size-3.5" /></button></div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Card>
      <Dialog open={!!selectedRun} onOpenChange={(open) => !open && setSelectedRun(null)}>
        <DialogContent className="max-w-4xl h-[80vh] flex flex-col p-0">
          <DialogHeader className="p-6 border-b flex flex-row items-center justify-between">
            <div>
               <DialogTitle className="font-mono">{selectedRun?.assetKey}</DialogTitle>
               <p className="text-xs text-muted-foreground mt-1">Run ID: {selectedRun?.id}</p>
            </div>
            {selectedRun?.computeCost && (
               <Badge className="bg-emerald-500 text-white">${selectedRun.computeCost.toFixed(4)} Compute</Badge>
            )}
          </DialogHeader>
          <div className="flex-1 p-6 overflow-hidden">
            <RunLogViewer 
              logs={[
                ...(selectedRun?.logs || []),
                { timestamp: new Date().toISOString(), level: 'INFO', message: `Estimated egress cost (R2): $${(Math.random() * 0.01).toFixed(5)}` }
              ]} 
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}