import { Hono } from "hono";
import { Env } from './core-utils';
import type { ApiResponse, DashboardStats, Asset, Run, BatchRunResponse, Schedule, PartitionMetadata, Integration } from '@shared/types';
export function userRoutes(app: Hono<{ Bindings: Env }>) {
    const getStub = (c: any) => c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
    app.get('/api/assets', async (c) => {
        const stub = getStub(c);
        const assets = await stub.getAllAssets();
        return c.json({ success: true, data: assets } satisfies ApiResponse<Asset[]>);
    });
    app.get('/api/assets/:id', async (c) => {
        const id = c.req.param('id');
        const stub = getStub(c);
        const details = await stub.getAssetDetails(id);
        if (!details) return c.json({ success: false, error: "Asset not found" }, 404);
        return c.json({ success: true, data: details } satisfies ApiResponse<{asset: Asset, history: Run[]}>);
    });
    app.get('/api/integrations', async (c) => {
        const stub = getStub(c);
        const integrations = await stub.getAllIntegrations();
        return c.json({ success: true, data: integrations } satisfies ApiResponse<Integration[]>);
    });
    app.post('/api/integrations', async (c) => {
        const body = await c.req.json<Integration>();
        const stub = getStub(c);
        const updated = await stub.updateIntegration(body);
        return c.json({ success: true, data: updated } satisfies ApiResponse<Integration[]>);
    });
    app.delete('/api/integrations/:id', async (c) => {
        const id = c.req.param('id');
        const stub = getStub(c);
        const updated = await stub.deleteIntegration(id);
        return c.json({ success: true, data: updated } satisfies ApiResponse<Integration[]>);
    });
    app.post('/api/integrations/test', async (c) => {
        await new Promise(r => setTimeout(r, 1000));
        return c.json({ success: true, data: { status: 'healthy', latencyMs: 142 } });
    });
    app.put('/api/assets/:id/schedule', async (c) => {
        const id = c.req.param('id');
        const schedule = await c.req.json<Schedule>();
        const stub = getStub(c);
        const asset = await stub.updateAssetSchedule(id, schedule);
        return c.json({ success: true, data: asset } satisfies ApiResponse<Asset>);
    });
    app.post('/api/pipeline/update', async (c) => {
        const { assets } = await c.req.json<{ assets: Asset[] }>();
        const stub = getStub(c);
        const updated = await stub.updatePipeline(assets);
        return c.json({ success: true, data: updated } satisfies ApiResponse<Asset[]>);
    });
    app.get('/api/stats', async (c) => {
        const stub = getStub(c);
        const stats = await stub.getStats();
        return c.json({ success: true, data: stats } satisfies ApiResponse<DashboardStats>);
    });
    app.get('/api/runs', async (c) => {
        const stub = getStub(c);
        const runs = await stub.getRecentRuns();
        return c.json({ success: true, data: runs } satisfies ApiResponse<Run[]>);
    });
    app.post('/api/materialize', async (c) => {
        const { assetId } = await c.req.json<{ assetId: string }>();
        const stub = getStub(c);
        try {
            const run = await stub.triggerMaterialize(assetId);
            return c.json({ success: true, data: run } satisfies ApiResponse<Run>);
        } catch (e) {
            return c.json({ success: false, error: (e as Error).message }, 404);
        }
    });
    app.post('/api/materialize/all', async (c) => {
        const stub = getStub(c);
        const runIds = await stub.batchMaterialize();
        return c.json({
            success: true,
            data: { runIds, message: `Triggered ${runIds.length} materializations.` }
        } satisfies ApiResponse<BatchRunResponse>);
    });
}