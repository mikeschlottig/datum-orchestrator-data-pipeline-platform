import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Asset, Run } from '@shared/types';
import { Database, Play, Clock, ArrowRight, GitBranch } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
interface AssetDetailSheetProps {
  asset: Asset | null;
  history: Run[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
export function AssetDetailSheet({ asset, history, open, onOpenChange }: AssetDetailSheetProps) {
  const queryClient = useQueryClient();
  const materializeMutation = useMutation({
    mutationFn: async (assetId: string) => {
      const res = await fetch('/api/materialize', {
        method: 'POST',
        body: JSON.stringify({ assetId }),
        headers: { 'Content-Type': 'application/json' }
      });
      return res.json();
    },
    onSuccess: () => {
      toast.success('Materialization triggered');
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['runs'] });
    }
  });
  if (!asset) return null;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md md:max-w-lg flex flex-col h-full p-0">
        <div className="p-6 border-b space-y-4">
          <SheetHeader>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider">{asset.group}</Badge>
              {asset.lastStatus && (
                <Badge className={asset.lastStatus === 'success' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}>
                  {asset.lastStatus}
                </Badge>
              )}
            </div>
            <SheetTitle className="text-2xl font-mono flex items-center gap-2">
              <Database className="size-5 text-muted-foreground" />
              {asset.key}
            </SheetTitle>
            <SheetDescription className="text-sm">
              {asset.description}
            </SheetDescription>
          </SheetHeader>
          <div className="flex gap-2">
            <Button 
              className="flex-1" 
              onClick={() => materializeMutation.mutate(asset.id)}
              disabled={asset.lastStatus === 'running'}
            >
              <Play className="mr-2 h-4 w-4 fill-current" />
              Materialize Now
            </Button>
            <Button variant="outline" size="icon">
              <GitBranch className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <ScrollArea className="flex-1 p-6">
          <div className="space-y-8">
            <section className="space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Clock className="size-4" />
                Lineage
              </h3>
              <div className="grid gap-2">
                <div className="text-xs text-muted-foreground uppercase tracking-wider font-bold">Upstreams</div>
                <div className="flex flex-wrap gap-2">
                  {asset.upstreams.length > 0 ? asset.upstreams.map(u => (
                    <Badge key={u} variant="secondary" className="font-mono">{u}</Badge>
                  )) : <span className="text-sm text-muted-foreground">No upstreams (Source Asset)</span>}
                </div>
              </div>
            </section>
            <Separator />
            <section className="space-y-3">
              <h3 className="text-sm font-semibold">Recent Run History</h3>
              <div className="space-y-3">
                {history.map((run) => (
                  <div key={run.id} className="flex items-center justify-between p-3 rounded-lg border bg-muted/30 group">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                         <div className={`size-2 rounded-full ${run.status === 'success' ? 'bg-emerald-500' : 'bg-destructive'}`} />
                         <span className="text-sm font-medium uppercase text-[10px]">{run.status}</span>
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">{run.id.split('-')[0]}</div>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="text-xs font-medium">
                        {run.durationMs ? `${(run.durationMs / 1000).toFixed(1)}s` : '--'}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        {formatDistanceToNow(new Date(run.startedAt), { addSuffix: true })}
                      </div>
                    </div>
                  </div>
                ))}
                {history.length === 0 && <div className="text-center py-4 text-sm text-muted-foreground italic">No history recorded.</div>}
              </div>
            </section>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}