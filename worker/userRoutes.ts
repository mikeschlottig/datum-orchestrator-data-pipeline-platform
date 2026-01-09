import { Hono } from "hono";
import { Env } from './core-utils';
import { MOCK_ASSETS } from '@shared/mock-data';
import type { ApiResponse, DashboardStats, Asset } from '@shared/types';
export function userRoutes(app: Hono<{ Bindings: Env }>) {
    app.get('/api/assets', async (c) => {
        // In a real app, this would come from a Durable Object
        return c.json({ 
            success: true, 
            data: MOCK_ASSETS 
        } satisfies ApiResponse<Asset[]>);
    });
    app.get('/api/stats', async (c) => {
        const stats: DashboardStats = {
            totalAssets: MOCK_ASSETS.length,
            healthyAssets: MOCK_ASSETS.length - 1,
            recentFailures: 1
        };
        return c.json({ 
            success: true, 
            data: stats 
        } satisfies ApiResponse<DashboardStats>);
    });
    app.get('/api/health', (c) => c.json({ success: true, data: { status: 'healthy' } }));
}