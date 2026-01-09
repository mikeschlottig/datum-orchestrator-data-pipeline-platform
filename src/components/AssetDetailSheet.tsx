import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Asset, Run, PartitionMetadata } from '@shared/types';
import { Database, Play, Clock, Calendar, Layers, Activity } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
interface AssetDetailSheetProps {
  asset: Asset | null;
  history: Run[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
export function AssetDetailSheet({ asset, open, onOpenChange }: AssetDetailSheetProps) {
  const queryClient = useQueryClient();
  const { data: details } = useQuery<{asset: Asset, history: Run[]}>({
    queryKey: ['asset-details', asset?.id],
    queryFn: async () => {
      const res = await fetch(`/api/assets/${asset?.id}`);
      return (await res.json()).data;
    },
    enabled: !!asset?.id && open,
  });
  const { data: partitions } = useQuery<PartitionMetadata[]>({
    queryKey: ['asset-partitions', asset?.id],
    queryFn: async () => {
      const res = await fetch(`/api/assets/${asset?.id}/partitions`);
      return (await res.json()).data;
    },
    enabled: !!asset?.id && open,
  });
  const materializeMutation = useMutation({
    mutationFn: async (assetId: string) => {
      const res = await fetch('/api/materialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assetId })
      });
      return res.json();
    },
    onSuccess: () => {
      toast.success('Materialization triggered');
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    }
  });
  if (!asset) return null;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md md:max-w-lg flex flex-col h-full p-0">
        <div className="p-6 border-b space-y-4">
          <SheetHeader>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className="font-mono text-[10px]">{asset.group}</Badge>
              {asset.lastStatus && <Badge className={asset.lastStatus === 'success' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-destructive/10 text-destructive'}>{asset.lastStatus}</Badge>}
            </div>
            <SheetTitle className="text-xl font-mono flex items-center gap-2"><Database className="size-5" /> {asset.key}</SheetTitle>
            <SheetDescription className="text-sm line-clamp-2">{asset.description}</SheetDescription>
          </SheetHeader>
          <Button className="w-full" onClick={() => materializeMutation.mutate(asset.id)} disabled={asset.lastStatus === 'running'}>
            <Play className="mr-2 h-4 w-4 fill-current" /> Materialize
          </Button>
        </div>
        <Tabs defaultValue="overview" className="flex-1 flex flex-col">
          <TabsList className="mx-6 mt-4 justify-start h-9 bg-muted/50 p-1">
            <TabsTrigger value="overview" className="text-xs px-3">Overview</TabsTrigger>
            <TabsTrigger value="history" className="text-xs px-3">History</TabsTrigger>
            <TabsTrigger value="schedule" className="text-xs px-3">Schedule</TabsTrigger>
            <TabsTrigger value="partitions" className="text-xs px-3">Partitions</TabsTrigger>
          </TabsList>
          <ScrollArea className="flex-1">
            <div className="p-6">
              <TabsContent value="overview" className="mt-0 space-y-6">
                <section className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2"><Layers className="size-3.5" /> Lineage</h4>
                  <div className="grid gap-2">
                    <div className="text-[10px] text-muted-foreground">UPSTREAMS</div>
                    <div className="flex flex-wrap gap-2">
                      {asset.upstreams.map(u => <Badge key={u} variant="secondary" className="font-mono">{u}</Badge>)}
                      {asset.upstreams.length === 0 && <span className="text-xs italic text-muted-foreground">Source Asset</span>}
                    </div>
                  </div>
                </section>
              </TabsContent>
              <TabsContent value="history" className="mt-0 space-y-3">
                {details?.history.map((run) => (
                  <div key={run.id} className="p-3 border rounded-lg bg-muted/30 flex justify-between items-center">
                    <div>
                      <div className="text-xs font-mono font-bold mb-1">{run.id.split('-')[0]}</div>
                      <div className="text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(run.startedAt), { addSuffix: true })}</div>
                    </div>
                    <Badge variant={run.status === 'success' ? 'outline' : 'destructive'} className="text-[10px]">{run.status}</Badge>
                  </div>
                ))}
              </TabsContent>
              <TabsContent value="schedule" className="mt-0 space-y-4">
                <div className="p-4 rounded-lg border bg-muted/30 text-center py-10">
                  <Calendar className="size-8 mx-auto mb-3 text-muted-foreground/50" />
                  <div className="text-sm font-medium mb-1">No Schedule Configured</div>
                  <p className="text-xs text-muted-foreground mb-4">Set a cron expression to automate this asset.</p>
                  <Button variant="outline" size="sm">Create Schedule</Button>
                </div>
              </TabsContent>
              <TabsContent value="partitions" className="mt-0 space-y-3">
                {partitions?.map((p) => (
                  <div key={p.key} className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                    <div className="flex items-center gap-3">
                      <div className={`size-2 rounded-full ${p.status === 'fresh' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                      <div className="text-xs font-mono font-medium">{p.key}</div>
                    </div>
                    <div className="text-[10px] text-muted-foreground">{p.rowCount?.toLocaleString()} rows</div>
                  </div>
                ))}
              </TabsContent>
            </div>
          </ScrollArea>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}