export type RunStatus = 'queued' | 'running' | 'success' | 'failed' | 'canceled';
export type IntegrationType = 'snowflake' | 'kafka' | 'dbt_cloud' | 'custom' | 's3';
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
export interface Integration {
  id: string;
  name: string;
  type: IntegrationType;
  status: 'connected' | 'degraded' | 'disconnected';
  lastChecked: string;
  config: Record<string, string>;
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
  computeStrategy?: string; // YAML/JS snippet
  preferredIntegrationId?: string;
  estimatedCostPerRun?: number;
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
  computeCost?: number;
  rowsProcessed?: number;
  resourceUtilization?: {
    cpu: number;
    memory: number;
  };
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
  totalMonthlySpend: number;
  averageRunCost: number;
}
export interface BatchRunResponse {
  runIds: string[];
  message: string;
}
export interface PipelineUpdateRequest {
  assets: Asset[];
}