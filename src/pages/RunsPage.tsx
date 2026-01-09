import React, { useState, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, History, ExternalLink, BarChart3 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Run } from '@shared/types';
import { RunLogViewer } from '@/components/RunLogViewer';
import { useVirtualizer } from '@tanstack/react-virtual';
export function RunsPage() {
  const [selectedRun, setSelectedRun] = useState<Run | null>(null);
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
  const rowVirtualizer = useVirtualizer({
    count: runs?.length ?? 0,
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
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Run History</h1>
          <p className="text-muted-foreground">Audit logs and performance timelines for all materializations.</p>
        </div>
        <div className="flex gap-2">
           <Badge variant="outline" className="h-9 gap-2 px-3"><BarChart3 className="size-3.5" /> Timeline View</Badge>
        </div>
      </div>
      <Card>
        <CardHeader className="pb-3 border-b bg-muted/10">
          <CardTitle className="text-sm font-medium flex items-center gap-2"><History className="size-4" /> Materialization History</CardTitle>
        </CardHeader>
        <div ref={parentRef} className="h-[600px] overflow-auto relative">
          <div className="sticky top-0 bg-card z-10 border-b">
            <div className="flex w-full">
              <div className="w-24 px-4 py-3.5 text-sm font-medium text-muted-foreground">Status</div>
              <div className="flex-[2] px-4 py-3.5 text-sm font-medium text-muted-foreground">Asset Key</div>
              <div className="flex-1 px-4 py-3.5 text-sm font-medium text-muted-foreground">Started</div>
              <div className="flex-1 px-4 py-3.5 text-sm font-medium text-muted-foreground">Duration</div>
              <div className="flex-1 px-4 py-3.5 text-sm font-medium text-right pr-6 text-muted-foreground">Logs</div>
            </div>
          </div>
          <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: 'relative' }}>
            {isLoading ? (
              <div className="p-10 text-center"><Loader2 className="animate-spin mx-auto" /></div>
            ) : (
              rowVirtualizer.getVirtualItems().map((vRow) => {
                const run = runs![vRow.index];
                return (
                  <div
                    key={run.id}
                    className="absolute w-full flex items-center border-b border-border/50 hover:bg-muted/50 transition-colors"
                    style={{ height: '52px', transform: `translateY(${vRow.start}px)` }}
                  >
                    <div className="flex-1 px-4 py-3.5 text-sm font-medium">{getStatusBadge(run.status)}</div>
                    <div className="flex-[2] px-4 py-3.5 text-sm font-mono text-xs">{run.assetKey}</div>
                    <div className="flex-1 px-4 py-3.5 text-sm text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(run.startedAt), { addSuffix: true })}</div>
                    <div className="flex-1 px-4 py-3.5 text-sm text-[10px] text-muted-foreground">{run.durationMs ? `${(run.durationMs / 1000).toFixed(1)}s` : '--'}</div>
                    <div className="flex-1 px-4 py-3.5 text-sm text-right pr-6"><button onClick={() => setSelectedRun(run)} className="p-1.5 hover:bg-accent rounded-md"><ExternalLink className="size-3.5" /></button></div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Card>
      <Dialog open={!!selectedRun} onOpenChange={(open) => !open && setSelectedRun(null)}>
        <DialogContent className="max-w-4xl h-[80vh] flex flex-col p-0">
          <DialogHeader className="p-6 border-b"><DialogTitle className="font-mono">{selectedRun?.assetKey}</DialogTitle></DialogHeader>
          <div className="flex-1 p-6 overflow-hidden"><RunLogViewer logs={selectedRun?.logs || []} /></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}