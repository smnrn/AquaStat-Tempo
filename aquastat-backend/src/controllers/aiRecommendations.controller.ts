/**
 * @file src/controllers/aiRecommendations.controller.ts
 * @description HTTP Controller for AquaStat Generative AI Executive Directives.
 */

import { Request, Response } from 'express';
import { generateAiRecommendations } from '../services/aiRecommendations.service';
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

