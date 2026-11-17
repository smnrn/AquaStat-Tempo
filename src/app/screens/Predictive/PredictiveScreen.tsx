import React, { useState, useEffect, useRef, useMemo, type ReactNode } from "react"
import { motion, AnimatePresence } from "motion/react"
import { toast } from "sonner"
import {
  LayoutDashboard, BarChart3, TrendingUp, Droplets, CloudSun, Map,
  Grid3x3, Zap, Bell, Download, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Search, Menu,
  RefreshCw, Eye, EyeOff, AlertTriangle, Info, Clock, User, Lock,
  Shield, ArrowUpRight, ArrowDownRight, CheckCircle2, AlertCircle,
  Filter, Calendar, FileText, Database, Radio,
  Sun, Cloud, CloudRain, CloudLightning, MapPin, Activity,
  CheckCheck, Cpu, X, Scale, ArrowRight, DollarSign, Users, Sparkles, HelpCircle,
  Copy, Sliders, TrendingDown, Layers, MessageSquare, PenTool, LogOut
} from "lucide-react"
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  Legend, ResponsiveContainer, ReferenceLine, ReferenceArea, ComposedChart
} from "recharts"
import type { ScreenId, ZoneStatus } from "../../types"
import { useDashboard } from "../../context/DashboardContext"
import {
  KPICard, ChartCard, ChartTip, StatusBadge, SeverityBadge, MiniSparkline, NRWGauge, useCountUp
} from "../../components/common/CommonUI"
import {
  ZONES, TOP10_ZONES, ANNUAL_TREND, FORECAST_DATA, SUPPLY_DEMAND,
  CUSTOMER_CLASS, ALERTS_DATA, PUMP_SCHEDULE, WEATHER_FORECAST,
  TEMP_DEMAND, TYPHOON_LOG, HEATMAP_MONTHS, HEATMAP_DATA,
  TOP_ACCOUNTS, ALLOC_DIRECTIVES, ZONE_BARANGAY_MAP
} from "../../constants/mockData"
import { CustomerClassDrilldownModal } from "../../components/modals/CustomerClassDrilldownModal"
import { MLArchitectureModal } from "../../components/modals/MLArchitectureModal"
import { TelemetryDiagnosticModal } from "../../components/modals/TelemetryDiagnosticModal"
import { useWeatherData, calcDemandDelta } from "../../hooks/useWeatherData"

export function PredictiveScreen() {
  const { predictive, isLive } = useDashboard()
  const [activeModel, setActiveModel] = useState<string>("Multivariate LSTM")
  const [compareAll, setCompareAll] = useState<boolean>(false)
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const [isArchModalOpen, setIsArchModalOpen] = useState<boolean>(false)
  const [isTelemetryModalOpen, setIsTelemetryModalOpen] = useState<boolean>(false)

  const models = predictive?.models || ["Multivariate LSTM", "SARIMA", "Meta Prophet", "XGBoost Regressor", "Ensemble Model"]

  const toggle = (key: string) => setHidden(prev => {
    const n = new Set(prev)
    n.has(key) ? n.delete(key) : n.add(key)
    return n
  })

  const curMetrics = predictive?.modelMetrics?.[activeModel] || {
    name: activeModel,
    rmse: "4,521 m³",
    mape: "3.24%",
    mae: "3,876 m³",
    r2: "0.962",
    trainTestSplit: "70% Train (76 mos) / 30% Test (32 mos)",
    trainingSamples: 76,
    testSamples: 32,
    regressors: ["Historical Demand (m³)", "PAGASA Max Temp (°C)", "PAGASA Rainfall (mm)", "Active Connections"],
    status: "Recommended Operational Model",
    note: "Superior capturing of non-linear dry season demand surge (+22% above baseline).",
    isBest: true,
  }

  // Model key for charting
  const modelKeyMap: Record<string, keyof typeof predictive.forecastData[0]> = {
    "Multivariate LSTM": "lstm",
    "SARIMA": "sarima",
    "Meta Prophet": "prophet",
    "XGBoost Regressor": "xgboost",
    "Ensemble Model": "ensemble",
  }

  const activeKey = modelKeyMap[activeModel] || "lstm"

  // Curated color palette for multi-model comparison
  const MODEL_COLORS: Record<string, string> = {
    "Multivariate LSTM": "#0038A8",
    "SARIMA": "#F59E0B",
    "Meta Prophet": "#10B981",
    "XGBoost Regressor": "#8B5CF6",
    "Ensemble Model": "#EC4899",
  }

  return (
    <div className="space-y-6">
      <style>{`@keyframes dashMove{to{stroke-dashoffset:-9}}.forecast-line-animated path{animation:dashMove 0.4s linear infinite}`}</style>

      {/* Header & Framework Alignment */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-slate-900">Demand Forecasting — Predictive Analytics Tier</h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-[#0038A8] border border-blue-200">
              <Cpu size={11} className="text-[#0038A8]" />
              CRISP-DM · Tier 2 Intelligent Core
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Automated time-series models evaluated across a 70% Training / 30% Testing split (2017–2025) · Cross-validated with external PAGASA weather regressors
          </p>
        </div>

        {/* Model Tabs & Compare Switch & Architecture Inspector */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setIsTelemetryModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg shadow-2xs transition-all cursor-pointer"
            title="Inspect Hardware Telemetry Confidence and Sensor Gaps feeding predictive models (§3.4)"
          >
            <Radio size={13} className="text-emerald-600 animate-pulse" />
            <span>Telemetry Input: 96.2% Conf</span>
          </button>

          <button
            type="button"
            onClick={() => setIsArchModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#0038A8] bg-blue-50/90 hover:bg-blue-100 border border-blue-200 rounded-lg shadow-2xs transition-all cursor-pointer group"
            title="Inspect Machine Learning Pipeline, Offline Training, Hyperparameters & Validation Protocol (§3.3.4)"
          >
            <Cpu size={14} className="text-[#0038A8] group-hover:rotate-12 transition-transform" />
            <span>ML Architecture & Training</span>
          </button>

          <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-2xs">
            <input
              type="checkbox"
              id="compareAll"
              checked={compareAll}
              onChange={e => setCompareAll(e.target.checked)}
              className="rounded text-[#0038A8] focus:ring-0 cursor-pointer"
            />
            <label htmlFor="compareAll" className="cursor-pointer select-none font-medium">Compare All 5 Models</label>
          </div>

          <div className="flex gap-1 bg-slate-100 rounded-lg p-1 border border-slate-200/60 shadow-2xs overflow-x-auto">
            {models.map(m => {
              const isBest = predictive?.modelMetrics?.[m]?.isBest
              return (
                <button
                  key={m}
                  onClick={() => setActiveModel(m)}
                  className={`text-xs px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    activeModel === m
                      ? "bg-white text-[#0038A8] font-bold shadow-xs border border-slate-200/50"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                  }`}
                >
                  {isBest && <Sparkles size={11} className="text-amber-500 flex-shrink-0" />}
                  <span>{m}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Active Model Context Banner */}
      <div className="bg-gradient-to-r from-blue-50/80 via-white to-slate-50 border border-blue-100 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#0038A8]/10 text-[#0038A8] flex items-center justify-center flex-shrink-0">
            <Activity size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-slate-900">{curMetrics.name}</h3>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                curMetrics.isBest
                  ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                  : "bg-slate-100 text-slate-700 border border-slate-200"
              }`}>
                {curMetrics.status}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">{curMetrics.note}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] text-slate-400 font-medium">Exogenous Regressors:</span>
          {curMetrics.regressors?.map(reg => (
            <span key={reg} className="text-[10px] bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded font-mono shadow-2xs">
              {reg}
            </span>
          ))}
        </div>
      </div>

      {/* Accuracy Scorecards with Formulas (UST IS BA Rubric) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* RMSE */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 relative group hover:border-[#0038A8]/40 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Root Mean Square Error</p>
            <span className="text-[9px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">RMSE</span>
          </div>
          <p className="text-2xl font-bold font-mono text-slate-900 mt-2">{curMetrics.rmse}</p>
          <p className="text-[10px] text-slate-500 mt-1.5 flex items-center gap-1">
            <CheckCircle2 size={11} className="text-emerald-500" /> Penalizes peak outlier deviations
          </p>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] font-mono text-slate-400">
            Formula: √[ (1/n) Σ (yᵢ - ŷᵢ)² ]
          </div>
        </div>

        {/* MAPE */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 relative group hover:border-[#0038A8]/40 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Mean Absolute % Error</p>
            <span className="text-[9px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded font-bold">
              {curMetrics.mape}
            </span>
          </div>
          <p className="text-2xl font-bold font-mono text-emerald-600 mt-2">{curMetrics.mape}</p>
          <p className="text-[10px] text-emerald-600 mt-1.5 flex items-center gap-1 font-medium">
            <CheckCheck size={11} /> High Accuracy (&lt;10% Lewis benchmark)
          </p>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] font-mono text-slate-400">
            Formula: (100%/n) Σ |(yᵢ - ŷᵢ)/yᵢ|
          </div>
        </div>

        {/* MAE */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 relative group hover:border-[#0038A8]/40 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Mean Absolute Error</p>
            <span className="text-[9px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">MAE</span>
          </div>
          <p className="text-2xl font-bold font-mono text-slate-900 mt-2">{curMetrics.mae}</p>
          <p className="text-[10px] text-slate-500 mt-1.5 flex items-center gap-1">
            <Activity size={11} className="text-blue-500" /> Average volume discrepancy
          </p>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] font-mono text-slate-400">
            Formula: (1/n) Σ |yᵢ - ŷᵢ|
          </div>
        </div>

        {/* R-Squared & Operational Recommendation */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 relative group hover:border-[#0038A8]/40 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Goodness of Fit (R²)</p>
            <span className="text-[9px] font-mono text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded font-bold">
              R² = {curMetrics.r2}
            </span>
          </div>
          <p className="text-2xl font-bold font-mono text-[#0038A8] mt-2">{curMetrics.r2}</p>
          <p className="text-[10px] text-[#0038A8] mt-1.5 flex items-center gap-1 font-semibold truncate">
            {curMetrics.isBest ? "⭐ Lowest Error Performer" : "Secondary Baseline"}
          </p>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500 truncate">
            Split: {curMetrics.trainTestSplit}
          </div>
        </div>
      </div>

      {/* Main Multi-Model Forecast Chart */}
      <ChartCard title={`Water Demand Forecast — 2024 to 2026 (${activeModel} vs Actual Billed Consumption)`}>
        <div className="mb-4 flex items-center gap-3 text-xs flex-wrap">
          <button
            onClick={() => toggle("actual")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all border ${
              hidden.has("actual") ? "opacity-40 border-slate-200 bg-slate-50" : "border-slate-200 bg-white shadow-2xs"
            }`}
          >
            <span className="w-3.5 h-1 bg-[#0038A8] rounded-full inline-block" />
            <span className={hidden.has("actual") ? "line-through text-slate-400" : "font-semibold text-slate-700"}>
              Historical Billed m³ (2024–2025)
            </span>
          </button>

          {!compareAll ? (
            <>
              <button
                onClick={() => toggle("forecast")}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all border ${
                  hidden.has("forecast") ? "opacity-40 border-slate-200 bg-slate-50" : "border-blue-200 bg-blue-50/50 shadow-2xs"
                }`}
              >
                <span className="w-3.5 h-0.5 border-t-2 border-dashed border-[#0284C7] inline-block" />
                <span className={hidden.has("forecast") ? "line-through text-slate-400" : "font-semibold text-[#0284C7]"}>
                  {activeModel} Forecast (2026)
                </span>
              </button>

              <button
                onClick={() => toggle("ci")}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all border ${
                  hidden.has("ci") ? "opacity-40 border-slate-200 bg-slate-50" : "border-slate-200 bg-white shadow-2xs"
                }`}
              >
                <span className="w-3.5 h-2.5 bg-[#0284C7]/15 inline-block rounded border border-[#0284C7]/30" />
                <span className={hidden.has("ci") ? "line-through text-slate-400" : "text-slate-600"}>
                  95% Confidence Interval Band
                </span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3 ml-2 flex-wrap">
              {models.map(m => (
                <span key={m} className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                  <span className="w-3 h-0.5 inline-block" style={{ backgroundColor: MODEL_COLORS[m] }} />
                  {m}
                </span>
              ))}
            </div>
          )}

          <span className="text-slate-400 ml-auto text-[11px] font-mono">
            Origin: Dec '25 · Horizon: 6 Months (Dry Season Peak)
          </span>
        </div>

        <svg style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }} aria-hidden>
          <defs>
            <linearGradient id="ciGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284C7" stopOpacity={0.16} />
              <stop offset="100%" stopColor="#0284C7" stopOpacity={0.02} />
            </linearGradient>
          </defs>
        </svg>

        <ResponsiveContainer width="100%" height={320}>
          <ComposedChart data={predictive?.forecastData} margin={{ left: 8, right: 24, top: 10, bottom: 4 }}>
            <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
            <XAxis
              key="xaxis"
              dataKey="month"
              tick={{ fontSize: 10, fill: "#64748B" }}
              axisLine={{ stroke: "#E2E8F0" }}
              tickLine={false}
            />
            <YAxis
              key="yaxis"
              tick={{ fontSize: 10, fill: "#64748B" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={v => `${(v / 1000).toFixed(0)}k m³`}
              domain={[150000, 245000]}
            />
            <RTooltip
              key="tooltip"
              content={(p: any) => (
                <ChartTip
                  {...p}
                  fmt={(v, name) => `${Number(v).toLocaleString()} m³ ${name ? `(${name})` : ""}`}
                />
              )}
            />

            {/* Shaded 95% Confidence Interval Band */}
            {!compareAll && !hidden.has("ci") && !hidden.has("forecast") && (
              <>
                <Area
                  key="area-ci-high"
                  type="monotone"
                  dataKey="ci_high"
                  name="95% CI Upper Bound"
                  stroke="none"
                  fill="url(#ciGrad)"
                  activeDot={false}
                />
                <Area
                  key="area-ci-low"
                  type="monotone"
                  dataKey="ci_low"
                  name="95% CI Lower Bound"
                  stroke="none"
                  fill="white"
                  activeDot={false}
                />
              </>
            )}

            {/* Historical Recorded Line */}
            <Line
              key="line-actual"
              type="monotone"
              dataKey="actual"
              name="Historical Actual Demand"
              stroke="#0038A8"
              strokeWidth={2.5}
              dot={{ fill: "#0038A8", r: 3, strokeWidth: 0 }}
              connectNulls
              hide={hidden.has("actual")}
              activeDot={{ r: 5, stroke: "#0038A8", strokeWidth: 2, fill: "white" }}
            />

            {/* If Single Model Selected */}
            {!compareAll && (
              <Line
                key={`line-forecast-${activeKey}`}
                type="monotone"
                dataKey={activeKey}
                name={`${activeModel} Forecast`}
                stroke={MODEL_COLORS[activeModel] || "#0284C7"}
                strokeWidth={2.5}
                dot={{ fill: MODEL_COLORS[activeModel] || "#0284C7", r: 3, strokeWidth: 0 }}
                strokeDasharray="6 3"
                connectNulls
                hide={hidden.has("forecast")}
                className="forecast-line-animated"
                activeDot={{ r: 5, stroke: MODEL_COLORS[activeModel] || "#0284C7", strokeWidth: 2, fill: "white" }}
              />
            )}

            {/* If Compare All Models Toggled */}
            {compareAll && (
              <>
                <Line key="m-lstm" type="monotone" dataKey="lstm" name="Multivariate LSTM" stroke={MODEL_COLORS["Multivariate LSTM"]} strokeWidth={2.5} strokeDasharray="5 2" connectNulls dot={false} />
                <Line key="m-sarima" type="monotone" dataKey="sarima" name="SARIMA" stroke={MODEL_COLORS["SARIMA"]} strokeWidth={2} strokeDasharray="4 2" connectNulls dot={false} />
                <Line key="m-prophet" type="monotone" dataKey="prophet" name="Meta Prophet" stroke={MODEL_COLORS["Meta Prophet"]} strokeWidth={2} strokeDasharray="3 3" connectNulls dot={false} />
                <Line key="m-xgboost" type="monotone" dataKey="xgboost" name="XGBoost Regressor" stroke={MODEL_COLORS["XGBoost Regressor"]} strokeWidth={2} strokeDasharray="6 2" connectNulls dot={false} />
                <Line key="m-ensemble" type="monotone" dataKey="ensemble" name="Ensemble Model" stroke={MODEL_COLORS["Ensemble Model"]} strokeWidth={2.5} strokeDasharray="2 2" connectNulls dot={false} />
              </>
            )}

            {/* Vertical Marker for Forecast Origin */}
            <ReferenceLine
              key="refline-origin"
              x="Dec '25"
              stroke="#D32F2F"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              label={{
                value: "Forecast Origin (Dec 2025)",
                fill: "#D32F2F",
                fontSize: 10,
                position: "insideTopLeft",
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Model Performance Comparison Benchmark (Chapter 4, Table 4.6 Parity) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-800">
                Predictive Performance Benchmark Across Candidate Architectures (Table 4.6 &amp; §4.2.4.2)
              </h3>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#0038A8] border border-blue-200">
                5-Fold TimeSeriesSplit CV
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Strict expanding-window cross-validation (2017–2025) preventing temporal leakage · Benchmark for UST BSIS Analytics Panel Defense
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md font-bold">
              ★ Selected: Multivariate LSTM (3.24% MAPE · R²=0.962)
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3">Candidate Model Architecture</th>
                <th className="px-4 py-3">Hyperparameters &amp; Specifications</th>
                <th className="px-4 py-3 text-right">CV RMSE (m³)</th>
                <th className="px-4 py-3 text-right">CV MAPE (%)</th>
                <th className="px-4 py-3 text-right">CV MAE (m³)</th>
                <th className="px-4 py-3 text-right">R² Score</th>
                <th className="px-5 py-3 text-center">Feasibility Rank</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {[
                {
                  id: "Multivariate LSTM",
                  name: "Multivariate LSTM (Recommended)",
                  shortName: "Multivariate LSTM",
                  specs: "2 hidden LSTM layers (64 & 32 units), Dropout = 0.20, Adam (η = 0.001), Lookback = 12 mos",
                  rmse: "4,521",
                  mape: "3.24%",
                  mae: "3,876",
                  r2: "0.962",
                  rank: "Rank 1 (Selected Model)",
                  isBest: true,
                  badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300 font-bold",
                },
                {
                  id: "Ensemble Model",
                  name: "Ensemble Stacking Meta-Learner",
                  shortName: "Ensemble Model",
                  specs: "Ridge regression meta-learner blending LSTM, XGBoost, and Prophet predictions",
                  rmse: "4,680",
                  mape: "3.39%",
                  mae: "3,995",
                  r2: "0.958",
                  rank: "Rank 2 (Meta-Learner)",
                  isBest: false,
                  badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
                },
                {
                  id: "XGBoost Regressor",
                  name: "XGBoost Regressor",
                  shortName: "XGBoost Regressor",
                  specs: "n_estimators=300, max_depth=5, learning_rate=0.03, subsample=0.85",
                  rmse: "5,230",
                  mape: "3.86%",
                  mae: "4,410",
                  r2: "0.941",
                  rank: "Rank 3 (Gradient Boosting)",
                  isBest: false,
                  badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
                },
                {
                  id: "SARIMA",
                  name: "SARIMA (SARIMAX Baseline)",
                  shortName: "SARIMA",
                  specs: "(1, 1, 1) × (1, 1, 1)₁₂ with exogenous weather covariates (max_temp_c, rainfall_mm)",
                  rmse: "6,840",
                  mape: "5.12%",
                  mae: "5,720",
                  r2: "0.898",
                  rank: "Rank 4 (Statistical Baseline)",
                  isBest: false,
                  badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
                },
                {
                  id: "Meta Prophet",
                  name: "Facebook Prophet",
                  shortName: "Meta Prophet",
                  specs: "Multiplicative seasonality, monthly changepoints, temperature external regressor",
                  rmse: "7,650",
                  mape: "5.84%",
                  mae: "6,340",
                  r2: "0.864",
                  rank: "Rank 5 (Decomposed Bayesian)",
                  isBest: false,
                  badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
                },
              ].map(m => {
                const isSelected = activeModel === m.shortName
                return (
                  <tr
                    key={m.id}
                    onClick={() => setActiveModel(m.shortName)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-blue-50/70 font-semibold"
                        : "hover:bg-slate-50/70 text-slate-700"
                    }`}
                    title={`Click to inspect ${m.name} forecast curve`}
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: MODEL_COLORS[m.shortName] }} />
                        <span className="font-bold text-slate-900">{m.name}</span>
                        {m.isBest && (
                          <span className="text-[9px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.2 rounded border border-amber-200">
                            BEST
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-500 font-mono max-w-xs">
                      {m.specs}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-800">{m.rmse}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-600">{m.mape}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-800">{m.mae}</td>
                    <td className="px-4 py-3 text-right font-mono text-[#0038A8] font-bold">{m.r2}</td>
                    <td className="px-5 py-3 text-center">
                      <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-md border ${m.badgeClass}`}>
                        {m.rank}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Defense Justification Callout Footer */}
        <div className="bg-slate-50/80 border-t border-slate-100 px-5 py-3 text-[11px] text-slate-600 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCheck size={14} className="text-emerald-600 flex-shrink-0" />
            <span>
              <strong className="text-slate-800 font-semibold">Empirical Defense Justification (§4.2.4.3):</strong> Multivariate LSTM achieves a <strong>36.7% error reduction</strong> over SARIMA (3.24% vs. 5.12% MAPE) by capturing non-linear meteorological inflection points via gated recurrent memory units.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsArchModalOpen(true)}
            className="text-[#0038A8] font-bold hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap text-xs"
          >
            <span>View Hyperparameters &amp; Training Protocol</span>
            <ArrowRight size={12} />
          </button>
        </div>
      </div>

      {/* Two-Column Deep Dive: Feature Importance vs Demand Spike Predictions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Feature Importance & Weather Regressors */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Sun size={15} className="text-amber-500" />
                SHAP Feature Importance &amp; Meteorological Regressors (Figure 4.6 &amp; §4.2.4.1)
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                SHAP (SHapley Additive exPlanations) relative feature sensitivity for Tabaco City demand dynamics
              </p>
            </div>
            <span className="text-[10px] font-mono text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded font-bold">
              max_temp_c: 0.246
            </span>
          </div>

          <div className="space-y-3.5">
            {predictive?.featureImportance?.map(feat => (
              <div key={feat.feature} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">{feat.feature}</span>
                  <span className="font-mono font-bold text-[#0038A8]">{feat.weight}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#0038A8] to-[#0284C7] rounded-full"
                    style={{ width: `${feat.weight}%` }}
                  />
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">{feat.description}</p>
              </div>
            ))}
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-[11px] text-blue-800 leading-relaxed">
            <span className="font-bold">Business Analytics Sensitivity Insight:</span> Sourced from PAGASA radar telemetry, <code className="font-mono font-bold">max_temp_c</code> is the single strongest external regressor (SHAP value: 0.246). A sustained 2.5°C rise in mean daily temperature correlates with a <strong>+6.8% surge</strong> in municipal water extraction, directly anticipating pending summer deficits.
          </div>
        </div>

        {/* Right Column: Demand Spike Predictions & Deficit Warnings */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                <AlertTriangle size={15} className="text-red-500" />
                Demand Spike Predictions — Q1/Q2 2026 Dry Season
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Surge predictions exceeding baseline threshold (+10%) across critical zones
              </p>
            </div>
            <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
              {predictive?.spikePredictions?.filter(p => p.risk === "critical").length} Critical Spikes
            </span>
          </div>

          <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto pr-1">
            {predictive?.spikePredictions?.map((spike, i) => (
              <div key={i} className="py-2.5 space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">{spike.zone}</span>
                    <span className="text-[10px] text-slate-400">· {spike.month}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-red-600">+{spike.spike}%</span>
                    <StatusBadge status={spike.risk} />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-600">
                  <span className="font-mono">Predicted: {spike.volume.toLocaleString()} m³</span>
                  <span className="text-emerald-600 font-mono text-[10px]">Confidence: {spike.confidence}</span>
                </div>

                <p className="text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded border border-slate-100">
                  <span className="font-semibold text-slate-700">Action:</span> {spike.action}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Machine Learning Defense Architecture & Training Inspector Modal */}
      <MLArchitectureModal
        isOpen={isArchModalOpen}
        onClose={() => setIsArchModalOpen(false)}
        initialModel={activeModel}
      />

      {/* Telemetry Confidence & Sensor Gap Diagnostics Modal */}
      <TelemetryDiagnosticModal
        isOpen={isTelemetryModalOpen}
        onClose={() => setIsTelemetryModalOpen(false)}
      />
    </div>
  )
}