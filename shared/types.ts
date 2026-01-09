export type RunStatus = 'queued' | 'running' | 'success' | 'failed' | 'canceled';
export interface LogEntry {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  message: string;
}
export interface Schedule {
  cron: string;
  enabled: boolean;
  timezone: string;
}
export interface PartitionMetadata {
  key: string;
  status: 'fresh' | 'stale' | 'missing';
  lastMaterializedAt?: string;
  rowCount?: number;
}
export interface Asset {
  id: string;
  key: string;
  group: string;
  description: string;
  upstreams: string[];
  downstreams?: string[];
  lastStatus?: RunStatus;
  lastMaterializedAt?: string;
  executionHistory?: string[];
  metadata?: Record<string, string>;
  schedule?: Schedule;
  partitions?: PartitionMetadata[];
  position?: { x: number; y: number };
}
export interface Run {
  id: string;
  assetId: string;
  assetKey: string;
  status: RunStatus;
  startedAt: string;
  finishedAt?: string;
  durationMs?: number;
  logs?: LogEntry[];
  partitionKey?: string;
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
  activeRuns: number;
}
export interface BatchRunResponse {
  runIds: string[];
  message: string;
}
export interface PipelineUpdateRequest {
  assets: Asset[];
}