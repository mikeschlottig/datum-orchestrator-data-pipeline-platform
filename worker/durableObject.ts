import { DurableObject } from "cloudflare:workers";
import type { Asset, Run, DashboardStats, RunStatus, LogEntry, Schedule, PartitionMetadata, Integration } from '@shared/types';
import { MOCK_ASSETS } from '@shared/mock-data';
export class GlobalDurableObject extends DurableObject {
    private async getAssets(): Promise<Asset[]> {
      const assets = await this.ctx.storage.get<Asset[]>("assets_registry");
      if (assets) return assets;
      await this.ctx.storage.put("assets_registry", MOCK_ASSETS);
      return MOCK_ASSETS;
    }
    private async getRuns(): Promise<Run[]> {
      return (await this.ctx.storage.get<Run[]>("runs_history")) || [];
    }
    private async getIntegrations(): Promise<Integration[]> {
      return (await this.ctx.storage.get<Integration[]>("integrations_registry")) || [
        { id: 'int-1', name: 'Primary Snowflake', type: 'snowflake', status: 'connected', lastChecked: new Date().toISOString(), config: {} },
        { id: 'int-2', name: 'Production Kafka', type: 'kafka', status: 'degraded', lastChecked: new Date().toISOString(), config: {} }
      ];
    }
    async getAllAssets(): Promise<Asset[]> {
      return this.getAssets();
    }
    async getAllIntegrations(): Promise<Integration[]> {
      return this.getIntegrations();
    }
    async updateIntegration(integration: Integration): Promise<Integration[]> {
      const current = await this.getIntegrations();
      const updated = current.some(i => i.id === integration.id)
        ? current.map(i => i.id === integration.id ? integration : i)
        : [...current, integration];
      await this.ctx.storage.put("integrations_registry", updated);
      return updated;
    }
    async deleteIntegration(id: string): Promise<Integration[]> {
      const current = await this.getIntegrations();
      const updated = current.filter(i => i.id !== id);
      await this.ctx.storage.put("integrations_registry", updated);
      return updated;
    }
    async updatePipeline(updatedAssets: Asset[]): Promise<Asset[]> {
      await this.ctx.storage.put("assets_registry", updatedAssets);
      return updatedAssets;
    }
    async updateAssetSchedule(assetId: string, schedule: Schedule): Promise<Asset> {
      const assets = await this.getAssets();
      const updated = assets.map(a => a.id === assetId ? { ...a, schedule } : a);
      await this.ctx.storage.put("assets_registry", updated);
      return updated.find(a => a.id === assetId)!;
    }
    async getAssetPartitions(assetId: string): Promise<PartitionMetadata[]> {
      const days = ['2023-10-20', '2023-10-21', '2023-10-22', '2023-10-23', '2023-10-24'];
      return days.map(d => ({
        key: d,
        status: Math.random() > 0.2 ? 'fresh' : 'stale',
        lastMaterializedAt: new Date().toISOString(),
        rowCount: Math.floor(Math.random() * 1000000)
      }));
    }
    async getAssetDetails(id: string): Promise<{ asset: Asset, history: Run[] } | null> {
      const assets = await this.getAssets();
      const asset = assets.find(a => a.id === id);
      if (!asset) return null;
      const runs = await this.getRuns();
      const history = runs.filter(r => r.assetId === id).slice(0, 10);
      return { asset, history };
    }
    async getStats(): Promise<DashboardStats> {
      const assets = await this.getAssets();
      const runs = await this.getRuns();
      const healthy = assets.filter(a => a.lastStatus === 'success' || !a.lastStatus).length;
      const failed = assets.filter(a => a.lastStatus === 'failed').length;
      const active = runs.filter(r => r.status === 'running' || r.status === 'queued').length;
      const totalSpend = runs.reduce((acc, r) => acc + (r.computeCost || 0), 0);
      const avgCost = runs.length > 0 ? totalSpend / runs.length : 0;
      return {
        totalAssets: assets.length,
        healthyAssets: healthy,
        recentFailures: failed,
        activeRuns: active,
        totalMonthlySpend: totalSpend,
        averageRunCost: avgCost
      };
    }
    async getRecentRuns(limit = 20): Promise<Run[]> {
      const runs = await this.getRuns();
      return runs.sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()).slice(0, limit);
    }
    async triggerMaterialize(assetId: string): Promise<Run> {
      const assets = await this.getAssets();
      const asset = assets.find(a => a.id === assetId);
      if (!asset) throw new Error("Asset not found");
      const runId = crypto.randomUUID();
      const newRun: Run = {
        id: runId,
        assetId: asset.id,
        assetKey: asset.key,
        status: 'running',
        startedAt: new Date().toISOString(),
        logs: [
          { timestamp: new Date().toISOString(), level: 'INFO', message: `Initializing materialization for ${asset.key}` },
          { timestamp: new Date().toISOString(), level: 'INFO', message: `Using compute strategy: ${asset.group}` }
        ]
      };
      const runs = await this.getRuns();
      await this.ctx.storage.put("runs_history", [newRun, ...runs].slice(0, 500));
      const updatedAssets = assets.map(a => a.id === assetId ? { ...a, lastStatus: 'running' as RunStatus } : a);
      await this.ctx.storage.put("assets_registry", updatedAssets);
      this.simulateExecution(runId, assetId);
      return newRun;
    }
    async batchMaterialize(): Promise<string[]> {
      const assets = await this.getAssets();
      const runIds: string[] = [];
      for (const asset of assets) {
        if (asset.lastStatus !== 'running') {
           const run = await this.triggerMaterialize(asset.id);
           runIds.push(run.id);
        }
      }
      return runIds;
    }
    private async simulateExecution(runId: string, assetId: string) {
      const steps = ["Validating connection...", "Extracting partitions...", "Transforming via Spark...", "Committing metadata..."];
      for (const step of steps) {
        await new Promise(resolve => setTimeout(resolve, 800));
        const runs = await this.getRuns();
        const run = runs.find(r => r.id === runId);
        if (run) {
           run.logs?.push({ timestamp: new Date().toISOString(), level: 'INFO', message: step });
           await this.ctx.storage.put("runs_history", runs);
        }
      }
      const runs = await this.getRuns();
      const assets = await this.getAssets();
      const status: RunStatus = Math.random() > 0.05 ? 'success' : 'failed';
      const finishedAt = new Date().toISOString();
      const duration = Date.now() - new Date(runs.find(r => r.id === runId)!.startedAt).getTime();
      // Simulate economics
      const computeCost = (duration / 1000) * (Math.random() * 0.5 + 0.1);
      const rowsProcessed = Math.floor(Math.random() * 500000) + 10000;
      const updatedRuns = runs.map(r => r.id === runId ? {
        ...r, 
        status, 
        finishedAt, 
        durationMs: duration,
        computeCost,
        rowsProcessed,
        resourceUtilization: { cpu: Math.random() * 80 + 10, memory: Math.random() * 4096 + 512 },
        logs: [...(r.logs || []), { timestamp: finishedAt, level: 'INFO', message: `Execution complete. Cost: $${computeCost.toFixed(4)}` }]
      } : r);
      const updatedAssets = assets.map(a => a.id === assetId ? { ...a, lastStatus: status, lastMaterializedAt: finishedAt } : a);
      await this.ctx.storage.put("runs_history", updatedRuns);
      await this.ctx.storage.put("assets_registry", updatedAssets);
    }
}