export type RunStatus = 'queued' | 'running' | 'success' | 'failed' | 'canceled';
export interface Asset {
  id: string;
  key: string;
  group: string;
  description: string;
  upstreams: string[];
  lastStatus?: RunStatus;
  lastMaterializedAt?: string;
}
export interface Run {
  id: string;
  assetId: string;
  status: RunStatus;
  startedAt: string;
  finishedAt?: string;
  durationMs?: number;
  logs?: string[];
}
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
export interface DashboardStats {
  totalAssets: number;
  healthyAssets: number;
  recentFailures: number;
}