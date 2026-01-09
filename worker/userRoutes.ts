import { Hono } from "hono";
import { Env } from './core-utils';
import type { ApiResponse, DashboardStats, Asset, Run, BatchRunResponse } from '@shared/types';
export function userRoutes(app: Hono<{ Bindings: Env }>) {
    const getStub = (c: any) => {
        return c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
    };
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