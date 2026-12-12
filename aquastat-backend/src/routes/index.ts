/**
 * @file src/routes/index.ts
 * @description Root API router — aggregates all domain routers and Gold Layer DataMarts
 * under a unified versioned mount point (/api/v1).
 */

import { Router, Request, Response, RequestHandler } from 'express';
import { config } from '../config/env';
import { query } from '../database/pool';
import billingRouter from './billing.routes';
import consumptionRouter from './consumption.routes';
import productionRouter from './production.routes';
import analyticsRouter from './analytics.routes';
import mlRouter from './ml.routes';
import weatherRouter from './weather.routes';
import dashboardRouter from './dashboard.routes';
import {
  getWaterBalanceHandler,
  getNrwZonalHandler,
  getSourceSupplyHandler,
  getPumpOptimizationHandler,
  getForecastHandler,
  getWeatherCorrelationHandler,
} from '../controllers/datamart.controller';
import {
  getAiRecommendationsHandler,
  askAquaStatAiHandler,
  postExecutiveSummaryHandler,
} from '../controllers/aiRecommendations.controller';

const router = Router();

// Helper to safely wrap async route handlers
function wrap(fn: (req: Request, res: Response) => Promise<void>): RequestHandler {
  return (req, res, next) => {
    fn(req, res).catch(next);
  };
}

// ─── Root API index ──────────────────────────────────────────────────────────

/**
 * GET /api/v1
 * Root API metadata and conformed endpoints directory.
 */
router.get('/', (_req: Request, res: Response) => {
  const base = `${config.apiBasePath}/${config.apiVersion}`;
  res.json({
    success: true,
    service: 'AquaStat Water Supply Forecasting & Decision Support API',
    version: config.apiVersion,
    timestamp: new Date().toISOString(),
    endpoints: {
      health: `${base}/health`,
      dashboard: `${base}/dashboard`,
      waterBalance: `${base}/water-balance`,
      nrwZonal: `${base}/nrw-zonal`,
      sourceSupply: `${base}/source-supply`,
      pumpOptimization: `${base}/pump-optimization`,
      forecast: `${base}/forecast`,
      weatherCorrelation: `${base}/weather-correlation`,
      aiRecommendations: `${base}/intelligence/ai-recommendations`,
      billing: `${base}/billing`,
      consumption: `${base}/consumption`,
      production: `${base}/production`,
      analytics: `${base}/analytics`,
      ml: `${base}/ml`,
      weather: `${base}/weather`,
    },
  });
});

// ─── Health check ─────────────────────────────────────────────────────────────

router.get('/health', wrap(async (req: Request, res: Response) => {
  const dbConfigured = config.db.host !== 'localhost';
  const aiConfigured = Boolean(
    (process.env['AI_API_KEY'] || process.env['GEMINI_API_KEY'] || process.env['GOOGLE_API_KEY'] || '').trim()
  );
  let dbCheck: { connected: boolean; latencyMs?: number; errorCode?: string } | undefined;

  if (req.query['db'] === '1') {
    const t0 = Date.now();
    try {
      await query('SELECT 1 AS ok');
      dbCheck = { connected: true, latencyMs: Date.now() - t0 };
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : err instanceof Error
            ? err.name
            : 'UNKNOWN';
      dbCheck = { connected: false, latencyMs: Date.now() - t0, errorCode: code };
    }
  }

  res.json({
    success: true,
    timestamp: new Date().toISOString(),
    version: config.apiVersion,
    data: {
      status: 'healthy',
      uptime: process.uptime(),
      memoryUsageMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      dbConfigured,
      dbPort: config.db.port,
      dbSsl: config.db.ssl,
      aiConfigured,
      ...(dbCheck ? { dbCheck } : {}),
    },
  });
}));

// ─── Gold Layer DataMarts & Analytics Endpoints ───────────────────────────────

// 1. Water Balance & Zonal NRW (direct from public.dm_water_balance_datamart)
router.get('/water-balance', wrap(getWaterBalanceHandler));
router.get('/nrw-zonal', wrap(getNrwZonalHandler));

// 2. Source Supply & Prescriptive Pump Optimization (from dm_source_supply_datamart & analytics_prescriptive_output)
router.get('/source-supply', wrap(getSourceSupplyHandler));
router.get('/pump-optimization', wrap(getPumpOptimizationHandler));

// 3. Multi-Model Time Series Forecast (from public.analytics_forecast_output)
router.get('/forecast', wrap(getForecastHandler));

// 4. Weather-Demand Correlation Engine (from public.dim_weather & dm_water_balance_datamart)
router.get('/weather-correlation', wrap(getWeatherCorrelationHandler));

// 5. Generative AI Executive Directives, Q&A Assistant & Report Synthesis
router.get('/intelligence/ai-recommendations', wrap(getAiRecommendationsHandler));
router.post('/intelligence/ask', wrap(askAquaStatAiHandler));
router.post('/intelligence/executive-summary', wrap(postExecutiveSummaryHandler));

// ─── Existing Module Routers ───────────────────────────────────────────────────

router.use('/billing',     billingRouter);
router.use('/consumption', consumptionRouter);
router.use('/production',  productionRouter);
router.use('/analytics',   analyticsRouter);
router.use('/ml',          mlRouter);
router.use('/weather',     weatherRouter);
router.use('/dashboard',   dashboardRouter);

export default router;
