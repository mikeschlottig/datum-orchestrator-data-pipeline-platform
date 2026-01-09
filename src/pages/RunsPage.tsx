import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, History, ExternalLink } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Run } from '@shared/types';
import { RunLogViewer } from '@/components/RunLogViewer';
export function RunsPage() {
  const [selectedRun, setSelectedRun] = useState<Run | null>(null);
  const { data: runs, isLoading } = useQuery<Run[]>({
    queryKey: ['runs'],
    queryFn: async () => {
      const res = await fetch('/api/runs');
      const json = await res.json();
      return json.data ?? [];
    },
    refetchInterval: 5000,
  });
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/10">Success</Badge>;
      case 'running':
        return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20 animate-pulse hover:bg-blue-500/10">Running</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };
  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Run History</h1>
        <p className="text-muted-foreground">Monitor execution timeline and diagnostic logs for all assets.</p>
      </div>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-medium flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            Execution Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Asset Key</TableHead>
                <TableHead>Started</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(!runs || runs.length === 0) ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground italic">
                    No execution history found.
                  </TableCell>
                </TableRow>
              ) : (
                runs.map((run) => (
                  <TableRow key={run.id} className="group hover:bg-muted/50 transition-colors">
                    <TableCell>{getStatusBadge(run.status)}</TableCell>
                    <TableCell className="font-mono font-medium">{run.assetKey}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatDistanceToNow(new Date(run.startedAt), { addSuffix: true })}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {run.durationMs ? `${(run.durationMs / 1000).toFixed(1)}s` : '--'}
                    </TableCell>
                    <TableCell className="text-right">
                      <button 
                        onClick={() => setSelectedRun(run)}
                        className="p-2 hover:bg-accent rounded-md transition-colors text-muted-foreground hover:text-foreground"
                      >
                        <ExternalLink className="size-4" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Dialog open={!!selectedRun} onOpenChange={(open) => !open && setSelectedRun(null)}>
        <DialogContent className="max-w-4xl h-[80vh] flex flex-col p-0">
          <DialogHeader className="p-6 border-b">
            <div className="flex items-center gap-4">
               <DialogTitle className="font-mono text-lg">{selectedRun?.assetKey}</DialogTitle>
               {selectedRun && getStatusBadge(selectedRun.status)}
            </div>
            <p className="text-xs text-muted-foreground font-mono mt-1">Run ID: {selectedRun?.id}</p>
          </DialogHeader>
          <div className="flex-1 p-6 overflow-hidden">
            <RunLogViewer logs={selectedRun?.logs || []} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}