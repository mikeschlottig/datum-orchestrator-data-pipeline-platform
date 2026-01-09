import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Asset, Run, PartitionMetadata, Integration } from '@shared/types';
import { Database, Play, Clock, Calendar, Layers, Activity, DollarSign, Cpu, Settings, Terminal } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  const { data: integrations } = useQuery<Integration[]>({
    queryKey: ['integrations'],
    queryFn: async () => {
      const res = await fetch('/api/integrations');
      const json = await res.json();
      return json.data || [];
    },
    enabled: open,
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
              <Badge variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-500 ml-auto">
                <DollarSign className="size-2.5 mr-0.5" />
                {(asset.estimatedCostPerRun || 0.12).toFixed(3)} / run
              </Badge>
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
            <TabsTrigger value="compute" className="text-xs px-3">Compute</TabsTrigger>
            <TabsTrigger value="settings" className="text-xs px-3">Config</TabsTrigger>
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
                <section className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg border bg-muted/30">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold mb-1">Total Spent</div>
                    <div className="text-lg font-bold font-mono">$1.42</div>
                  </div>
                  <div className="p-3 rounded-lg border bg-muted/30">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold mb-1">Freshness</div>
                    <div className="text-lg font-bold text-emerald-500">GOOD</div>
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
                    <div className="text-right">
                       <Badge variant={run.status === 'success' ? 'outline' : 'destructive'} className="text-[10px]">{run.status}</Badge>
                       <div className="text-[10px] text-emerald-500 font-bold mt-1">${run.computeCost?.toFixed(3)}</div>
                    </div>
                  </div>
                ))}
              </TabsContent>
              <TabsContent value="compute" className="mt-0 space-y-6">
                 <div className="space-y-4">
                    <div className="flex items-center gap-2 text-sm font-medium"><Cpu className="size-4" /> Resource Bindings</div>
                    <div className="space-y-2">
                       <label className="text-xs text-muted-foreground">Preferred Integration</label>
                       <Select defaultValue={asset.preferredIntegrationId}>
                          <SelectTrigger>
                             <SelectValue placeholder="Automatic Selection" />
                          </SelectTrigger>
                          <SelectContent>
                             {integrations?.map(i => (
                                <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>
                             ))}
                          </SelectContent>
                       </Select>
                    </div>
                 </div>
                 <div className="p-4 rounded-lg border bg-[#0d1117] space-y-3">
                    <div className="flex items-center justify-between">
                       <div className="text-xs font-bold text-slate-400 flex items-center gap-2"><Terminal className="size-3" /> PLUGIN_HOOK.YAML</div>
                       <Button variant="ghost" size="icon" className="h-5 w-5 text-slate-500"><Settings className="size-3" /></Button>
                    </div>
                    <pre className="text-[10px] font-mono text-emerald-400">
{`# Materialization Strategy
compute:
  executor: spark-3.4
  memory: 4Gi
  cores: 2
hooks:
  pre_materialize: notify_slack
  post_materialize: data_freshness_check`}
                    </pre>
                 </div>
              </TabsContent>
              <TabsContent value="settings" className="mt-0 space-y-4">
                <div className="p-4 rounded-lg border bg-muted/30 text-center py-10">
                  <Calendar className="size-8 mx-auto mb-3 text-muted-foreground/50" />
                  <div className="text-sm font-medium mb-1">No Schedule Configured</div>
                  <p className="text-xs text-muted-foreground mb-4">Set a cron expression to automate this asset.</p>
                  <Button variant="outline" size="sm">Create Schedule</Button>
                </div>
              </TabsContent>
            </div>
          </ScrollArea>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}