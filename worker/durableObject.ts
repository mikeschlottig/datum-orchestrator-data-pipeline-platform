import { DurableObject } from "cloudflare:workers";
import type { Asset, Run, DashboardStats, RunStatus } from '@shared/types';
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
    async getAllAssets(): Promise<Asset[]> {
      return this.getAssets();
    }
    async getStats(): Promise<DashboardStats> {
      const assets = await this.getAssets();
      const runs = await this.getRuns();
      const healthy = assets.filter(a => a.lastStatus === 'success' || !a.lastStatus).length;
      const failed = assets.filter(a => a.lastStatus === 'failed').length;
      const active = runs.filter(r => r.status === 'running' || r.status === 'queued').length;
      return {
        totalAssets: assets.length,
        healthyAssets: healthy,
        recentFailures: failed,
        activeRuns: active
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
        logs: [`Starting materialization for ${asset.key}...`, `Checking upstreams: ${asset.upstreams.join(', ')}`]
      };
      // Atomic storage update for Run
      const runs = await this.getRuns();
      await this.ctx.storage.put("runs_history", [newRun, ...runs].slice(0, 100));
      // Update Asset state
      const updatedAssets = assets.map(a => 
        a.id === assetId ? { ...a, lastStatus: 'running' as RunStatus } : a
      );
      await this.ctx.storage.put("assets_registry", updatedAssets);
      // Simulate completion in background (Durable Objects keep running for a bit)
      this.simulateExecution(runId, assetId);
      return newRun;
    }
    private async simulateExecution(runId: string, assetId: string) {
      // Small delay to simulate work
      await new Promise(resolve => setTimeout(resolve, 3000));
      const runs = await this.getRuns();
      const assets = await this.getAssets();
      const isSuccess = Math.random() > 0.1; // 90% success rate
      const status: RunStatus = isSuccess ? 'success' : 'failed';
      const finishedAt = new Date().toISOString();
      const start = new Date(runs.find(r => r.id === runId)?.startedAt || finishedAt).getTime();
      const duration = new Date(finishedAt).getTime() - start;
      const updatedRuns = runs.map(r => r.id === runId ? {
        ...r,
        status,
        finishedAt,
        durationMs: duration,
        logs: [...(r.logs || []), isSuccess ? "Materialization complete." : "Error: Connection timed out."]
      } : r);
      const updatedAssets = assets.map(a => a.id === assetId ? {
        ...a,
        lastStatus: status,
        lastMaterializedAt: finishedAt
      } : a);
      await this.ctx.storage.put("runs_history", updatedRuns);
      await this.ctx.storage.put("assets_registry", updatedAssets);
    }
}