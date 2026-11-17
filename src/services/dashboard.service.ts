/**
 * @file src/services/dashboard.service.ts
 * @description Frontend service proxy for AquaStat dashboard and AI intelligence recommendations.
 */

import { analyticsApi, type AIRecommendationsResponse, type AIRecommendation } from '../app/services/analyticsApi';

export async function getAiRecommendations(refresh = false): Promise<AIRecommendationsResponse> {
  return analyticsApi.getAiRecommendations(refresh);
}

export { analyticsApi };
export type { AIRecommendationsResponse, AIRecommendation };

