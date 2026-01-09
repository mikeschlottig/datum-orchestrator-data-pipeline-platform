import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Database,
  Activity,
  CheckCircle2,
  AlertCircle,
  PlayCircle
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Run, DashboardStats } from '@shared/types';
import { formatDistanceToNow } from 'date-fns';
export function HomePage() {
  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ['stats'],
    queryFn: async () => {
      const res = await fetch('/api/stats');
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      return json.data;
    },
    refetchInterval: 5000
  });
  const { data: runs } = useQuery<Run[]>({
    queryKey: ['runs', 'recent'],
    queryFn: async () => {
      const res = await fetch('/api/runs');
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      return json.data ?? [];
    },
    refetchInterval: 5000
  });
  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">System Overview</h1>
        <p className="text-muted-foreground">Orchestration status across all layers.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Assets</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalAssets ?? '0'}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Healthy</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.healthyAssets ?? '0'}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failures</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.recentFailures ?? '0'}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Runs</CardTitle>
            <PlayCircle className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.activeRuns ?? '0'}</div>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-7">
        <Card className="col-span-full">
          <CardHeader>
            <CardTitle>Recent Executions</CardTitle>
            <CardDescription>Live feed of asset materializations.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {runs?.slice(0, 5).map((run) => (
                <div key={run.id} className="flex items-center gap-4">
                  <div className={cn(
                    "size-2 rounded-full",
                    run.status === 'success' ? "bg-emerald-500" : 
                    run.status === 'running' ? "bg-blue-500 animate-pulse" : "bg-destructive"
                  )} />
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium leading-none font-mono">{run.assetKey}</p>
                    <p className="text-xs text-muted-foreground">ID: {run.id.split('-')[0]}</p>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <Badge variant={run.status === 'success' ? 'outline' : run.status === 'running' ? 'secondary' : 'destructive'} className="text-[10px]">
                      {run.status}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(run.startedAt))} ago
                    </span>
                  </div>
                </div>
              ))}
              {(!runs || runs.length === 0) && (
                <div className="py-8 text-center text-sm text-muted-foreground">No recent activity</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}