export type RunStatus = 'queued' | 'running' | 'success' | 'failed' | 'canceled';
export interface LogEntry {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  message: string;
}
export interface Asset {
  id: string;
  key: string;
  group: string;
  description: string;
  upstreams: string[];
  downstreams?: string[]; // Derived or explicitly stored
  lastStatus?: RunStatus;
  lastMaterializedAt?: string;
  executionHistory?: string[]; // IDs of recent runs
  metadata?: Record<string, string>;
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