/**
 * @file src/app/context/DashboardContext.tsx
 * @description Global context providing real Supabase data for the TCWD Dashboard.
 * Includes graceful fallbacks, live sync status, and manual refresh.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { toast } from "sonner";

export interface AIRecommendation {
  id: string;
  title: string;
  description: string;
  priorityLevel: 'CRITICAL' | 'WARNING' | 'OPTIMIZATION';
  category?: string;
  targetAsset?: string;
  estimatedImpact?: string;
}

export interface DistributionReservoirItem {
  id: string;
  name: string;
  sector: string;
  capacityM3: number;
  currentM3: number;
  levelPct: number;
  pressureHeadPsi: number;
  drawdownHours: number;
  status: 'OPTIMAL BUFFER' | 'PRE-FILLED FOR PEAK' | 'MODERATE LEVEL' | 'DRAWDOWN WARNING' | 'CRITICAL DEFICIT';
  color: string;
  dailyInflowM3: number;
  dailyDemandM3: number;
  connectedSources: string[];
  servedZones: string[];
}

export interface OperationalAlertItem {
  id: number;
  severity: "critical" | "warning" | "info";
  title: string;
  detail: string;
  zone: string;
  timestamp: string;
  algorithm: string;
  category: "shortage" | "nrw" | "pump" | "info";
  status: "active" | "dismissed" | "investigating";
  metricValue?: number;
  threshold?: number;
}

export type ZoneStatus = "normal" | "warning" | "critical";

export interface ZoneItem {
  id: number;
  name: string;
  consumption: number;
  nrw: number;
  accounts: number;
  population: number;
  status: ZoneStatus;
  trend: number[];
}

export interface AnnualTrendItem {
  year: string;
  consumption: number;
  revenue: number;
  nrw: number;
}

export interface SupplyDemandItem {
  month: string;
  actualSupply?: number;
  supply: number;
  demand: number;
  actualDemand?: number;
  predictedDemand?: number;
  grossDemand?: number;
  shortage?: number;
  ciLow?: number;
  ciHigh?: number;
  isFuture?: boolean;
  algorithm?: string;
  models?: {
    ensemble?: number;
    xgboost?: number;
    lstm?: number;
    sarima?: number;
    prophet?: number;
  };
}

export interface CustomerClassItem {
  name: string;
  value: number;
  revenue: number;
  accounts: number;
  color: string;
}

export interface TopAccountItem {
  id: string;
  zone: string;
  class: string;
  monthly: number;
  bill: number;
  flag: string;
}

export interface MonthlyNrwItem {
  month: string;
  produced: number;
  billed: number;
  nrwVolume: number;
  nrwPct: number;
}

export interface KPIComparisonPeriod {
  billmonth: string;
  monthsAgo: number;
  label: string;
  shortLabel: string;
  accounts: number;
  consumption: number;
  revenue: number;
  avgPerAccount: number;
  accountsChangePct: number;
  consumptionChangePct: number;
  revenueChangePct: number;
  avgPerAccountChangePct: number;
}

export interface DashboardKPIItem {
  totalAccounts: number;
  totalConsumption: number;
  totalRevenue: number;
  avgPerAccount: number;
  nrwPct: number;
  latestMonth: string;
  latestYear: number;
  prevMonthAccounts: number;
  prevMonthConsumption: number;
  prevMonthRevenue: number;
  comparisonPeriods?: KPIComparisonPeriod[];
}

export interface HeatmapItem {
  zone: string;
  values: number[];
}

// ── DEFAULT FALLBACK DATA (guarantees UI always renders even before fetch) ──

const DEFAULT_ZONES: ZoneItem[] = [
  { id: 1, name: "Zone 01", consumption: 18240, nrw: 24.2, accounts: 892, population: 4120, status: "critical", trend: [14200, 15400, 16100, 16900, 17600, 18240] },
  { id: 2, name: "Zone 02", consumption: 22150, nrw: 27.0, accounts: 1124, population: 5280, status: "critical", trend: [18200, 19400, 20100, 20900, 21600, 22150] },
  { id: 3, name: "Zone 03", consumption: 14320, nrw: 18.4, accounts: 698, population: 3140, status: "warning", trend: [13100, 13400, 13800, 14000, 14200, 14320] },
  { id: 4, name: "Zone 04", consumption: 11840, nrw: 14.8, accounts: 582, population: 2680, status: "normal", trend: [11200, 11400, 11500, 11600, 11720, 11840] },
  { id: 5, name: "Zone 05", consumption: 9420, nrw: 16.2, accounts: 461, population: 2100, status: "warning", trend: [8800, 9000, 9100, 9200, 9320, 9420] },
  { id: 6, name: "Zone 06", consumption: 8760, nrw: 12.4, accounts: 428, population: 1980, status: "normal", trend: [8400, 8500, 8580, 8640, 8700, 8760] },
  { id: 7, name: "Zone 07", consumption: 16480, nrw: 19.8, accounts: 802, population: 3720, status: "warning", trend: [14800, 15200, 15600, 15900, 16200, 16480] },
  { id: 8, name: "Zone 08", consumption: 7840, nrw: 11.2, accounts: 384, population: 1760, status: "normal", trend: [7500, 7580, 7640, 7700, 7770, 7840] },
  { id: 9, name: "Zone 09", consumption: 10240, nrw: 17.6, accounts: 502, population: 2320, status: "warning", trend: [9600, 9800, 9940, 10040, 10140, 10240] },
  { id: 10, name: "Zone 10", consumption: 6480, nrw: 10.8, accounts: 318, population: 1440, status: "normal", trend: [6200, 6280, 6340, 6400, 6440, 6480] },
  { id: 11, name: "Zone 11", consumption: 8920, nrw: 15.4, accounts: 437, population: 2020, status: "warning", trend: [8500, 8620, 8720, 8800, 8860, 8920] },
  { id: 12, name: "Zone 12", consumption: 5840, nrw: 9.8, accounts: 286, population: 1320, status: "normal", trend: [5600, 5680, 5720, 5770, 5810, 5840] },
  { id: 13, name: "Zone 13", consumption: 9180, nrw: 16.8, accounts: 449, population: 2080, status: "warning", trend: [8700, 8820, 8940, 9020, 9100, 9180] },
  { id: 14, name: "Zone 14", consumption: 7420, nrw: 13.2, accounts: 363, population: 1680, status: "normal", trend: [7100, 7180, 7260, 7320, 7380, 7420] },
  { id: 15, name: "Zone 15", consumption: 14840, nrw: 22.3, accounts: 726, population: 3360, status: "critical", trend: [12800, 13200, 13600, 14000, 14400, 14840] },
  { id: 16, name: "Zone 16", consumption: 8640, nrw: 14.6, accounts: 423, population: 1960, status: "normal", trend: [8200, 8320, 8420, 8500, 8580, 8640] },
  { id: 17, name: "Zone 17", consumption: 10480, nrw: 18.9, accounts: 513, population: 2380, status: "warning", trend: [9800, 10000, 10140, 10260, 10380, 10480] },
  { id: 18, name: "Zone 18", consumption: 6820, nrw: 11.6, accounts: 334, population: 1540, status: "normal", trend: [6500, 6580, 6640, 6700, 6760, 6820] },
  { id: 19, name: "Zone 19", consumption: 9640, nrw: 17.2, accounts: 472, population: 2180, status: "warning", trend: [9100, 9240, 9360, 9460, 9560, 9640] },
  { id: 20, name: "Zone 20", consumption: 11240, nrw: 20.4, accounts: 550, population: 2540, status: "critical", trend: [10200, 10480, 10720, 10920, 11080, 11240] },
  { id: 21, name: "Zone 21", consumption: 10120, nrw: 13.8, accounts: 495, population: 2280, status: "normal", trend: [9200, 9400, 9600, 9800, 9980, 10120] },
];

const DEFAULT_ANNUAL_TREND: AnnualTrendItem[] = [
  { year: "2017", consumption: 168420, revenue: 4218000, nrw: 32.1 },
  { year: "2018", consumption: 172840, revenue: 4445000, nrw: 30.8 },
  { year: "2019", consumption: 178920, revenue: 4602000, nrw: 29.4 },
  { year: "2020", consumption: 165380, revenue: 4224000, nrw: 31.2 },
  { year: "2021", consumption: 171240, revenue: 4398000, nrw: 29.8 },
  { year: "2022", consumption: 180560, revenue: 4702000, nrw: 28.8 },
  { year: "2023", consumption: 187240, revenue: 4891000, nrw: 28.3 },
  { year: "2024", consumption: 190120, revenue: 5042000, nrw: 28.1 },
  { year: "2025", consumption: 193748, revenue: 5249087, nrw: 28.0 },
];

const DEFAULT_CUSTOMER_CLASS: CustomerClassItem[] = [
  { name: "Residential", value: 112840, revenue: 3482000, accounts: 8240, color: "#0038A8" },
  { name: "Commercial", value: 10680, revenue: 621000, accounts: 680, color: "#0284C7" },
  { name: "Government", value: 11200, revenue: 784000, accounts: 220, color: "#6366F1" },
  { name: "Semi-Commercial", value: 4779, revenue: 298000, accounts: 860, color: "#8B5CF6" },
];

const DEFAULT_TOP_ACCOUNTS: TopAccountItem[] = [
  { id: "ACC-00023", zone: "Zone 2", class: "Government", monthly: 2840, bill: 168420, flag: "82% above gov avg — Flag for audit" },
  { id: "ACC-00487", zone: "Zone 1", class: "Commercial", monthly: 2210, bill: 132600, flag: "High-density commercial complex" },
  { id: "ACC-01094", zone: "Zone 7", class: "Commercial", monthly: 1980, bill: 118800, flag: "Consistent above-baseline trend" },
  { id: "ACC-00318", zone: "Zone 15", class: "Residential", monthly: 1740, bill: 104400, flag: "Suspected sub-metering violation" },
  { id: "ACC-00762", zone: "Zone 3", class: "Semi-Commercial", monthly: 1520, bill: 91200, flag: "Seasonal irrigation spike" },
];

const DEFAULT_KPI: DashboardKPIItem = {
  totalAccounts: 19702,
  totalConsumption: 384777,
  totalRevenue: 12768220,
  avgPerAccount: 19.5,
  nrwPct: 17.4,
  latestMonth: "December 2025",
  latestYear: 2025,
  prevMonthAccounts: 18453,
  prevMonthConsumption: 358173,
  prevMonthRevenue: 9633724,
  comparisonPeriods: [
    {
      billmonth: "1125",
      monthsAgo: 1,
      label: "November 2025",
      shortLabel: "Nov '25",
      accounts: 18453,
      consumption: 358173,
      revenue: 9633724,
      avgPerAccount: 19.4,
      accountsChangePct: 6.8,
      consumptionChangePct: 7.4,
      revenueChangePct: 32.5,
      avgPerAccountChangePct: 0.5,
    },
    {
      billmonth: "1025",
      monthsAgo: 2,
      label: "October 2025",
      shortLabel: "Oct '25",
      accounts: 18120,
      consumption: 347500,
      revenue: 9210000,
      avgPerAccount: 19.2,
      accountsChangePct: 8.7,
      consumptionChangePct: 10.7,
      revenueChangePct: 38.6,
      avgPerAccountChangePct: 1.6,
    },
    {
      billmonth: "0925",
      monthsAgo: 3,
      label: "September 2025",
      shortLabel: "Sep '25",
      accounts: 17890,
      consumption: 339200,
      revenue: 8950000,
      avgPerAccount: 19.0,
      accountsChangePct: 10.1,
      consumptionChangePct: 13.4,
      revenueChangePct: 42.7,
      avgPerAccountChangePct: 2.6,
    },
  ],
};

const DEFAULT_HEATMAP_MONTHS = ["Oct '24", "Nov '24", "Dec '24", "Jan '25", "Feb '25", "Mar '25", "Apr '25", "May '25", "Jun '25", "Jul '25", "Aug '25", "Sep '25"];

export interface ForecastDataPoint {
  month: string;
  actual?: number;
  sarima?: number;
  lstm?: number;
  prophet?: number;
  xgboost?: number;
  ensemble?: number;
  ci_low?: number;
  ci_high?: number;
}

export interface ModelMetric {
  name: string;
  rmse: string;
  mape: string;
  mae: string;
  r2: string;
  trainTestSplit: string;
  trainingSamples: number;
  testSamples: number;
  regressors: string[];
  status: string;
  note: string;
  isBest: boolean;
}

export interface SpikePrediction {
  month: string;
  zone: string;
  volume: number;
  spike: number;
  confidence: string;
  risk: ZoneStatus;
  action: string;
}

export interface FeatureImportance {
  feature: string;
  weight: number;
  description: string;
}

export interface PredictiveAnalyticsPayload {
  models: string[];
  recommendedModel: string;
  forecastData: ForecastDataPoint[];
  modelMetrics: Record<string, ModelMetric>;
  spikePredictions: SpikePrediction[];
  featureImportance: FeatureImportance[];
}

const DEFAULT_PREDICTIVE: PredictiveAnalyticsPayload = {
  models: ["Multivariate LSTM", "SARIMA", "Meta Prophet", "XGBoost Regressor", "Ensemble Model"],
  recommendedModel: "Multivariate LSTM",
  forecastData: [
    { month: "Jan '24", actual: 168240 },
    { month: "Apr '24", actual: 174480 },
    { month: "Jul '24", actual: 181920 },
    { month: "Oct '24", actual: 185640 },
    { month: "Jan '25", actual: 175480 },
    { month: "Apr '25", actual: 178420 },
    { month: "Jul '25", actual: 190340 },
    { month: "Sep '25", actual: 193748 },
    { month: "Oct '25", actual: 195200 },
    { month: "Nov '25", actual: 196800 },
    { month: "Dec '25", actual: 197020 },
    { month: "Jan '26", sarima: 198200, lstm: 201800, prophet: 199400, xgboost: 200500, ensemble: 201100, ci_low: 193200, ci_high: 210400 },
    { month: "Feb '26", sarima: 204500, lstm: 210400, prophet: 206100, xgboost: 208900, ensemble: 209800, ci_low: 199800, ci_high: 221000 },
    { month: "Mar '26", sarima: 211000, lstm: 218600, prophet: 213500, xgboost: 216200, ensemble: 217400, ci_low: 207200, ci_high: 230000 },
    { month: "Apr '26", sarima: 214200, lstm: 222800, prophet: 216800, xgboost: 220100, ensemble: 221400, ci_low: 210400, ci_high: 235200 },
    { month: "May '26", sarima: 208900, lstm: 216400, prophet: 211200, xgboost: 214000, ensemble: 215100, ci_low: 204000, ci_high: 228800 },
    { month: "Jun '26", sarima: 202100, lstm: 210800, prophet: 204900, xgboost: 208500, ensemble: 209200, ci_low: 198500, ci_high: 223100 },
  ],
  modelMetrics: {
    "Multivariate LSTM": {
      name: "Multivariate LSTM",
      rmse: "4,521 m³",
      mape: "3.24%",
      mae: "3,876 m³",
      r2: "0.962",
      trainTestSplit: "5-Fold TimeSeriesSplit (70% Train / 30% Test)",
      trainingSamples: 76,
      testSamples: 32,
      regressors: ["Billed Volume Lag (t-1)", "PAGASA Max Temp (°C)", "PAGASA Rainfall (mm)", "Active Connections"],
      status: "Rank 1 (Selected Model)",
      note: "Superior capturing of non-linear dry season demand surge (+6.8% per 2.5°C temperature rise).",
      isBest: true,
    },
    "Ensemble Model": {
      name: "Ensemble Model",
      rmse: "4,680 m³",
      mape: "3.39%",
      mae: "3,995 m³",
      r2: "0.958",
      trainTestSplit: "5-Fold TimeSeriesSplit (70% Train / 30% Test)",
      trainingSamples: 76,
      testSamples: 32,
      regressors: ["Stacked Meta-Regressor (Ridge Regression: LSTM + XGBoost + Prophet)"],
      status: "Rank 2 (Meta-Learner)",
      note: "Strong blended generalization; slightly higher computational overhead than standalone LSTM.",
      isBest: false,
    },
    "XGBoost Regressor": {
      name: "XGBoost Regressor",
      rmse: "5,230 m³",
      mape: "3.86%",
      mae: "4,410 m³",
      r2: "0.941",
      trainTestSplit: "5-Fold TimeSeriesSplit (70% Train / 30% Test)",
      trainingSamples: 76,
      testSamples: 32,
      regressors: ["Rolling Demand Lags (t-1..t-6)", "Temperature Index", "Precipitation Deficit"],
      status: "Rank 3 (Gradient Boosting)",
      note: "Effective feature interaction; slightly lower continuity across sudden seasonal inflection points.",
      isBest: false,
    },
    "SARIMA": {
      name: "SARIMA",
      rmse: "6,840 m³",
      mape: "5.12%",
      mae: "5,720 m³",
      r2: "0.898",
      trainTestSplit: "5-Fold TimeSeriesSplit (70% Train / 30% Test)",
      trainingSamples: 76,
      testSamples: 32,
      regressors: ["(1,1,1)x(1,1,1)₁₂ Seasonal Autoregressive + Exogenous Weather Covariates"],
      status: "Rank 4 (Statistical Baseline)",
      note: "Robust seasonal stability; struggles with sudden non-linear heatwave demand spikes.",
      isBest: false,
    },
    "Meta Prophet": {
      name: "Meta Prophet",
      rmse: "7,650 m³",
      mape: "5.84%",
      mae: "6,340 m³",
      r2: "0.864",
      trainTestSplit: "5-Fold TimeSeriesSplit (70% Train / 30% Test)",
      trainingSamples: 76,
      testSamples: 32,
      regressors: ["Multiplicative Seasonality", "Monthly Changepoints", "Temperature Regressor"],
      status: "Rank 5 (Decomposable Bayesian)",
      note: "Good resilience against missing values; tends to over-smooth localized peak month drawdowns.",
      isBest: false,
    },
  },
  spikePredictions: [
    { month: "February 2026", zone: "Zone 1", volume: 22480, spike: 28.4, confidence: "94.2%", risk: "critical", action: "Initiate off-peak booster pumping; alert TCWD maintenance" },
    { month: "March 2026", zone: "Zone 15", volume: 19840, spike: 33.7, confidence: "91.8%", risk: "critical", action: "Dry season early rationing protocol; reservoir buffer activation" },
    { month: "April 2026", zone: "Zone 2", volume: 24120, spike: 21.6, confidence: "88.4%", risk: "critical", action: "Pressure management at Station 2; meter audit for illegal bypass" },
    { month: "February 2026", zone: "Zone 7", volume: 17240, spike: 16.8, confidence: "85.1%", risk: "warning", action: "Monitor commercial high-draw accounts; verify night flow" },
    { month: "March 2026", zone: "Zone 9", volume: 12840, spike: 14.2, confidence: "82.6%", risk: "warning", action: "Pre-emptive valve regulation during afternoon peak" },
    { month: "April 2026", zone: "Zone 17", volume: 13480, spike: 11.4, confidence: "79.3%", risk: "warning", action: "Scheduled water tank replenishment schedule" },
    { month: "May 2026", zone: "Zone 20", volume: 14210, spike: 18.9, confidence: "90.5%", risk: "critical", action: "High elevation distribution priority; activate mobile tanker backup" },
  ],
  featureImportance: [
    { feature: "Autoregressive Lag-1 Month (consumption_lag_1m)", weight: 41.2, description: "Immediate sequential consumption inertia forming the predictive backbone (SHAP: 0.412)." },
    { feature: "PAGASA Max Surface Temperature (max_temp_c)", weight: 24.6, description: "Primary exogenous environmental driver (+6.8% demand surge per 2.5°C rise; SHAP: 0.246)." },
    { feature: "Annual Seasonal Lag-12 Months (consumption_lag_12m)", weight: 16.8, description: "Year-over-year cyclical alignment capturing fiesta and dry season annual peaks (SHAP: 0.168)." },
    { feature: "Rolling 3-Month Window Baseline (rolling_mean_3m)", weight: 9.5, description: "Quarterly baseline trend stabilizing against high-frequency metering noise (SHAP: 0.095)." },
    { feature: "PAGASA Cumulative Rainfall (rainfall_mm)", weight: 5.2, description: "Precipitation damper reducing treated water demand during monsoonal deluges (SHAP: 0.052)." },
    { feature: "Cyclical Fourier Terms (sin_cos_seasonality)", weight: 2.7, description: "Trigonometric calendar phase encoding capturing intra-year harmonics (SHAP: 0.027)." },
  ],
};

export interface FacilityScheduleBlock {
  blockId: string;
  blockLabel: string;
  tariffPeriod: string;
  tariffRatePhpPerKwh: number;
  currentHours: number;
  optimizedHours: number;
  currentCostPhp: number;
  optimizedCostPhp: number;
  savingsPct: number;
  dispatchedVolumeM3: number;
}

export interface FacilityScheduleRow {
  id: string;
  name: string;
  station: string;
  scheduleBadge?: string;
  type: 'Spring (Gravity)' | 'Deep Well (Submersible)';
  capacityM3PerDay: number;
  energyKwhPerM3: number;
  blocks: FacilityScheduleBlock[];
  totalCurrentCostPhp: number;
  totalOptimizedCostPhp: number;
  totalSavingsPhp: number;
}

export interface MCDAZoneRow {
  rank: number;
  zone: string;
  topsisScore: number;
  priorityLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  nrwPct: number;
  deficitM3: number;
  populationDensity: number;
  pipeAgeYears: number;
  revenueLossPhp: number;
  rationedHours: number;
  recommendedAction: string;
  estimatedRecoveryM3: number;
  tankerPriority: number;
}

export interface FPGrowthRule {
  ruleId: string;
  antecedents: string[];
  consequents: string[];
  support: string;
  confidence: string;
  lift: string;
  insight: string;
}

export interface TariffBlock {
  blockId: string;
  blockName: string;
  timeRange: string;
  ratePhpPerKwh: number;
  classification: 'Off-Peak' | 'Standard' | 'Peak';
  strategyDirective: string;
}

export interface PrescriptiveOptimizationPayload {
  lpProblemSummary: {
    objectiveFunction: string;
    solverEngine: string;
    iterationCount: number;
    solveTimeSeconds: number;
    status: 'OPTIMAL' | 'INFEASIBLE';
    baselineMonthlyCostPhp: number;
    optimizedMonthlyCostPhp: number;
    monthlySavingsPhp: number;
    savingsPercentage: number;
    peakTariffKwhShaved: number;
    hydraulicReliabilityPct: number;
  };
  tariffs: TariffBlock[];
  facilities: FacilityScheduleRow[];
  mcdaPrioritization: MCDAZoneRow[];
  fpGrowthRules?: FPGrowthRule[];
  aiRecommendations?: AIRecommendation[];
}

const DEFAULT_PRESCRIPTIVE: PrescriptiveOptimizationPayload = {
  lpProblemSummary: {
    objectiveFunction: 'Minimize C_total = Σ Σ (EnergyCost_s,t + Maint_s) · X_s,t',
    solverEngine: 'COIN-OR Branch & Cut (CBC) / PuLP LP Engine',
    iterationCount: 48,
    solveTimeSeconds: 0.084,
    status: 'OPTIMAL',
    baselineMonthlyCostPhp: 672000,
    optimizedMonthlyCostPhp: 606630,
    monthlySavingsPhp: 65370,
    savingsPercentage: 9.73,
    peakTariffKwhShaved: 9616,
    hydraulicReliabilityPct: 99.4,
  },
  tariffs: [
    { blockId: 'B1', blockName: 'Night Off-Peak', timeRange: '22:00 – 06:00 (8h)', ratePhpPerKwh: 6.20, classification: 'Off-Peak', strategyDirective: 'Maximize pumping into elevated storage reservoirs at lowest electricity tariff.' },
    { blockId: 'B2', blockName: 'Morning Standard', timeRange: '06:00 – 12:00 (6h)', ratePhpPerKwh: 8.50, classification: 'Standard', strategyDirective: 'Operate gravity springs at 100% capacity; modulate booster pumps according to real-time DMA pressure.' },
    { blockId: 'B3', blockName: 'Afternoon Standard', timeRange: '12:00 – 18:00 (6h)', ratePhpPerKwh: 8.50, classification: 'Standard', strategyDirective: 'Sustain distribution flow; prepare elevated reservoirs for evening peak demand.' },
    { blockId: 'B4', blockName: 'Evening Peak Tariff', timeRange: '18:00 – 22:00 (4h)', ratePhpPerKwh: 11.80, classification: 'Peak', strategyDirective: 'Peak shaving: Throttle high-kWh deep wells; supply predominantly via gravity springs and pre-filled storage.' }
  ],
  facilities: [
    {
      id: "PMP-06",
      name: "San Antonio no. 2 Pumping Station (Brgy. San Antonio)",
      station: "San Antonio no. 2",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: 'Deep Well (Submersible)',
      capacityM3PerDay: 3746.97,
      energyKwhPerM3: 0.39,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 17000, optimizedCostPhp: 42501, savingsPct: -150.0, dispatchedVolumeM3: 586 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 69921, optimizedCostPhp: 64095, savingsPct: 8.3, dispatchedVolumeM3: 644 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 69921, optimizedCostPhp: 64095, savingsPct: 8.3, dispatchedVolumeM3: 644 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 32356, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 189198,
      totalOptimizedCostPhp: 170691,
      totalSavingsPhp: 18507
    },
    {
      id: "PMP-05",
      name: "San Antonio no. 1 Pumping Station (Brgy. San Antonio)",
      station: "San Antonio no. 1",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: 'Deep Well (Submersible)',
      capacityM3PerDay: 2838.0,
      energyKwhPerM3: 0.39,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 11910, optimizedCostPhp: 29774, savingsPct: -150.0, dispatchedVolumeM3: 410 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 48983, optimizedCostPhp: 44901, savingsPct: 8.3, dispatchedVolumeM3: 451 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 48983, optimizedCostPhp: 44901, savingsPct: 8.3, dispatchedVolumeM3: 451 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 22667, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 132543,
      totalOptimizedCostPhp: 119576,
      totalSavingsPhp: 12967
    },
    {
      id: "PMP-02",
      name: "Karangahan Pumping Station (Karangahan Blvd.)",
      station: "Karangahan",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: 'Deep Well (Submersible)',
      capacityM3PerDay: 2470.67,
      energyKwhPerM3: 0.39,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 13447, optimizedCostPhp: 33619, savingsPct: -150.0, dispatchedVolumeM3: 463 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 55308, optimizedCostPhp: 50699, savingsPct: 8.3, dispatchedVolumeM3: 510 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 55308, optimizedCostPhp: 50699, savingsPct: 8.3, dispatchedVolumeM3: 510 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 25594, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 149657,
      totalOptimizedCostPhp: 135017,
      totalSavingsPhp: 14640
    },
    {
      id: "PMP-01",
      name: "Bongabong Pumping Station (Brgy. Bongabong)",
      station: "Bongabong",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: 'Deep Well (Submersible)',
      capacityM3PerDay: 1599.83,
      energyKwhPerM3: 0.41,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 6798, optimizedCostPhp: 16995, savingsPct: -150.0, dispatchedVolumeM3: 223 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 27959, optimizedCostPhp: 25629, savingsPct: 8.3, dispatchedVolumeM3: 245 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 27959, optimizedCostPhp: 25629, savingsPct: 8.3, dispatchedVolumeM3: 245 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 12938, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 75654,
      totalOptimizedCostPhp: 68253,
      totalSavingsPhp: 7401
    },
    {
      id: "PMP-07",
      name: "San Antonio no. 3 Pumping Station (Brgy. San Antonio)",
      station: "San Antonio no. 3",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: 'Deep Well (Submersible)',
      capacityM3PerDay: 1129.7,
      energyKwhPerM3: 0.39,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 4239, optimizedCostPhp: 10598, savingsPct: -150.0, dispatchedVolumeM3: 146 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 17436, optimizedCostPhp: 15983, savingsPct: 8.3, dispatchedVolumeM3: 161 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 17436, optimizedCostPhp: 15983, savingsPct: 8.3, dispatchedVolumeM3: 161 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 8068, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 47179,
      totalOptimizedCostPhp: 42564,
      totalSavingsPhp: 4615
    },
    {
      id: "PMP-03",
      name: "Pinagbobong Pumping Station (Brgy. Pinagbobong)",
      station: "Pinagbobong",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: 'Deep Well (Submersible)',
      capacityM3PerDay: 773.8,
      energyKwhPerM3: 0.42,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 3758, optimizedCostPhp: 9394, savingsPct: -150.0, dispatchedVolumeM3: 120 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 15455, optimizedCostPhp: 14167, savingsPct: 8.3, dispatchedVolumeM3: 132 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 15455, optimizedCostPhp: 14167, savingsPct: 8.3, dispatchedVolumeM3: 132 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 7152, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 41820,
      totalOptimizedCostPhp: 37728,
      totalSavingsPhp: 4092
    },
    {
      id: "PMP-09",
      name: "San Vicente Pumping Station (Brgy. San Vicente)",
      station: "San Vicente",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: 'Deep Well (Submersible)',
      capacityM3PerDay: 609.83,
      energyKwhPerM3: 0.4,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 2467, optimizedCostPhp: 6168, savingsPct: -150.0, dispatchedVolumeM3: 83 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 10147, optimizedCostPhp: 9301, savingsPct: 8.3, dispatchedVolumeM3: 91 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 10147, optimizedCostPhp: 9301, savingsPct: 8.3, dispatchedVolumeM3: 91 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 4695, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 27456,
      totalOptimizedCostPhp: 24770,
      totalSavingsPhp: 2686
    },
    {
      id: "PMP-08",
      name: "San Carlos Pumping Station (Brgy. San Carlos)",
      station: "San Carlos",
      scheduleBadge: "4:00 AM – 12:00 NN · Mon–Sat (Sun Off · 8h/d)",
      type: 'Deep Well (Submersible)',
      capacityM3PerDay: 330.0,
      energyKwhPerM3: 0.44,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 3.5, currentCostPhp: 1661, optimizedCostPhp: 2907, savingsPct: -75.0, dispatchedVolumeM3: 41 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 4.5, currentCostPhp: 6832, optimizedCostPhp: 5124, savingsPct: 25.0, dispatchedVolumeM3: 53 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 0.0, optimizedHours: 0.0, currentCostPhp: 0, optimizedCostPhp: 0, savingsPct: 0.0, dispatchedVolumeM3: 0 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 0.0, optimizedHours: 0.0, currentCostPhp: 0, optimizedCostPhp: 0, savingsPct: 0.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 8493,
      totalOptimizedCostPhp: 8031,
      totalSavingsPhp: 462
    },
  ],
  mcdaPrioritization: [
    { rank: 1, zone: 'Zone 2 (DMA 02)', topsisScore: 0.8420, priorityLevel: 'CRITICAL', nrwPct: 27.0, deficitM3: 4120, populationDensity: 5280, pipeAgeYears: 32, revenueLossPhp: 248000, rationedHours: 8, recommendedAction: 'Immediate pipe replacement & active sector pressure step-down (PRV-02)', estimatedRecoveryM3: 2678, tankerPriority: 1 },
    { rank: 2, zone: 'Zone 1 (DMA 01)', topsisScore: 0.7810, priorityLevel: 'CRITICAL', nrwPct: 24.2, deficitM3: 3840, populationDensity: 4120, pipeAgeYears: 28, revenueLossPhp: 184000, rationedHours: 10, recommendedAction: 'Pre-charge elevated booster storage & throttle commercial valves', estimatedRecoveryM3: 2496, tankerPriority: 2 },
    { rank: 3, zone: 'Zone 15 (DMA 15)', topsisScore: 0.6890, priorityLevel: 'HIGH', nrwPct: 22.3, deficitM3: 3280, populationDensity: 3360, pipeAgeYears: 30, revenueLossPhp: 196000, rationedHours: 12, recommendedAction: 'DMA flow acoustic leak sweep & auxiliary well pre-commissioning', estimatedRecoveryM3: 2132, tankerPriority: 3 },
    { rank: 4, zone: 'Zone 7 (DMA 07)', topsisScore: 0.5420, priorityLevel: 'HIGH', nrwPct: 19.8, deficitM3: 2640, populationDensity: 3720, pipeAgeYears: 26, revenueLossPhp: 142000, rationedHours: 14, recommendedAction: 'Acoustic leak sweep & valve packing replacement', estimatedRecoveryM3: 1716, tankerPriority: 4 },
    { rank: 5, zone: 'Zone 20 (DMA 20)', topsisScore: 0.4180, priorityLevel: 'MEDIUM', nrwPct: 20.4, deficitM3: 2180, populationDensity: 2540, pipeAgeYears: 24, revenueLossPhp: 115000, rationedHours: 16, recommendedAction: 'Routine preventative maintenance & AMR meter calibration', estimatedRecoveryM3: 1417, tankerPriority: 5 },
    { rank: 6, zone: 'Zone 3 (DMA 03)', topsisScore: 0.2640, priorityLevel: 'LOW', nrwPct: 18.4, deficitM3: 1420, populationDensity: 3140, pipeAgeYears: 22, revenueLossPhp: 84000, rationedHours: 24, recommendedAction: 'Normal baseline 24-hour continuous supply maintained', estimatedRecoveryM3: 923, tankerPriority: 6 },
  ],
  fpGrowthRules: [
    {
      ruleId: 'FP-01',
      antecedents: ['Heat Index > 38°C', 'Peak Midday Hour (12:00-14:00)'],
      consequents: ['Demand Spike > +25%', 'Karangahan Pumping Station Suction Pressure Drop'],
      support: '42.0%',
      confidence: '88.0%',
      lift: '2.10x',
      insight: 'Elevated ambient heat index during peak midday hours reliably triggers suction pressure drops at Karangahan Pumping Station (PMP-02) due to concurrent commercial air conditioning and domestic showering.'
    },
    { ruleId: 'FP-02', antecedents: ['Rainfall > 80 mm / 24h', 'Amihan Monsoon Season'], consequents: ['Raw Water Turbidity Spike', 'Unbilled Storm Infiltration NRW'], support: '35.0%', confidence: '82.0%', lift: '2.34x', insight: 'Intense tropical rainfall correlates with main pipeline storm infiltration in low-elevation sector 15-C, causing backflow pressure and billing variance.' },
    { ruleId: 'FP-03', antecedents: ['Minimum Night Flow > 180%', 'Off-Peak Tariff Window (01:00-04:00)'], consequents: ['Hidden Trunk Line Burst', 'Zone NRW > 25%'], support: '28.0%', confidence: '79.0%', lift: '2.82x', insight: 'Excessive night flow between 01:00 and 04:00 reliably flags undetected underground transmission ruptures along Zone 2 and Zone 15 distribution mains.' },
    { ruleId: 'FP-04', antecedents: ['Pump Efficiency < 75%', 'Operating Hours > 22h / day'], consequents: ['Specific Energy > 0.55 kWh/m³', 'Motor Thermodynamic Overheating'], support: '24.0%', confidence: '74.0%', lift: '1.95x', insight: 'Continuous unoptimized pumping beyond allowable thermal duty cycles leads to accelerated thermodynamic degradation and elevated power tariffs.' }
  ]
};

const DEFAULT_AI_RECOMMENDATIONS: AIRecommendation[] = [
  {
    id: 'DIR-01',
    title: 'Zone 02 Sector Pressure Step-Down & Urgent Leak Isolation',
    description: 'Telemetry detects Zone 02 is a critical non-revenue water hotspot at 27.0% NRW (10,100 m³ monthly physical loss). Deploy acoustic leak sweep crews along Panal and Sto. Cristo distribution mains, and step-down PRV-02 night pressure to 2.4 bar.',
    priorityLevel: 'CRITICAL',
    category: 'NRW_REDUCTION',
    targetAsset: 'Zone 02 (DMA 02)',
    estimatedImpact: 'Recover ~2,680 m³/mo billed volume',
  },
  {
    id: 'DIR-02',
    title: 'Dry-Season Surface Spring Depletion & Tanker Staging Directive',
    description: 'Ensemble models forecast a peak gross supply deficit of 113,387 m³ in February 2026 as Basagan, San Isidro, and Nagsipit gravity springs decline. Pre-fill elevated reservoirs before 06:00 and stage rotational mobile water tankers for high-elevation Zone 15 and Zone 01.',
    priorityLevel: 'WARNING',
    category: 'DRY_SEASON_MITIGATION',
    targetAsset: 'Basagan, San Isidro & Nagsipit Gravity Intakes',
    estimatedImpact: 'Buffer 113,387 m³ peak dry-season supply gap',
  },
  {
    id: 'DIR-03',
    title: 'Time-of-Use Off-Peak Pumping Dispatch Reconfiguration',
    description: 'By shifting primary base-load runtimes of PMP-06 (San Antonio no. 2) and PMP-02 (Karangahan) out of Evening Peak (18:00–22:00 @ ₱11.80/kWh) into Night Off-Peak (22:00–06:00 @ ₱6.20/kWh), TCWD saves ₱65,370/month (-9.73%) in ALECO power costs at 99.4% reliability.',
    priorityLevel: 'OPTIMIZATION',
    category: 'PUMP_OPTIMIZATION',
    targetAsset: 'PMP-06 (San Antonio 2) & PMP-02 (Karangahan)',
    estimatedImpact: 'Save ₱65,370/mo (-9.73%) electricity cost',
  },
];

const DEFAULT_RESERVOIRS: DistributionReservoirItem[] = [
  {
    id: "RES-01",
    name: "San Vicente Elevated Reservoir",
    sector: "Sector 1 (Central Poblacion & Lowland Grid)",
    capacityM3: 2500,
    currentM3: 2400,
    levelPct: 96,
    pressureHeadPsi: 32.8,
    drawdownHours: 9.0,
    status: "OPTIMAL BUFFER",
    color: "#0038A8",
    dailyInflowM3: 8214,
    dailyDemandM3: 6398,
    connectedSources: ["SPR-01", "PMP-05", "PMP-06", "PMP-07", "PMP-09"],
    servedZones: ["Zone 01", "Zone 04", "Zone 05", "Zone 08", "Zone 09", "Zone 11", "Zone 12", "Zone 13"],
  },
  {
    id: "RES-02",
    name: "Sector 2 Ground Balancing Tank",
    sector: "Sector 2 (Karangahan & Commercial Grid)",
    capacityM3: 3800,
    currentM3: 2414,
    levelPct: 64,
    pressureHeadPsi: 26.9,
    drawdownHours: 9.9,
    status: "DRAWDOWN WARNING",
    color: "#10B981",
    dailyInflowM3: 3896,
    dailyDemandM3: 5841,
    connectedSources: ["PMP-01", "PMP-02", "PMP-03", "PMP-08"],
    servedZones: ["Zone 02", "Zone 03", "Zone 06", "Zone 07", "Zone 10", "Zone 14", "Zone 16"],
  },
  {
    id: "RES-03",
    name: "Upland Mountain Break-Pressure Tank",
    sector: "Sector 3 (High-Elevation Gravity Inflow)",
    capacityM3: 1200,
    currentM3: 706,
    levelPct: 59,
    pressureHeadPsi: 18.4,
    drawdownHours: 5.2,
    status: "DRAWDOWN WARNING",
    color: "#F59E0B",
    dailyInflowM3: 2208,
    dailyDemandM3: 3263,
    connectedSources: ["SPR-02", "SPR-03"],
    servedZones: ["Zone 15", "Zone 17", "Zone 18", "Zone 19", "Zone 20", "Zone 21"],
  },
];

const DEFAULT_ALERTS: OperationalAlertItem[] = [
  { id: 1, severity: 'critical', title: 'Zone 2 NRW exceeds 26.8% — Isolation Forest Confirmed', detail: 'Detected physical loss gap of 13,683 m³. High loss volume correlates with pressure drop along transmission mains.', zone: 'Zone 2', timestamp: 'Live SCADA · 08:42', algorithm: 'Isolation Forest', category: 'nrw', status: 'active', metricValue: 26.8, threshold: 20 },
  { id: 2, severity: 'critical', title: 'Zone 1 NRW outlier at 24.2% (6,258 m³ loss)', detail: 'Exceeds LWUA 20% regulatory threshold by 4.2%. Recommend active acoustic leak detection sweep.', zone: 'Zone 1', timestamp: 'Live Telemetry · 09:15', algorithm: 'Threshold Monitor', category: 'nrw', status: 'active', metricValue: 24.2, threshold: 20 },
  { id: 3, severity: 'warning', title: 'Zone 15 anomalous night-flow — min flow elevated (NRW 22.3%)', detail: 'Minimum Night Flow (MNF) analysis indicates possible hidden distribution main burst or commercial bypass.', zone: 'Zone 15', timestamp: 'Night Telemetry · 02:14', algorithm: 'K-Means Clustering', category: 'nrw', status: 'active', metricValue: 22.3, threshold: 20 },
  { id: 4, severity: 'warning', title: 'Zone 20 3-month upward loss trajectory detected (20.4%)', detail: 'Quarterly sequential drift detected by SARIMA residuals. Likely aging customer meters or service line pinholes.', zone: 'Zone 20', timestamp: 'Batch Model · 10:22', algorithm: 'SARIMA Residuals', category: 'nrw', status: 'active', metricValue: 20.4, threshold: 20 },
  { id: 5, severity: 'critical', title: 'Dry Season Surface Spring Deficit — Forecasted 74,467 m³ Gap (Feb–Apr 2026)', detail: 'Multivariate LSTM predicts seasonal spring discharge drop to 30% nominal yield while ambient temperatures surge to 34°C. Early rationing protocol advised.', zone: 'Zone 01 & Zone 15', timestamp: 'Forecasting Cycle · 14:18', algorithm: 'Multivariate LSTM', category: 'shortage', status: 'active' },
  { id: 6, severity: 'warning', title: 'Upland Mountain Sector Buffer Depletion Warning (Zone 17 & Zone 20)', detail: 'Break-pressure storage tank (RES-03) drawdown buffer forecasted below 6 hours during peak afternoon consumption.', zone: 'Zone 17, 20', timestamp: 'Hydraulic Model · 11:30', algorithm: 'Prophet Additive', category: 'shortage', status: 'active' },
  { id: 7, severity: 'warning', title: 'Karangahan (PMP-02) high duty cycle — 677 operating hours logged', detail: 'Heavy duty run hours (22.6 hrs/day average). Pre-emptive impeller vibration inspection and oil change recommended.', zone: 'PMP-02 Asset', timestamp: 'IoT Diagnostic · 16:44', algorithm: 'IoT SCADA Telemetry', category: 'pump', status: 'active' },
  { id: 8, severity: 'info', title: 'PMP-06 & PMP-05 Peak Tariff Shifting Opportunity (₱246,000/mo savings)', detail: 'MILP optimizer recommends shifting evening peak block (18:00–22:00 @ ₱11.80/kWh) runtimes into night off-peak tariff window (22:00–06:00 @ ₱6.20/kWh).', zone: 'All Pumping Assets', timestamp: 'MILP Dispatch · 06:00', algorithm: 'MILP Solver', category: 'pump', status: 'active' },
  { id: 9, severity: 'info', title: 'LWUA Regulatory Audit Status: System NRW at 17.3% (Below 20.0% Ceiling)', detail: 'Total system production of 378,557 m³ reconciled with 304,674 m³ billed volume. Compliance maintained.', zone: 'TCWD Network', timestamp: 'Audit Cycle · 09:00', algorithm: 'LWUA Compliance Rule', category: 'info', status: 'active' },
];

export interface DashboardContextValue {
  kpi: DashboardKPIItem;
  zones: ZoneItem[];
  top10Zones: ZoneItem[];
  annualTrend: AnnualTrendItem[];
  supplyDemand: SupplyDemandItem[];
  customerClasses: CustomerClassItem[];
  topAccounts: TopAccountItem[];
  monthlyNrw: MonthlyNrwItem[];
  heatmapData: HeatmapItem[];
  heatmapMonths: string[];
  heatmapByClass?: Record<string, HeatmapItem[]>;
  predictive: PredictiveAnalyticsPayload;
  prescriptive: PrescriptiveOptimizationPayload;
  reservoirs: DistributionReservoirItem[];
  alerts: OperationalAlertItem[];
  isLive: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  lastUpdated: Date | null;
  aiRecommendations: AIRecommendation[];
  aiProvider: string;
  aiLoading: boolean;
  refreshAiRecommendations: (force?: boolean) => Promise<void>;
}

const DEFAULT_DASHBOARD_FALLBACK: DashboardContextValue = {
  kpi: DEFAULT_KPI,
  zones: DEFAULT_ZONES,
  top10Zones: DEFAULT_ZONES.slice(0, 10),
  annualTrend: DEFAULT_ANNUAL_TREND,
  supplyDemand: [],
  customerClasses: DEFAULT_CUSTOMER_CLASS,
  topAccounts: DEFAULT_TOP_ACCOUNTS,
  monthlyNrw: [],
  heatmapData: [],
  heatmapMonths: DEFAULT_HEATMAP_MONTHS,
  heatmapByClass: {},
  predictive: DEFAULT_PREDICTIVE,
  prescriptive: DEFAULT_PRESCRIPTIVE,
  reservoirs: DEFAULT_RESERVOIRS,
  alerts: DEFAULT_ALERTS,
  isLive: false,
  loading: false,
  error: null,
  refresh: async () => { },
  lastUpdated: null,
  aiRecommendations: DEFAULT_AI_RECOMMENDATIONS,
  aiProvider: 'AquaStat Decision Engine',
  aiLoading: false,
  refreshAiRecommendations: async () => { },
};

const DashboardContext = createContext<DashboardContextValue>(DEFAULT_DASHBOARD_FALLBACK);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [kpi, setKpi] = useState<DashboardKPIItem>(DEFAULT_KPI);
  const [zones, setZones] = useState<ZoneItem[]>(DEFAULT_ZONES);
  const [annualTrend, setAnnualTrend] = useState<AnnualTrendItem[]>(DEFAULT_ANNUAL_TREND);
  const [supplyDemand, setSupplyDemand] = useState<SupplyDemandItem[]>([]);
  const [customerClasses, setCustomerClasses] = useState<CustomerClassItem[]>(DEFAULT_CUSTOMER_CLASS);
  const [topAccounts, setTopAccounts] = useState<TopAccountItem[]>(DEFAULT_TOP_ACCOUNTS);
  const [monthlyNrw, setMonthlyNrw] = useState<MonthlyNrwItem[]>([]);
  const [heatmapMonths, setHeatmapMonths] = useState<string[]>(DEFAULT_HEATMAP_MONTHS);
  const [heatmapData, setHeatmapData] = useState<HeatmapItem[]>([]);
  const [heatmapByClass, setHeatmapByClass] = useState<Record<string, HeatmapItem[]>>({});
  const [predictive, setPredictive] = useState<PredictiveAnalyticsPayload>(DEFAULT_PREDICTIVE);
  const [prescriptive, setPrescriptive] = useState<PrescriptiveOptimizationPayload>(DEFAULT_PRESCRIPTIVE);
  const [reservoirs, setReservoirs] = useState<DistributionReservoirItem[]>(DEFAULT_RESERVOIRS);
  const [alerts, setAlerts] = useState<OperationalAlertItem[]>(DEFAULT_ALERTS);

  const [aiRecommendations, setAiRecommendations] = useState<AIRecommendation[]>(DEFAULT_AI_RECOMMENDATIONS);
  const [aiProvider, setAiProvider] = useState<string>('AquaStat AI Engine');
  const [aiLoading, setAiLoading] = useState<boolean>(false);

  const [isLive, setIsLive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchDashboardData = useCallback(async (force = false) => {
    try {
      setLoading(true);
      setError(null);
      const url = force ? "/api/v1/dashboard?refresh=true" : "/api/v1/dashboard";
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to fetch dashboard data (HTTP ${res.status})`);
      }
      const json = await res.json();
      if (json.success && json.data) {
        const data = json.data;
        if (data.kpi) setKpi(data.kpi);
        if (data.zones && data.zones.length > 0) setZones(data.zones);
        if (data.annualTrend && data.annualTrend.length > 0) setAnnualTrend(data.annualTrend);
        if (data.supplyDemand && data.supplyDemand.length > 0) setSupplyDemand(data.supplyDemand);
        if (data.customerClasses && data.customerClasses.length > 0) setCustomerClasses(data.customerClasses);
        if (data.topAccounts && data.topAccounts.length > 0) setTopAccounts(data.topAccounts);
        if (data.monthlyNrw && data.monthlyNrw.length > 0) setMonthlyNrw(data.monthlyNrw);
        if (data.predictive) setPredictive(data.predictive);
        if (data.prescriptive) setPrescriptive(data.prescriptive);
        if (data.reservoirs && data.reservoirs.length > 0) setReservoirs(data.reservoirs);
        if (data.alerts && data.alerts.length > 0) setAlerts(data.alerts);
        if (data.heatmap) {
          if (data.heatmap.months && data.heatmap.months.length > 0) setHeatmapMonths(data.heatmap.months);
          if (data.heatmap.data && data.heatmap.data.length > 0) setHeatmapData(data.heatmap.data);
          if (data.heatmap.byClass) setHeatmapByClass(data.heatmap.byClass);
        }
        setIsLive(true);
        setLastUpdated(new Date());
        if (force) {
          toast.success("Live data refreshed from Supabase!", {
            description: `Loaded ${data.zones?.length ?? 0} zones · Latest: ${data.kpi?.latestMonth ?? "Dec 2025"}`,
          });
        }
      }
    } catch (err) {
      console.warn("[DashboardContext] Using local data fallback:", err);
      setError(err instanceof Error ? err.message : "Failed to load data");
      if (force) {
        toast.error("Could not sync with Supabase", {
          description: "Using offline cached data.",
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAiRecommendations = useCallback(async (force = false) => {
    try {
      setAiLoading(true);
      const url = force ? "/api/v1/intelligence/ai-recommendations?refresh=true" : "/api/v1/intelligence/ai-recommendations";
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          if (json.data.recommendations && json.data.recommendations.length > 0) {
            setAiRecommendations(json.data.recommendations);
          }
          if (json.data.provider) {
            setAiProvider(json.data.provider);
          }
          if (force) {
            toast.success("AI Directives regenerated!", {
              description: `Generated via ${json.data.provider || "AquaStat AI"}`,
            });
          }
        }
      } else if (force) {
        toast.error("Could not regenerate AI directives", {
          description: `Server responded with HTTP ${res.status}.`,
        });
      }
    } catch (err) {
      console.warn("[DashboardContext] Failed to load AI recommendations:", err);
      if (force) {
        toast.error("Could not reach AquaStat AI service", {
          description: "Check your connection and try again.",
        });
      }
    } finally {
      setAiLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData(false);
    fetchAiRecommendations(false);
  }, [fetchDashboardData, fetchAiRecommendations]);

  const top10Zones = [...zones].sort((a, b) => b.consumption - a.consumption).slice(0, 10);

  // Fallback heatmap data if not loaded from API
  const effectiveHeatmapData = heatmapData.length > 0 ? heatmapData : zones.map(z => ({
    zone: `Zone ${String(z.id).padStart(2, "0")}`,
    values: heatmapMonths.map((_, i) => Math.round(z.consumption * (0.82 + (i / heatmapMonths.length) * 0.2 + (Math.sin(i * 0.5) * 0.05)))),
  }));

  const value: DashboardContextValue = {
    kpi,
    zones,
    top10Zones,
    annualTrend,
    supplyDemand,
    customerClasses,
    topAccounts,
    monthlyNrw,
    heatmapData: effectiveHeatmapData,
    heatmapMonths,
    heatmapByClass,
    predictive,
    prescriptive,
    reservoirs,
    alerts,
    isLive,
    loading,
    error,
    refresh: async () => {
      await Promise.all([fetchDashboardData(true), fetchAiRecommendations(true)]);
    },
    lastUpdated,
    aiRecommendations,
    aiProvider,
    aiLoading,
    refreshAiRecommendations: (force = true) => fetchAiRecommendations(force),
  };

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  return ctx || DEFAULT_DASHBOARD_FALLBACK;
}
