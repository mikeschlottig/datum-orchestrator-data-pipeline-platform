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
      const integrations = await this.ctx.storage.get<Integration[]>("integrations_registry");
      if (integrations) return integrations;
      const defaults: Integration[] = [
        { id: 'int-1', name: 'Primary Snowflake', type: 'snowflake', status: 'connected', lastChecked: new Date().toISOString(), config: {} },
        { id: 'int-2', name: 'Production Kafka', type: 'kafka', status: 'degraded', lastChecked: new Date().toISOString(), config: {} }
      ];
      await this.ctx.storage.put("integrations_registry", defaults);
      return defaults;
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
    async addIntegration(integration: Omit<Integration, 'id' | 'status' | 'lastChecked'>): Promise<Integration[]> {
      const current = await this.getIntegrations();
      const newIntegration: Integration = {
        ...integration,
        id: crypto.randomUUID(),
        status: 'connected',
        lastChecked: new Date().toISOString()
      };
      const updated = [...current, newIntegration];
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
    async updateAssetIntegration(assetId: string, integrationId: string): Promise<Asset> {
      const assets = await this.getAssets();
      const updated = assets.map(a => a.id === assetId ? { ...a, preferredIntegrationId: integrationId } : a);
      await this.ctx.storage.put("assets_registry", updated);
      return updated.find(a => a.id === assetId)!;
    }
    async getAssetPartitions(assetId: string): Promise<PartitionMetadata[]> {
      // Simulate partition discovery
      const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return d.toISOString().split('T')[0];
      });
      return days.map(d => ({
        key: d,
        status: Math.random() > 0.15 ? 'fresh' : 'stale',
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
      const successfulRuns = runs.filter(r => r.status === 'success');
      const totalSpend = successfulRuns.reduce((acc, r) => acc + (r.computeCost || 0), 0);
      const avgCost = successfulRuns.length > 0 ? totalSpend / successfulRuns.length : 0.045;
      return {
        totalAssets: assets.length,
        healthyAssets: healthy,
        recentFailures: failed,
        activeRuns: active,
        totalMonthlySpend: totalSpend * 30, // Pro-rated
        averageRunCost: avgCost
      };
    }
    async getRecentRuns(limit = 50): Promise<Run[]> {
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
        computeCost: 0, // Placeholder
        resourceUtilization: { cpu: 0, memory: 0 }, // Placeholder
        logs: [
          { timestamp: new Date().toISOString(), level: 'INFO', message: `Initializing materialization for ${asset.key}` },
          { timestamp: new Date().toISOString(), level: 'INFO', message: `Using compute strategy: ${asset.group}` }
        ]
      };
      // Atomic run creation
      const runs = await this.getRuns();
      await this.ctx.storage.put("runs_history", [newRun, ...runs].slice(0, 1000));
      const updatedAssets = assets.map(a => a.id === assetId ? { ...a, lastStatus: 'running' as RunStatus } : a);
      await this.ctx.storage.put("assets_registry", updatedAssets);
      // Fire and forget simulation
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
      const steps = [
        "Resolving dependencies...", 
        "Validating source connections...", 
        "Extracting source data...", 
        "Executing transformation logic...", 
        "Performing data quality checks...",
        "Committing to target warehouse..."
      ];
      for (const step of steps) {
        await new Promise(resolve => setTimeout(resolve, Math.random() * 600 + 400));
        // Refresh and update logs
        const runs = await this.getRuns();
        const updatedRuns = runs.map(r => r.id === runId ? {
          ...r,
          logs: [...(r.logs || []), { timestamp: new Date().toISOString(), level: 'INFO', message: step }]
        } as Run : r);
        await this.ctx.storage.put("runs_history", updatedRuns);
      }
      // Finalize
      const status: RunStatus = Math.random() > 0.08 ? 'success' : 'failed';
      const finishedAt = new Date().toISOString();
      const currentRuns = await this.getRuns();
      const currentRun = currentRuns.find(r => r.id === runId);
      if (!currentRun) return;
      const duration = Date.now() - new Date(currentRun.startedAt).getTime();
      const computeCost = (duration / 1000) * (Math.random() * 0.4 + 0.1);
      const rowsProcessed = Math.floor(Math.random() * 500000) + 5000;
      const finalizedRuns = currentRuns.map(r => r.id === runId ? {
        ...r,
        status,
        finishedAt,
        durationMs: duration,
        computeCost,
        rowsProcessed,
        resourceUtilization: { cpu: Math.random() * 75 + 15, memory: Math.floor(Math.random() * 2048 + 256) },
        logs: [...(r.logs || []), { timestamp: finishedAt, level: 'INFO', message: `Materialization finished with status: ${status.toUpperCase()}. Cost incurred: $${computeCost.toFixed(4)}` }]
      } : r);
      const assets = await this.getAssets();
      const updatedAssets = assets.map(a => a.id === assetId ? { 
        ...a, 
        lastStatus: status, 
        lastMaterializedAt: finishedAt,
        estimatedCostPerRun: computeCost 
      } : a);
      await this.ctx.storage.put("runs_history", finalizedRuns);
      await this.ctx.storage.put("assets_registry", updatedAssets);
    }
}