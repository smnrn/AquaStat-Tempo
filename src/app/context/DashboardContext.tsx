/**
 * @file src/app/context/DashboardContext.tsx
 * @description Global context providing 100% live Supabase PostgreSQL telemetry
 * and Google Gemini AI intelligence for the TCWD AquaStat Decision Support System.
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";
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

export interface GravitySpringRow {
  id: string;
  name: string;
  location: string;
  dailyYieldM3: number;
  monthlyVolumeM3: number;
  ratedCapacityM3Day: number;
  energyKwhPerM3: number;
}

export interface FacilityScheduleBlock {
  blockId: string;
  blockLabel: string;
  tariffPeriod: string;
  tariffRatePhpPerKwh: number;
  maxBlockHours?: number;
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
  dischargeM3PerHr?: number;
  energyKwhPerM3: number;
  maintPhpPerM3?: number;
  tdhMeters?: number;
  wireToWaterEfficiencyPct?: number;
  maxDutyHoursPerDay?: number;
  minDailyHours?: number;
  baselineDailyHours?: number;
  baselineDailyVolumeM3?: number;
  blocks: FacilityScheduleBlock[];
  totalCurrentCostPhp: number;
  totalOptimizedCostPhp: number;
  totalSavingsPhp: number;
}

export interface MCDAZoneRow {
  rank: number;
  zoneId?: number;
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
  maxHours?: number;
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
    requiredDailyDemandM3?: number;
    gravitySupplyM3PerDay?: number;
    pumpedSupplyM3PerDay?: number;
    specificEnergyKwhPerM3?: number;
    unitProductionCostPhpPerM3?: number;
  };
  tariffs: TariffBlock[];
  gravitySprings?: GravitySpringRow[];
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

interface HeatmapPayload {
  months?: string[];
  data?: HeatmapItem[];
  byClass?: Record<string, HeatmapItem[]>;
}

interface DashboardApiPayload {
  kpi?: DashboardKPIItem;
  zones?: ZoneItem[];
  annualTrend?: AnnualTrendItem[];
  supplyDemand?: SupplyDemandItem[];
  customerClasses?: CustomerClassItem[];
  topAccounts?: TopAccountItem[];
  monthlyNrw?: MonthlyNrwItem[];
  heatmap?: HeatmapPayload;
  predictive?: PredictiveAnalyticsPayload;
  prescriptive?: PrescriptiveOptimizationPayload;
  reservoirs?: DistributionReservoirItem[];
  alerts?: OperationalAlertItem[];
}

interface DashboardApiEnvelope {
  success?: boolean;
  data?: DashboardApiPayload;
}

interface AiApiEnvelope {
  success?: boolean;
  data?: {
    recommendations?: AIRecommendation[];
    provider?: string;
  };
}

interface DashboardStoreState {
  kpi: DashboardKPIItem;
  zones: ZoneItem[];
  annualTrend: AnnualTrendItem[];
  supplyDemand: SupplyDemandItem[];
  customerClasses: CustomerClassItem[];
  topAccounts: TopAccountItem[];
  monthlyNrw: MonthlyNrwItem[];
  heatmapMonths: string[];
  heatmapData: HeatmapItem[];
  heatmapByClass: Record<string, HeatmapItem[]>;
  predictive: PredictiveAnalyticsPayload;
  prescriptive: PrescriptiveOptimizationPayload;
  reservoirs: DistributionReservoirItem[];
  alerts: OperationalAlertItem[];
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
  gravitySprings: [],
  facilities: [],
  mcdaPrioritization: [],
  fpGrowthRules: [],
};

const EMPTY_STORE: DashboardStoreState = {
  kpi: EMPTY_KPI,
  zones: [],
  annualTrend: [],
  supplyDemand: [],
  customerClasses: [],
  topAccounts: [],
  monthlyNrw: [],
  heatmapMonths: [],
  heatmapData: [],
  heatmapByClass: {},
  predictive: EMPTY_PREDICTIVE,
  prescriptive: EMPTY_PRESCRIPTIVE,
  reservoirs: [],
  alerts: [],
};

const noopAsync = (): Promise<void> => Promise.resolve();

const EMPTY_CONTEXT: DashboardContextValue = {
  ...EMPTY_STORE,
  top10Zones: [],
  isLive: false,
  loading: true,
  error: null,
  refresh: noopAsync,
  lastUpdated: null,
  aiRecommendations: [],
  aiProvider: "Google Gemini AI",
  aiLoading: true,
  refreshAiRecommendations: noopAsync,
};

const SUPABASE_CACHE_KEY = "aquastat_supabase_live_v3";

function mergeStorePayload(
  base: DashboardStoreState,
  payload?: DashboardApiPayload | null
): DashboardStoreState {
  if (!payload) return base;
  return {
    kpi: payload.kpi ?? base.kpi,
    zones: payload.zones ?? base.zones,
    annualTrend: payload.annualTrend ?? base.annualTrend,
    supplyDemand: payload.supplyDemand ?? base.supplyDemand,
    customerClasses: payload.customerClasses ?? base.customerClasses,
    topAccounts: payload.topAccounts ?? base.topAccounts,
    monthlyNrw: payload.monthlyNrw ?? base.monthlyNrw,
    heatmapMonths: payload.heatmap?.months ?? base.heatmapMonths,
    heatmapData: payload.heatmap?.data ?? base.heatmapData,
    heatmapByClass: payload.heatmap?.byClass ?? base.heatmapByClass,
    predictive: payload.predictive ?? base.predictive,
    prescriptive: payload.prescriptive ?? base.prescriptive,
    reservoirs: payload.reservoirs ?? base.reservoirs,
    alerts: payload.alerts ?? base.alerts,
  };
}

function readCachedSupabasePayload(): DashboardApiPayload | null {
  if (globalThis.window === undefined) return null;
  try {
    const raw = globalThis.window.sessionStorage.getItem(SUPABASE_CACHE_KEY);
    return raw ? (JSON.parse(raw) as DashboardApiPayload) : null;
  } catch {
    return null;
  }
}

function writeCachedSupabasePayload(payload: DashboardApiPayload): void {
  if (globalThis.window === undefined) return;
  try {
    globalThis.window.sessionStorage.setItem(SUPABASE_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Session storage quota exceeded or restricted in private browsing
  }
}

const DashboardContext = createContext<DashboardContextValue>(EMPTY_CONTEXT);

export function DashboardProvider({ children }: { readonly children: ReactNode }) {
  const initialCached = useMemo(() => readCachedSupabasePayload(), []);
  const [store, setStore] = useState<DashboardStoreState>(() =>
    mergeStorePayload(EMPTY_STORE, initialCached)
  );

  const [aiRecommendations, setAiRecommendations] = useState<AIRecommendation[]>([]);
  const [aiProvider, setAiProvider] = useState<string>("Google Gemini AI");
  const [aiLoading, setAiLoading] = useState<boolean>(true);

  const [isLive, setIsLive] = useState<boolean>(initialCached !== null);
  const [loading, setLoading] = useState<boolean>(initialCached === null);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchDashboardData = useCallback(async (force = false): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const url = force ? "/api/v1/dashboard?refresh=true" : "/api/v1/dashboard";
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to fetch Supabase dashboard data (HTTP ${res.status})`);
      }
      const json = (await res.json()) as DashboardApiEnvelope;
      if (json.success && json.data) {
        const payload = json.data;
        setStore((prev) => mergeStorePayload(prev, payload));
        writeCachedSupabasePayload(payload);
        setIsLive(true);
        setLastUpdated(new Date());
        if (force) {
          toast.success("Live data refreshed from Supabase!", {
            description: `Loaded ${payload.zones?.length ?? 0} zones · Latest: ${payload.kpi?.latestMonth ?? "Live"}`,
          });
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load Supabase data";
      setError(msg);
      if (force) {
        toast.error("Could not sync with Supabase", { description: msg });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAiRecommendations = useCallback(async (force = false): Promise<void> => {
    setAiLoading(true);
    try {
      const url = force
        ? "/api/v1/intelligence/ai-recommendations?refresh=true"
        : "/api/v1/intelligence/ai-recommendations";
      const res = await fetch(url);
      if (!res.ok) {
        if (force) {
          toast.error("Could not regenerate AI directives", {
            description: `Server responded with HTTP ${res.status}.`,
          });
        }
        return;
      }
      const json = (await res.json()) as AiApiEnvelope;
      const aiData = json.data;
      if (!json.success || !aiData) return;

      if (Array.isArray(aiData.recommendations)) {
        setAiRecommendations(aiData.recommendations);
      }
      const nextProvider = aiData.provider ?? "Google Gemini AI";
      setAiProvider(nextProvider);
      if (force) {
        toast.success("AI Directives regenerated!", {
          description: `Generated via ${nextProvider}`,
        });
      }
    } catch {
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
    fetchDashboardData(false).catch(() => undefined);
    fetchAiRecommendations(false).catch(() => undefined);
  }, [fetchDashboardData, fetchAiRecommendations]);

  const top10Zones = useMemo(
    () => [...store.zones].sort((a, b) => b.consumption - a.consumption).slice(0, 10),
    [store.zones]
  );

  const refresh = useCallback(async (): Promise<void> => {
    await Promise.all([fetchDashboardData(true), fetchAiRecommendations(true)]);
  }, [fetchDashboardData, fetchAiRecommendations]);

  const refreshAiRecommendations = useCallback(
    (force = true): Promise<void> => fetchAiRecommendations(force),
    [fetchAiRecommendations]
  );

  const value = useMemo<DashboardContextValue>(
    () => ({
      ...store,
      top10Zones,
      isLive,
      loading,
      error,
      refresh,
      lastUpdated,
      aiRecommendations,
      aiProvider,
      aiLoading,
      refreshAiRecommendations,
    }),
    [
      store,
      top10Zones,
      isLive,
      loading,
      error,
      refresh,
      lastUpdated,
      aiRecommendations,
      aiProvider,
      aiLoading,
      refreshAiRecommendations,
    ]
  );

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard(): DashboardContextValue {
  return useContext(DashboardContext);
}
