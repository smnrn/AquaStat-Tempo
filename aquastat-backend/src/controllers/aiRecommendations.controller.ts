/**
 * @file src/controllers/aiRecommendations.controller.ts
 * @description HTTP Controller for AquaStat Generative AI Executive Directives, Q&A, and Report Synthesis.
 */

import { Request, Response } from 'express';
import {
  generateAiRecommendations,
  askAquaStatAi,
  generateExecutiveReportSummary,
  ExecutiveSummaryInput,
} from '../services/aiRecommendations.service';
import { logger } from '../utils/logger';

/**
 * GET /api/v1/intelligence/ai-recommendations
 * Query params: ?refresh=true (forces bypass of LLM cache)
 */
export async function getAiRecommendationsHandler(req: Request, res: Response): Promise<void> {
  try {
    const forceRefresh = req.query['refresh'] === 'true';
    const payload = await generateAiRecommendations(forceRefresh);

    res.status(200).json({
      success: true,
      service: 'AquaStat Generative AI Executive Assistant',
      data: payload,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    logger.error('[AiController] Failed to generate AI recommendations', { error: errorMsg });
    res.status(500).json({
      success: false,
      error: 'Failed to generate AI recommendations.',
    });
  }
}

/**
 * POST /api/v1/intelligence/ask
 * Body: { question: string }
 */
export async function askAquaStatAiHandler(req: Request, res: Response): Promise<void> {
  try {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    if (!question) {
      res.status(400).json({
        success: false,
        error: 'A non-empty "question" string is required.',
      });
      return;
    }

    const payload = await askAquaStatAi(question);
    res.status(200).json({
      success: true,
      service: 'AquaStat Interactive AI Engineer',
      data: payload,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    logger.error('[AiController] Failed to answer AI query', { error: errorMsg });
    res.status(500).json({
      success: false,
      error: 'Failed to process AI query.',
    });
  }
}

/**
 * POST /api/v1/intelligence/executive-summary
 * Body: ExecutiveSummaryInput
 */
export async function postExecutiveSummaryHandler(req: Request, res: Response): Promise<void> {
  try {
    const body = (req.body || {}) as Partial<ExecutiveSummaryInput>;
    const input: ExecutiveSummaryInput = {
      reportType: String(body.reportType || 'demand'),
      periodLabel: String(body.periodLabel || 'Jan 2025 to Sep 2025'),
      scopeLabel: String(body.scopeLabel || 'All 21 Service Zones (System-Wide)'),
      scopedAccounts: Number(body.scopedAccounts ?? 19702),
      periodMonthsCount: Number(body.periodMonthsCount ?? 9),
      totalProduced: Number(body.totalProduced ?? 3400000),
      totalBilled: Number(body.totalBilled ?? 2800000),
      scopedNrwPct: Number(body.scopedNrwPct ?? 17.5),
      totalLossVolume: Number(body.totalLossVolume ?? 600000),
      scopedFinancialLoss: Number(body.scopedFinancialLoss ?? 19900000),
      scopedRevenue: body.scopedRevenue !== undefined ? Number(body.scopedRevenue) : undefined,
      criticalZonesCount: Number(body.criticalZonesCount ?? 4),
      criticalZonesString: String(body.criticalZonesString || 'Zone 02 (26.8%), Zone 01 (24.2%)'),
      peakDeficit: Number(body.peakDeficit ?? 113387),
      peakDeficitMonth: String(body.peakDeficitMonth || 'February 2026'),
      monthlySavings: Number(body.monthlySavings ?? 65370),
      savingsPct: Number(body.savingsPct ?? 9.73),
      hydraulicReliability: Number(body.hydraulicReliability ?? 99.4),
      pumpNamesString: String(body.pumpNamesString || 'San Antonio no. 2, San Antonio no. 1, Karangahan'),
      topMcdaActions: String(body.topMcdaActions || 'Deploy acoustic leak detection in critical DMAs'),
      notes: typeof body.notes === 'string' ? body.notes : undefined,
      refresh: Boolean(body.refresh),
    };

    const payload = await generateExecutiveReportSummary(input);
    res.status(200).json({
      success: true,
      service: 'AquaStat AI Executive Report Synthesizer',
      data: payload,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    logger.error('[AiController] Failed to synthesize executive summary', { error: errorMsg });
    res.status(500).json({
      success: false,
      error: 'Failed to synthesize executive summary.',
    });
  }
}
