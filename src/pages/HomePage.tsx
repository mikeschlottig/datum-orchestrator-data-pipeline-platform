import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Database, 
  Activity, 
  CheckCircle2, 
  AlertCircle,
  Clock
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
export function HomePage() {
  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: async () => {
      const res = await fetch('/api/stats');
      return (await res.json()).data;
    }
  });
  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">System Overview</h1>
        <p className="text-muted-foreground">Monitoring health and status across all data assets.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Assets</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalAssets ?? '...'}</div>
            <p className="text-xs text-muted-foreground">+2 since yesterday</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Healthy Assets</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.healthyAssets ?? '...'}</div>
            <p className="text-xs text-muted-foreground">98.2% of total fleet</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Failures</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.recentFailures ?? '0'}</div>
            <p className="text-xs text-muted-foreground">In the last 24 hours</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Execution</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">4m 12s</div>
            <p className="text-xs text-muted-foreground">-12s vs last week</p>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recent Materializations</CardTitle>
            <CardDescription>Latest pipeline runs across the system.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {[
                { name: 'fact_user_sessions', group: 'Gold', time: '2 mins ago', status: 'success' },
                { name: 'dim_products', group: 'Silver', time: '14 mins ago', status: 'success' },
                { name: 'raw_events', group: 'Bronze', time: '1 hour ago', status: 'success' },
                { name: 'stg_web_logs', group: 'Silver', time: '2 hours ago', status: 'failed' },
              ].map((run, i) => (
                <div key={i} className="flex items-center">
                  <Activity className="h-4 w-4 text-muted-foreground mr-4" />
                  <div className="ml-4 space-y-1">
                    <p className="text-sm font-medium leading-none">{run.name}</p>
                    <p className="text-sm text-muted-foreground">{run.group} Layer</p>
                  </div>
                  <div className="ml-auto flex flex-col items-end gap-1">
                    <Badge variant={run.status === 'success' ? 'secondary' : 'destructive'}>
                      {run.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{run.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>System Health</CardTitle>
            <CardDescription>Service status by region.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
             <div className="flex items-center justify-between">
               <span className="text-sm font-medium">US-EAST-1</span>
               <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Operational</Badge>
             </div>
             <div className="flex items-center justify-between">
               <span className="text-sm font-medium">EU-WEST-1</span>
               <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Operational</Badge>
             </div>
             <div className="flex items-center justify-between">
               <span className="text-sm font-medium">AP-SOUTHEAST-2</span>
               <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20">Degraded</Badge>
             </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}