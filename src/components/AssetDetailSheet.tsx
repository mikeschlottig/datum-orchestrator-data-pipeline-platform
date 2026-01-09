import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Asset, Run, PartitionMetadata, Integration } from '@shared/types';
import { Database, Play, Clock, Calendar, Layers, Activity, DollarSign, Cpu, Settings, Terminal, Loader2, CheckCircle2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
interface AssetDetailSheetProps {
  asset: Asset | null;
  history: Run[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
export function AssetDetailSheet({ asset, open, onOpenChange }: AssetDetailSheetProps) {
  const queryClient = useQueryClient();
  const { data: details, isLoading: detailsLoading } = useQuery<{asset: Asset, history: Run[]}>({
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
  const { data: partitions, isLoading: partitionsLoading } = useQuery<PartitionMetadata[]>({
    queryKey: ['asset-partitions', asset?.id],
    queryFn: async () => {
      const res = await fetch(`/api/assets/${asset?.id}/partitions`);
      return (await res.json()).data;
    },
    enabled: !!asset?.id && open,
  });
  const updateIntegrationMutation = useMutation({
    mutationFn: async (integrationId: string) => {
      const res = await fetch(`/api/assets/${asset?.id}/integration`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ integrationId })
      });
      return res.json();
    },
    onSuccess: () => {
      toast.success('Preferred integration updated');
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['asset-details', asset?.id] });
    }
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
      queryClient.invalidateQueries({ queryKey: ['asset-details', asset?.id] });
    }
  });
  if (!asset) return null;
  const freshness = partitions?.filter(p => p.status === 'fresh').length || 0;
  const totalPartitions = partitions?.length || 0;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md md:max-w-lg flex flex-col h-full p-0">
        <div className="p-6 border-b space-y-4">
          <SheetHeader>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className="font-mono text-[10px]">{asset.group}</Badge>
              {asset.lastStatus && (
                <Badge className={asset.lastStatus === 'success' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-destructive/10 text-destructive'}>
                  {asset.lastStatus}
                </Badge>
              )}
              <Badge variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-500 ml-auto">
                <DollarSign className="size-2.5 mr-0.5" />
                {(asset.estimatedCostPerRun || 0).toFixed(3)} / run
              </Badge>
            </div>
            <SheetTitle className="text-xl font-mono flex items-center gap-2"><Database className="size-5" /> {asset.key}</SheetTitle>
            <SheetDescription className="text-sm line-clamp-2">{asset.description}</SheetDescription>
          </SheetHeader>
          <Button className="w-full" onClick={() => materializeMutation.mutate(asset.id)} disabled={asset.lastStatus === 'running' || materializeMutation.isPending}>
            {materializeMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4 fill-current" />}
            {asset.lastStatus === 'running' ? 'Running...' : 'Materialize Asset'}
          </Button>
        </div>
        <Tabs defaultValue="overview" className="flex-1 flex flex-col overflow-hidden">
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
                    <div className="text-[10px] text-muted-foreground uppercase">UPSTREAMS</div>
                    <div className="flex flex-wrap gap-2">
                      {asset.upstreams.map(u => <Badge key={u} variant="secondary" className="font-mono text-[10px]">{u}</Badge>)}
                      {asset.upstreams.length === 0 && <span className="text-xs italic text-muted-foreground">Source Asset</span>}
                    </div>
                  </div>
                </section>
                <section className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg border bg-muted/30">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold mb-1">Status Health</div>
                    <div className="text-lg font-bold text-emerald-500 flex items-center gap-2">
                      {totalPartitions > 0 ? `${freshness}/${totalPartitions}` : '--'}
                      {freshness === totalPartitions && totalPartitions > 0 && <CheckCircle2 className="size-4" />}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border bg-muted/30">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold mb-1">Avg Cost</div>
                    <div className="text-lg font-bold font-mono">${(asset.estimatedCostPerRun || 0).toFixed(3)}</div>
                  </div>
                </section>
                <section className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Recent Partitions</h4>
                  <div className="space-y-1.5">
                    {partitionsLoading ? (
                      Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
                    ) : (
                      partitions?.slice(0, 5).map((p) => (
                        <div key={p.key} className="flex items-center justify-between text-xs p-2 rounded border bg-card">
                          <span className="font-mono">{p.key}</span>
                          <Badge variant={p.status === 'fresh' ? 'outline' : 'destructive'} className="text-[9px] px-1 h-4">
                            {p.status}
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </TabsContent>
              <TabsContent value="history" className="mt-0 space-y-3">
                {detailsLoading ? (
                   Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)
                ) : (
                  details?.history.map((run) => (
                    <div key={run.id} className="p-3 border rounded-lg bg-muted/30 flex justify-between items-center group hover:border-primary/30 transition-colors">
                      <div>
                        <div className="text-xs font-mono font-bold mb-1">{run.id.split('-')[0]}</div>
                        <div className="text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(run.startedAt), { addSuffix: true })}</div>
                      </div>
                      <div className="text-right">
                         <Badge variant={run.status === 'success' ? 'outline' : run.status === 'running' ? 'secondary' : 'destructive'} className="text-[10px]">
                            {run.status}
                         </Badge>
                         <div className="text-[10px] text-emerald-500 font-bold mt-1">${(run.computeCost || 0).toFixed(3)}</div>
                      </div>
                    </div>
                  ))
                )}
                {!detailsLoading && details?.history.length === 0 && (
                   <div className="text-center py-10 text-muted-foreground text-xs italic">No execution history found.</div>
                )}
              </TabsContent>
              <TabsContent value="compute" className="mt-0 space-y-6">
                 <div className="space-y-4">
                    <div className="flex items-center gap-2 text-sm font-medium"><Cpu className="size-4" /> Resource Bindings</div>
                    <div className="space-y-2">
                       <label className="text-xs text-muted-foreground font-medium uppercase tracking-tight">Preferred Integration</label>
                       <Select 
                        value={details?.asset.preferredIntegrationId || ""} 
                        onValueChange={(val) => updateIntegrationMutation.mutate(val)}
                      >
                          <SelectTrigger className="h-10">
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
                 <div className="p-4 rounded-lg border bg-[#0d1117] space-y-3 shadow-inner">
                    <div className="flex items-center justify-between">
                       <div className="text-xs font-bold text-slate-400 flex items-center gap-2"><Terminal className="size-3" /> PLUGIN_HOOK.YAML</div>
                       <Button variant="ghost" size="icon" className="h-5 w-5 text-slate-500 hover:text-white"><Settings className="size-3" /></Button>
                    </div>
                    <pre className="text-[10px] font-mono text-emerald-400 leading-relaxed">
{`# Materialization Strategy
compute:
  executor: spark-3.4
  memory: 4Gi
  cores: 2
  timeout: 3600
hooks:
  pre: notify_slack_start
  post: 
    - freshness_check
    - data_diff_audit`}
                    </pre>
                 </div>
              </TabsContent>
              <TabsContent value="settings" className="mt-0 space-y-4">
                <div className="p-4 rounded-lg border bg-muted/30 text-center py-10 border-dashed">
                  <Calendar className="size-8 mx-auto mb-3 text-muted-foreground/50" />
                  <div className="text-sm font-medium mb-1">No Schedule Configured</div>
                  <p className="text-xs text-muted-foreground mb-4">Set a cron expression to automate this asset's materialization.</p>
                  <Button variant="outline" size="sm">Configure Automation</Button>
                </div>
              </TabsContent>
            </div>
          </ScrollArea>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}