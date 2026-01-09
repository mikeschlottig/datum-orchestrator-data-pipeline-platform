import { Asset } from './types';
export const MOCK_ASSETS: Asset[] = [
  // Bronze Layer
  { id: 'raw_users', key: 'raw_users', group: 'Bronze', description: 'Raw user signup events from production DB', upstreams: [] },
  { id: 'raw_orders', key: 'raw_orders', group: 'Bronze', description: 'Raw order transactions from e-commerce API', upstreams: [] },
  { id: 'raw_web_logs', key: 'raw_web_logs', group: 'Bronze', description: 'Raw JSON web logs from S3 bucket', upstreams: [] },
  // Silver Layer
  { id: 'stg_users', key: 'stg_users', group: 'Silver', description: 'Cleaned and deduplicated user records', upstreams: ['raw_users'] },
  { id: 'stg_orders', key: 'stg_orders', group: 'Silver', description: 'Normalized order items with currency conversion', upstreams: ['raw_orders'] },
  { id: 'stg_web_logs', key: 'stg_web_logs', group: 'Silver', description: 'Parsed and filtered web sessions', upstreams: ['raw_web_logs'] },
  // Gold Layer
  { id: 'dim_users', key: 'dim_users', group: 'Gold', description: 'User dimension with demographic flags', upstreams: ['stg_users'] },
  { id: 'dim_products', key: 'dim_products', group: 'Gold', description: 'Consolidated product catalog dimension', upstreams: ['stg_orders'] },
  { id: 'fact_user_sessions', key: 'fact_user_sessions', group: 'Gold', description: 'Aggregated user session activity facts', upstreams: ['stg_users', 'stg_web_logs'] },
  { id: 'fact_daily_revenue', key: 'fact_daily_revenue', group: 'Gold', description: 'Daily financial aggregates for reporting', upstreams: ['stg_orders'] },
  // Insights / ML
  { id: 'user_churn_model', key: 'user_churn_model', group: 'Intelligence', description: 'ML model predicting churn probability', upstreams: ['dim_users', 'fact_user_sessions'] },
  { id: 'revenue_forecast', key: 'revenue_forecast', group: 'Intelligence', description: 'Time-series forecast of quarterly revenue', upstreams: ['fact_daily_revenue'] },
];