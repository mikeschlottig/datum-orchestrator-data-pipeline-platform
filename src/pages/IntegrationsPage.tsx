import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Plug2, Plus, Snowflake, Database, Cloud, RefreshCw, Trash2, CheckCircle2, AlertCircle, Terminal, Loader2 } from 'lucide-react';
import { Integration, IntegrationType, ApiResponse } from '@shared/types';
import { toast } from 'sonner';
const CONNECTOR_TEMPLATES: { type: IntegrationType, name: string, icon: any }[] = [
  { type: 'snowflake', name: 'Snowflake Warehouse', icon: Snowflake },
  { type: 'kafka', name: 'Apache Kafka Cluster', icon: RefreshCw },
  { type: 'dbt_cloud', name: 'dbt Cloud', icon: Cloud },
  { type: 's3', name: 'AWS S3 / R2 Bucket', icon: Database },
  { type: 'custom', name: 'Custom Plugin', icon: Plug2 },
];
export function IntegrationsPage() {
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [selectedType, setSelectedType] = useState<IntegrationType | null>(null);
  const [formData, setFormData] = useState({ name: '', host: '', secret: '' });
  const { data: integrations, isLoading } = useQuery<Integration[]>({
    queryKey: ['integrations'],
    queryFn: async () => {
      const res = await fetch('/api/integrations');
      const json = await res.json();
      return json.data || [];
    }
  });
  const createMutation = useMutation({
    mutationFn: async (newIntegration: Partial<Integration>) => {
      const res = await fetch('/api/integrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newIntegration)
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations'] });
      toast.success('Connector added successfully');
      setIsAdding(false);
      setSelectedType(null);
      setFormData({ name: '', host: '', secret: '' });
    },
    onError: () => {
      toast.error('Failed to create integration');
    }
  });
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await fetch(`/api/integrations/${id}`, { method: 'DELETE' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations'] });
      toast.success('Integration removed');
    }
  });
  const testMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch('/api/integrations/test', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ integrationId: id })
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success(`Connectivity OK (${data.data.latencyMs}ms)`);
      } else {
        toast.error('Connection check failed');
      }
    }
  });
  const handleCreate = () => {
    if (!selectedType || !formData.name) return;
    createMutation.mutate({
      name: formData.name,
      type: selectedType,
      config: { host: formData.host }
    });
  };
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 space-y-8 animate-fade-in">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Integrations Hub</h1>
          <p className="text-muted-foreground">Manage connectors and external compute resources.</p>
        </div>
        <Button onClick={() => setIsAdding(true)}>
          <Plus className="mr-2 h-4 w-4" /> Add Connection
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {integrations?.map((integration) => {
          const Template = CONNECTOR_TEMPLATES.find(t => t.type === integration.type);
          return (
            <Card key={integration.id} className="overflow-hidden group hover:border-primary/50 transition-colors">
              <CardHeader className="flex flex-row items-center gap-4 pb-4">
                <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  {Template && <Template.icon className="size-5 text-primary" />}
                </div>
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-sm truncate">{integration.name}</CardTitle>
                  <CardDescription className="text-xs uppercase font-mono tracking-tighter">{integration.type}</CardDescription>
                </div>
                <Badge variant={integration.status === 'connected' ? 'outline' : 'destructive'} className="text-[10px]">
                  {integration.status}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3 pb-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground border-t pt-3">
                  <span>Last Checked</span>
                  <span>{new Date(integration.lastChecked).toLocaleTimeString()}</span>
                </div>
              </CardContent>
              <CardFooter className="bg-muted/30 px-4 py-3 flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1 h-8 text-xs" 
                  onClick={() => testMutation.mutate(integration.id)}
                  disabled={testMutation.isPending}
                >
                  {testMutation.isPending ? <Loader2 className="size-3 mr-2 animate-spin" /> : <CheckCircle2 className="size-3 mr-2" />}
                  Test
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-destructive hover:bg-destructive/10" 
                  onClick={() => deleteMutation.mutate(integration.id)}
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </CardFooter>
            </Card>
          );
        })}
        {integrations?.length === 0 && !isLoading && (
          <div className="col-span-full py-12 text-center border-2 border-dashed rounded-xl">
            <Plug2 className="size-12 mx-auto text-muted-foreground/30 mb-4" />
            <h3 className="font-medium">No active connections</h3>
            <p className="text-sm text-muted-foreground mt-1">Connect your first data warehouse or message bus to start orchestrating.</p>
          </div>
        )}
      </div>
      <Dialog open={isAdding} onOpenChange={setIsAdding}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Integration</DialogTitle>
            <DialogDescription>Select a connector template to configure your external resource.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 py-4">
            {CONNECTOR_TEMPLATES.map(t => (
              <Button
                key={t.type}
                variant={selectedType === t.type ? 'default' : 'outline'}
                className="h-20 flex flex-col gap-2"
                onClick={() => setSelectedType(t.type)}
              >
                <t.icon className="size-5" />
                <span className="text-xs">{t.name}</span>
              </Button>
            ))}
          </div>
          {selectedType && (
            <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-muted-foreground">NAME</label>
                <Input placeholder="Sales DB Production" value={formData.name} onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-muted-foreground">HOST / ACCOUNT</label>
                <Input placeholder="xy12345.snowflakecomputing.com" value={formData.host} onChange={e => setFormData(prev => ({ ...prev, host: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-muted-foreground">API KEY / SECRET</label>
                <Input type="password" placeholder="••••••••••••••••" value={formData.secret} onChange={e => setFormData(prev => ({ ...prev, secret: e.target.value }))} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsAdding(false); setSelectedType(null); }}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!selectedType || !formData.name || createMutation.isPending}>
              {createMutation.isPending ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
              Connect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}