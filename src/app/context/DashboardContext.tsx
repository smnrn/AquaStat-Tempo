/**
 * @file src/app/context/DashboardContext.tsx
 * @description Global context providing 100% live Supabase PostgreSQL telemetry
 * and Google Gemini AI intelligence for the TCWD AquaStat Decision Support System.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { toast } from "sonner";

export interface AIRecommendation {
  id: string;
  title: string;
  description: string;
  priorityLevel: "CRITICAL" | "WARNING" | "OPTIMIZATION";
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
  status:
    | "OPTIMAL BUFFER"
    | "PRE-FILLED FOR PEAK"
    | "MODERATE LEVEL"
    | "DRAWDOWN WARNING"
    | "CRITICAL DEFICIT";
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
  type: "Spring (Gravity)" | "Deep Well (Submersible)";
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
  priorityLevel: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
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
  classification: "Off-Peak" | "Standard" | "Peak";
  strategyDirective: string;
}

export interface PrescriptiveOptimizationPayload {
  lpProblemSummary: {
    objectiveFunction: string;
    solverEngine: string;
    iterationCount: number;
    solveTimeSeconds: number;
    status: "OPTIMAL" | "INFEASIBLE";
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

const EMPTY_KPI: DashboardKPIItem = {
  totalAccounts: 0,
  totalConsumption: 0,
  totalRevenue: 0,
  avgPerAccount: 0,
  nrwPct: 0,
  latestMonth: "",
  latestYear: new Date().getFullYear(),
  prevMonthAccounts: 0,
  prevMonthConsumption: 0,
  prevMonthRevenue: 0,
  comparisonPeriods: [],
};

const EMPTY_PREDICTIVE: PredictiveAnalyticsPayload = {
  models: ["Multivariate LSTM", "SARIMA", "Meta Prophet", "XGBoost Regressor", "Ensemble Model"],
  recommendedModel: "Multivariate LSTM",
  forecastData: [],
  modelMetrics: {},
  spikePredictions: [],
  featureImportance: [],
};

const EMPTY_PRESCRIPTIVE: PrescriptiveOptimizationPayload = {
  lpProblemSummary: {
    objectiveFunction: "Minimize C_total = Σ Σ (EnergyCost_s,t + Maint_s) · X_s,t",
    solverEngine: "COIN-OR Branch & Cut (CBC) / PuLP LP Engine",
    iterationCount: 0,
    solveTimeSeconds: 0,
    status: "OPTIMAL",
    baselineMonthlyCostPhp: 0,
    optimizedMonthlyCostPhp: 0,
    monthlySavingsPhp: 0,
    savingsPercentage: 0,
    peakTariffKwhShaved: 0,
    hydraulicReliabilityPct: 99.4,
  },
  tariffs: [],
  facilities: [],
  mcdaPrioritization: [],
  fpGrowthRules: [],
};

const EMPTY_CONTEXT: DashboardContextValue = {
  kpi: EMPTY_KPI,
  zones: [],
  top10Zones: [],
  annualTrend: [],
  supplyDemand: [],
  customerClasses: [],
  topAccounts: [],
  monthlyNrw: [],
  heatmapData: [],
  heatmapMonths: [],
  heatmapByClass: {},
  predictive: EMPTY_PREDICTIVE,
  prescriptive: EMPTY_PRESCRIPTIVE,
  reservoirs: [],
  alerts: [],
  isLive: false,
  loading: true,
  error: null,
  refresh: async () => {},
  lastUpdated: null,
  aiRecommendations: [],
  aiProvider: "Google Gemini AI",
  aiLoading: true,
  refreshAiRecommendations: async () => {},
};

const SUPABASE_CACHE_KEY = "aquastat_supabase_live_v2";

function readCachedSupabasePayload(): any | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SUPABASE_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const DashboardContext = createContext<DashboardContextValue>(EMPTY_CONTEXT);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const cached = readCachedSupabasePayload();

  const [kpi, setKpi] = useState<DashboardKPIItem>(cached?.kpi || EMPTY_KPI);
  const [zones, setZones] = useState<ZoneItem[]>(cached?.zones || []);
  const [annualTrend, setAnnualTrend] = useState<AnnualTrendItem[]>(cached?.annualTrend || []);
  const [supplyDemand, setSupplyDemand] = useState<SupplyDemandItem[]>(cached?.supplyDemand || []);
  const [customerClasses, setCustomerClasses] = useState<CustomerClassItem[]>(
    cached?.customerClasses || []
  );
  const [topAccounts, setTopAccounts] = useState<TopAccountItem[]>(cached?.topAccounts || []);
  const [monthlyNrw, setMonthlyNrw] = useState<MonthlyNrwItem[]>(cached?.monthlyNrw || []);
  const [heatmapMonths, setHeatmapMonths] = useState<string[]>(cached?.heatmap?.months || []);
  const [heatmapData, setHeatmapData] = useState<HeatmapItem[]>(cached?.heatmap?.data || []);
  const [heatmapByClass, setHeatmapByClass] = useState<Record<string, HeatmapItem[]>>(
    cached?.heatmap?.byClass || {}
  );
  const [predictive, setPredictive] = useState<PredictiveAnalyticsPayload>(
    cached?.predictive || EMPTY_PREDICTIVE
  );
  const [prescriptive, setPrescriptive] = useState<PrescriptiveOptimizationPayload>(
    cached?.prescriptive || EMPTY_PRESCRIPTIVE
  );
  const [reservoirs, setReservoirs] = useState<DistributionReservoirItem[]>(
    cached?.reservoirs || []
  );
  const [alerts, setAlerts] = useState<OperationalAlertItem[]>(cached?.alerts || []);

  const [aiRecommendations, setAiRecommendations] = useState<AIRecommendation[]>([]);
  const [aiProvider, setAiProvider] = useState<string>("Google Gemini AI");
  const [aiLoading, setAiLoading] = useState<boolean>(true);

  const [isLive, setIsLive] = useState(Boolean(cached));
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchDashboardData = useCallback(async (force = false) => {
    try {
      setLoading(true);
      setError(null);
      const url = force ? "/api/v1/dashboard?refresh=true" : "/api/v1/dashboard";
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to fetch Supabase dashboard data (HTTP ${res.status})`);
      }
      const json = await res.json();
      if (json.success && json.data) {
        const data = json.data;
        if (data.kpi) setKpi(data.kpi);
        if (Array.isArray(data.zones)) setZones(data.zones);
        if (Array.isArray(data.annualTrend)) setAnnualTrend(data.annualTrend);
        if (Array.isArray(data.supplyDemand)) setSupplyDemand(data.supplyDemand);
        if (Array.isArray(data.customerClasses)) setCustomerClasses(data.customerClasses);
        if (Array.isArray(data.topAccounts)) setTopAccounts(data.topAccounts);
        if (Array.isArray(data.monthlyNrw)) setMonthlyNrw(data.monthlyNrw);
        if (data.predictive) setPredictive(data.predictive);
        if (data.prescriptive) setPrescriptive(data.prescriptive);
        if (Array.isArray(data.reservoirs)) setReservoirs(data.reservoirs);
        if (Array.isArray(data.alerts)) setAlerts(data.alerts);
        if (data.heatmap) {
          if (Array.isArray(data.heatmap.months)) setHeatmapMonths(data.heatmap.months);
          if (Array.isArray(data.heatmap.data)) setHeatmapData(data.heatmap.data);
          if (data.heatmap.byClass) setHeatmapByClass(data.heatmap.byClass);
        }
        try {
          window.sessionStorage.setItem(SUPABASE_CACHE_KEY, JSON.stringify(data));
        } catch {
          // Ignore storage quota errors
        }
        setIsLive(true);
        setLastUpdated(new Date());
        if (force) {
          toast.success("Live data refreshed from Supabase!", {
            description: `Loaded ${data.zones?.length ?? 0} zones · Latest: ${data.kpi?.latestMonth ?? "Live"}`,
          });
        }
      }
    } catch (err) {
      console.error("[DashboardContext] Failed to fetch Supabase data:", err);
      setError(err instanceof Error ? err.message : "Failed to load Supabase data");
      if (force) {
        toast.error("Could not sync with Supabase", {
          description: err instanceof Error ? err.message : "Connection error.",
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAiRecommendations = useCallback(async (force = false) => {
    try {
      setAiLoading(true);
      const url = force
        ? "/api/v1/intelligence/ai-recommendations?refresh=true"
        : "/api/v1/intelligence/ai-recommendations";
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          if (Array.isArray(json.data.recommendations)) {
            setAiRecommendations(json.data.recommendations);
          }
          if (json.data.provider) {
            setAiProvider(json.data.provider);
          }
          if (force) {
            toast.success("AI Directives regenerated!", {
              description: `Generated via ${json.data.provider || "Google Gemini AI"}`,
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
    void fetchDashboardData(false);
    void fetchAiRecommendations(false);
  }, [fetchDashboardData, fetchAiRecommendations]);

  const top10Zones = [...zones].sort((a, b) => b.consumption - a.consumption).slice(0, 10);

  const value: DashboardContextValue = {
    kpi,
    zones,
    top10Zones,
    annualTrend,
    supplyDemand,
    customerClasses,
    topAccounts,
    monthlyNrw,
    heatmapData,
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

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  return ctx || EMPTY_CONTEXT;
}
