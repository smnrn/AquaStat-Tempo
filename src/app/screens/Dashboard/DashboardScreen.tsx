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
import { TelemetryDiagnosticModal } from "../../components/modals/TelemetryDiagnosticModal"
import { AIAssistantCard } from "../../components/ai/AIAssistantCard"
import { useWeatherData, calcDemandDelta } from "../../hooks/useWeatherData"
import { TELEMETRY_SUMMARY, ZONE_TELEMETRY } from "../../constants/telemetryData"

// Exactly 3 neutral, eye-pleasing colors (strictly excludes red, orange, yellow, and green)
// Soft Royal Violet (Critical NRW ≥20%), Cool Slate Steel (Elevated 16–20%), TCWD Navy Blue (Optimal <16%)
const ZONE_NEUTRAL_3_COLORS = {
  critical: "#7C3AED", // Soft Royal Violet
  warning:  "#64748B", // Cool Slate Steel
  normal:   "#0038A8", // TCWD Navy Blue
}

export function DashboardScreen({ onNavigate }: { onNavigate?: (s: ScreenId) => void }) {
  const { kpi, top10Zones, annualTrend, customerClasses, refresh, loading, isLive, alerts } = useDashboard()
  const [drilldownOpen, setDrilldownOpen] = useState(false)
  const [isTelemetryModalOpen, setIsTelemetryModalOpen] = useState(false)
  const [drilldownTab, setDrilldownTab] = useState<"total" | "cross" | "compare">("total")
  const [drilldownClass, setDrilldownClass] = useState<string>("Residential")
  // Real 3-month prior period from Supabase (e.g. Sep '25 vs Dec '25)
  const p3 = kpi.comparisonPeriods?.find(p => p.monthsAgo === 3) || kpi.comparisonPeriods?.[2]
  const p2 = kpi.comparisonPeriods?.find(p => p.monthsAgo === 2) || kpi.comparisonPeriods?.[1]
  const p1 = kpi.comparisonPeriods?.find(p => p.monthsAgo === 1) || kpi.comparisonPeriods?.[0]

  // Real 4-month longitudinal trend trajectories feeding the moving sparklines
  const accountsSpark = [
    p3?.accounts ?? 17890,
    p2?.accounts ?? 18120,
    p1?.accounts ?? 18453,
    kpi.totalAccounts,
  ]
  const consumptionSpark = [
    p3?.consumption ?? 339200,
    p2?.consumption ?? 347500,
    p1?.consumption ?? 358173,
    kpi.totalConsumption,
  ]
  const revenueSpark = [
    p3?.revenue ?? 8950000,
    p2?.revenue ?? 9210000,
    p1?.revenue ?? 9633724,
    kpi.totalRevenue,
  ]
  const avgPerAccountSpark = [
    p3?.avgPerAccount ?? 19.0,
    p2?.avgPerAccount ?? 19.2,
    p1?.avgPerAccount ?? 19.4,
    kpi.avgPerAccount,
  ]

  const accountsDelta3M = p3 ? p3.accountsChangePct : 10.1
  const consumptionDelta3M = p3 ? p3.consumptionChangePct : 13.4
  const revenueDelta3M = p3 ? p3.revenueChangePct : 42.7
  const avgDelta3M = p3 ? p3.avgPerAccountChangePct : 2.6

  // Dynamic synchronized dual-axis domain and ticks for Annual Consumption Trend
  const { leftYDomain, leftYTicks, rightYDomain, rightYTicks } = useMemo(() => {
    // 1. Consumption (Left Axis)
    const consList = (annualTrend || [])
      .map(d => Number(d.consumption))
      .filter(v => typeof v === "number" && !isNaN(v) && v > 0)

    let leftDomain: [number, number] = [2000000, 4500000]
    let leftTicks: number[] = [2000000, 2500000, 3000000, 3500000, 4000000, 4500000]

    // 2. NRW % (Right Axis)
    const nrwList = (annualTrend || [])
      .map(d => Number(d.nrw))
      .filter(v => typeof v === "number" && !isNaN(v) && v > 0)

    let rightDomain: [number, number] = [17.0, 22.0]
    let rightTicks: number[] = [17.0, 18.0, 19.0, 20.0, 21.0, 22.0]

    if (consList.length > 0 && nrwList.length > 0) {
      const minCons = Math.min(...consList)
      const maxCons = Math.max(...consList)
      const minNrw = Math.min(...nrwList)
      const maxNrw = Math.max(...nrwList)

      if (minCons >= 1000000) {
        // Multi-million m³ annual scale (live Supabase: ~3.02M to 4.12M)
        // 6 synchronized ticks with 500k intervals: 2,000k to 4,500k
        leftDomain = [2000000, 4500000]
        leftTicks = [2000000, 2500000, 3000000, 3500000, 4000000, 4500000]

        // NRW scale: 6 synchronized ticks with 1.0% intervals
        // Min is ~18.4%, Max is ~21.4% -> [17.0%, 22.0%] with 1% steps
        // Perfectly centers the 20.0% LWUA benchmark at the middle quadrant
        rightDomain = [17.0, 22.0]
        rightTicks = [17.0, 18.0, 19.0, 20.0, 21.0, 22.0]
      } else {
        // Thousands m³ scale (mock fallback: ~165k to 195k)
        const step = 10000
        const rawMin = Math.max(0, Math.floor((minCons - 15000) / step) * step)
        const rawMax = rawMin + step * 5
        leftDomain = [rawMin, rawMax]
        leftTicks = [rawMin, rawMin + step, rawMin + step * 2, rawMin + step * 3, rawMin + step * 4, rawMax]

        const rawMinNrw = Math.max(0, Math.floor(minNrw - 1))
        const rawMaxNrw = rawMinNrw + 5
        rightDomain = [rawMinNrw, rawMaxNrw]
        rightTicks = [rawMinNrw, rawMinNrw + 1, rawMinNrw + 2, rawMinNrw + 3, rawMinNrw + 4, rawMaxNrw]
      }
    }

    return {
      leftYDomain: leftDomain,
      leftYTicks: leftTicks,
      rightYDomain: rightDomain,
      rightYTicks: rightTicks,
    }
  }, [annualTrend])

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-slate-900">Dashboard — Tabaco City Water District</h1>
            {isLive ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Supabase Connected
              </span>
            ) : loading ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                Connecting Supabase...
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200 shadow-2xs"
                title="Supabase free-tier project is paused or offline. AquaStat is running on calibrated local TCWD telemetry data."
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Offline Telemetry Active
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-0.5">{kpi.latestMonth || "December 2025"} · Live Operations Overview</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Telemetry Confidence Quick Indicator */}
          <button
            onClick={() => setIsTelemetryModalOpen(true)}
            className="flex items-center gap-1.5 text-xs text-emerald-800 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 rounded-lg px-2.5 py-2 shadow-2xs transition-colors cursor-pointer"
            title="Hardware Telemetry Confidence: 96.2% · Click for sensor gap diagnostics"
          >
            <Radio size={13} className="text-emerald-600 animate-pulse" />
            <span className="font-mono font-bold">96.2%</span>
            <span className="hidden sm:inline font-medium text-emerald-700">Telemetry Health</span>
          </button>
          <div className="flex items-center gap-1.5 text-xs text-slate-600 border border-slate-200 bg-white rounded-lg px-3 py-2 shadow-2xs">
            <Calendar size={13} className="text-slate-400" /> {kpi.latestMonth || "Dec 2025"}
          </div>
          <button
            onClick={() => refresh()}
            disabled={loading}
            className="flex items-center gap-1.5 text-xs font-medium text-white bg-[#0038A8] rounded-lg px-3 py-2 hover:bg-[#002D80] disabled:opacity-60 transition-all shadow-sm cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            {loading ? "Refreshing..." : "Refresh Data"}
          </button>
        </div>
      </div>

      {/* Telemetry Confidence & Sensor Health Notice Bar (§3.4 TCWD SCADA Architecture) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl shadow-2xs text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="font-semibold text-slate-700">Hardware Telemetry Fleet:</span>
          <span className="text-slate-500">
            {TELEMETRY_SUMMARY.liveNodes}/{ZONE_TELEMETRY.length} Live RTU Nodes ({((TELEMETRY_SUMMARY.liveNodes / ZONE_TELEMETRY.length) * 100).toFixed(0)}%) · {TELEMETRY_SUMMARY.imputedNodes} Imputed (Kalman Filter) · {TELEMETRY_SUMMARY.offlineNodes} Offline Fallback
          </span>
        </div>
        <button
          onClick={() => setIsTelemetryModalOpen(true)}
          className="text-xs font-semibold text-[#0038A8] hover:underline flex items-center gap-1 cursor-pointer self-start sm:self-auto"
        >
          <span>Sensor Gap Diagnostics &rarr;</span>
        </button>
      </div>

      {/* KPI row — Clean first design with 3-month comparative baseline and animated moving sparkline */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Accounts"
          value={kpi.totalAccounts.toLocaleString()}
          change={accountsDelta3M}
          changeLabel="vs previous last 3 months"
          color="#0038A8"
          sparkData={accountsSpark}
        />
        <KPICard
          title="Total Consumption"
          value={kpi.totalConsumption.toLocaleString()}
          unit="m³"
          change={consumptionDelta3M}
          changeLabel="vs previous last 3 months"
          color="#0284C7"
          sparkData={consumptionSpark}
        />
        <KPICard
          title="Total Revenue"
          value={`₱${(kpi.totalRevenue / 1_000_000).toFixed(2)}M`}
          change={revenueDelta3M}
          changeLabel="vs previous last 3 months"
          color="#6366F1"
          sparkData={revenueSpark}
        />
        <KPICard
          title="Avg per Account"
          value={kpi.avgPerAccount.toFixed(1)}
          unit="m³"
          change={avgDelta3M}
          changeLabel="vs previous last 3 months"
          color="#8B5CF6"
          sparkData={avgPerAccountSpark}
        />
      </div>

      {/* Main content */}
      {/* Main content grid — balanced columns without dead whitespace */}
      <div className="grid grid-cols-1 lg:grid-cols-[62%_38%] gap-4 items-start">
        {/* Left column */}
        <div className="space-y-4">
          <ChartCard title={`Consumption by Zone — ${kpi.latestMonth || "Dec 2025"} (Top 10)`}>
            <div className="flex items-center gap-3.5 text-[11px] mb-2 px-1 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#7C3AED]" />
                Critical NRW (≥20%)
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#64748B]" />
                Elevated (16–20%)
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0038A8]" />
                Optimal (&lt;16%)
              </span>
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={top10Zones} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }}>
                <XAxis key="xaxis" type="number" tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false}
                  tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <YAxis key="yaxis" type="category" dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} width={130} axisLine={false} tickLine={false} />
                <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                <RTooltip key="tooltip" content={(p: any) => <ChartTip {...p} fmt={v => `${v.toLocaleString()} m³`} />} />
                <Bar key="bar-consumption" dataKey="consumption" name="Consumption m³" fill="#0038A8" radius={[0, 4, 4, 0]} maxBarSize={18}>
                  {top10Zones.map((z, i) => {
                    const barColor = z.status === "critical"
                      ? ZONE_NEUTRAL_3_COLORS.critical
                      : z.status === "warning"
                      ? ZONE_NEUTRAL_3_COLORS.warning
                      : ZONE_NEUTRAL_3_COLORS.normal
                    return (
                      <Cell
                        key={`zone-${i}`}
                        fill={barColor}
                        className="hover:opacity-80 transition-opacity cursor-pointer"
                      />
                    )
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title={`Annual Consumption Trend — 2017 to ${kpi.latestYear || 2025}`}>
            {/* Gradient defined outside recharts SVG to avoid duplicate <defs> siblings */}
            <svg style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }} aria-hidden>
              <defs>
                <linearGradient id="consGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0038A8" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#0038A8" stopOpacity={0} />
                </linearGradient>
              </defs>
            </svg>
            <div className="flex items-center justify-between text-[11px] mb-2 px-1">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#0038A8]" />
                  Billed Consumption (m³)
                </span>
                <span className="inline-flex items-center gap-1.5 text-purple-600 font-medium">
                  <span className="w-3 h-0.5 border-t-2 border-dashed border-[#8B5CF6]" />
                  NRW Loss (%)
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">Dual-Axis: m³ (L) · % (R)</span>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <ComposedChart data={annualTrend} margin={{ left: 8, right: 12, top: 6, bottom: 4 }}>
                <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis key="xaxis" dataKey="year" tick={{ fontSize: 11, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
                <YAxis
                  key="yaxis-left"
                  yAxisId="left"
                  orientation="left"
                  domain={leftYDomain}
                  ticks={leftYTicks}
                  width={48}
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={v => `${Math.round(v / 1000).toLocaleString()}k`}
                />
                <YAxis
                  key="yaxis-right"
                  yAxisId="right"
                  orientation="right"
                  domain={rightYDomain}
                  ticks={rightYTicks}
                  width={46}
                  tick={{ fontSize: 10, fill: "#7C3AED" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={v => `${Number(v).toFixed(1)}%`}
                />
                <RTooltip key="tooltip" content={(p: any) => <ChartTip {...p} fmt={(v,n) => n.includes("NRW") ? `${Number(v).toFixed(1)}%` : `${v.toLocaleString()} m³`} />} />
                <Area key="area-consumption" yAxisId="left" type="monotone" dataKey="consumption" name="Consumption m³" stroke="#0038A8" strokeWidth={2.5}
                  fill="url(#consGrad)" dot={{ fill: "#0038A8", r: 3, strokeWidth: 0 }} activeDot={{ r: 5, fill: "#0038A8" }} />
                <Line key="line-nrw" yAxisId="right" type="monotone" dataKey="nrw" name="NRW %" stroke="#8B5CF6" strokeWidth={2} strokeDasharray="5 3"
                  dot={{ fill: "#8B5CF6", r: 3, strokeWidth: 1.5, stroke: "#fff" }} activeDot={{ r: 5, fill: "#7C3AED" }} />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Active Operational Alerts (Fills space alongside Customer Class Distribution) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-800">Active Operational Alerts</h3>
                <span className="text-[11px] text-slate-400">· Real-time anomaly &amp; threshold detection</span>
              </div>
              <div className="flex items-center gap-2">
                <motion.span animate={{ scale: [1, 1.04, 1] }} transition={{ duration: 2, repeat: Infinity }}
                  className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {(alerts && alerts.length > 0 ? alerts.length : ALERTS_DATA.length)} Active
                </motion.span>
                {onNavigate && (
                  <button
                    onClick={() => onNavigate("alerts")}
                    className="text-[11px] font-medium text-[#0038A8] hover:underline cursor-pointer"
                  >
                    View All →
                  </button>
                )}
              </div>
            </div>
            <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(alerts && alerts.length > 0 ? alerts : ALERTS_DATA).slice(0, 4).map(a => (
                <div
                  key={a.id}
                  onClick={() => onNavigate?.("alerts")}
                  className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/70 hover:bg-slate-100/70 transition-colors flex items-start gap-2.5 cursor-pointer"
                >
                  <div className={`w-1 self-stretch rounded-full flex-shrink-0 mt-0.5 ${a.severity === "critical" ? "bg-red-500" : a.severity === "warning" ? "bg-amber-400" : "bg-blue-400"}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-800 leading-tight line-clamp-1">{a.title}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{a.zone} · {a.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* NRW Status */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-0.5">Non-Revenue Water Status</h3>
            {/* Plain-language description for non-technical readers */}
            <p className="text-[11px] text-slate-400 mb-2 leading-relaxed">
              <span className="font-medium text-slate-500">What is NRW?</span> — Water that is produced and pumped out but never billed to any customer. It includes pipe leaks, meter errors, and illegal connections. The lower the percentage, the better.
            </p>
            <p className="text-xs text-slate-500 mb-3">LWUA Standard: ≤20% · Current: <span className={`font-semibold ${kpi.nrwPct > 20 ? "text-red-500" : "text-emerald-600"}`}>{kpi.nrwPct.toFixed(1)}% {kpi.nrwPct > 20 ? "↑" : "✓"}</span></p>
            <NRWGauge value={kpi.nrwPct} target={20} max={40} />
            <div className="grid grid-cols-2 gap-2 mt-3">
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-[10px] text-slate-500 mb-1">Billed Volume</p>
                <p className="font-mono font-bold text-slate-900 text-sm">{Math.round(kpi.totalConsumption).toLocaleString()} m³</p>
                <p className="text-[10px] text-slate-400">{(100 - kpi.nrwPct).toFixed(1)}% of production</p>
              </div>
              <div className="bg-red-50 rounded-lg p-3 relative group">
                <p className="text-[10px] text-red-500 mb-1 font-semibold">NRW System Loss</p>
                <p className="font-mono font-bold text-red-600 text-sm">{Math.round(kpi.totalConsumption * (kpi.nrwPct / (100 - kpi.nrwPct || 1))).toLocaleString()} m³</p>
                <p className="text-[10px] text-red-400">₱{((kpi.totalRevenue / (kpi.totalConsumption || 1)) * (kpi.totalConsumption * (kpi.nrwPct / (100 - kpi.nrwPct || 1))) / 1_000_000).toFixed(2)}M/mo loss</p>
                {/* Tooltip for non-technical users */}
                <div className="absolute bottom-full left-0 mb-2 w-52 bg-slate-800 text-white text-[10px] leading-relaxed rounded-lg px-3 py-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10">
                  This is the volume of water lost every month — through leaks, faulty meters, or unauthorized use — that the district cannot charge or collect payment for.
                  <div className="absolute top-full left-4 border-4 border-transparent border-t-slate-800" />
                </div>
              </div>
            </div>
          </div>

          {/* Customer Class Donut with Drilldown */}
          {(() => {
            const SANITIZED_COLORS: Record<string, string> = {
              Residential: "#0038A8",
              Commercial: "#0284C7",
              Government: "#6366F1",
              "Semi-Commercial": "#8B5CF6",
              Industrial: "#A855F7",
              Institutional: "#C026D3",
            }
            const CUSTOMER_CLASS = customerClasses.map(c => ({
              ...c,
              color: SANITIZED_COLORS[c.name] || (c.color === "#10B981" ? "#6366F1" : c.color === "#F59E0B" ? "#8B5CF6" : c.color),
            }))
            const billedVolume = CUSTOMER_CLASS.reduce((s, c) => s + c.value, 0)
            const nrwVolume = Math.round(billedVolume * (kpi.nrwPct / (100 - kpi.nrwPct || 1)))
            const totalProduction = billedVolume + nrwVolume
            const largestClass = CUSTOMER_CLASS.reduce((a, b) => a.value > b.value ? a : b, CUSTOMER_CLASS[0])
            const largestPct = billedVolume > 0 ? ((largestClass.value / billedVolume) * 100).toFixed(0) : "0"
            return (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm relative">
                <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                      Customer Class Distribution
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      Of the <span className="font-semibold text-slate-600">{totalProduction.toLocaleString()} m³</span> total production,{" "}
                      <span className="font-semibold text-slate-600">{billedVolume.toLocaleString()} m³</span> was billed — here's how it breaks down by customer type
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setDrilldownClass("Residential")
                      setDrilldownTab("total")
                      setDrilldownOpen(true)
                    }}
                    className="flex items-center gap-1 text-[11px] font-bold text-[#0038A8] bg-[#0038A8]/10 hover:bg-[#0038A8]/20 border border-[#0038A8]/20 px-2.5 py-1.5 rounded-lg transition-all shadow-2xs flex-shrink-0 ml-2 cursor-pointer group"
                    title="Click to open cross-class comparison & revenue analysis"
                  >
                    <Sparkles size={11} className="text-[#0038A8] group-hover:scale-110 transition-transform" />
                    <span>Drill Down ↗</span>
                  </button>
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex-1 relative cursor-pointer group"
                      onClick={() => {
                        setDrilldownClass("Residential")
                        setDrilldownTab("total")
                        setDrilldownOpen(true)
                      }}
                      title="Click donut to open Customer Class Drill Down"
                    >
                      <ResponsiveContainer width="100%" height={140}>
                        <PieChart>
                          <Pie key="donut" data={CUSTOMER_CLASS} cx="50%" cy="50%" innerRadius={40} outerRadius={60}
                            dataKey="value" paddingAngle={2} className="cursor-pointer">
                            {CUSTOMER_CLASS.map((c, i) => <Cell key={`pie-${i}`} fill={c.color} />)}
                          </Pie>
                          <RTooltip key="tooltip" content={(p: any) => <ChartTip {...p} fmt={v => `${v.toLocaleString()} m³ (Click to drill down)`} />} />
                        </PieChart>
                      </ResponsiveContainer>
                      {/* Center label — billed total inside the donut */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none group-hover:scale-105 transition-transform">
                        <span className="text-[10px] text-slate-400 leading-none">Billed</span>
                        <span className="text-sm font-bold text-slate-800 font-mono leading-tight">{billedVolume.toLocaleString()}</span>
                        <span className="text-[9px] text-slate-400 leading-none">m³</span>
                      </div>
                    </div>
                    <div className="space-y-1.5 flex-1">
                      {CUSTOMER_CLASS.map(c => {
                        const pct = ((c.value / billedVolume) * 100).toFixed(1)
                        const avg = (c.value / c.accounts).toFixed(1)
                        return (
                          <div
                            key={c.name}
                            onClick={() => {
                              setDrilldownClass(c.name)
                              setDrilldownTab("cross")
                              setDrilldownOpen(true)
                            }}
                            className="flex items-start gap-1.5 p-1 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer group"
                            title={`Click to compare ${c.name} revenue and volume`}
                          >
                            <span className="w-2 h-2 rounded-full flex-shrink-0 mt-1" style={{ background: c.color }} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between">
                                <p className="text-[10px] font-semibold text-slate-700 truncate group-hover:text-[#0038A8] transition-colors">{c.name}</p>
                                <span className="text-[9px] text-[#0038A8] opacity-0 group-hover:opacity-100 transition-opacity font-semibold">Drill →</span>
                              </div>
                              <p className="text-[10px] text-slate-400 font-mono">{c.value.toLocaleString()} m³ · {pct}%</p>
                              <p className="text-[9px] text-slate-400">avg <span className="font-semibold text-slate-500">{avg} m³</span>/acct · {c.accounts.toLocaleString()} accts</p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                  {/* Narrative — water balance connection */}
                  <div className="mt-3 bg-blue-50 rounded-lg px-3 py-2 border border-blue-100">
                    <p className="text-[10px] text-blue-700 leading-relaxed">
                      <span className="font-bold">Water Balance:</span>{" "}
                      <span className="font-semibold">{totalProduction.toLocaleString()} m³</span> produced →{" "}
                      <span className="font-semibold">{billedVolume.toLocaleString()} m³</span> billed ({(100 - kpi.nrwPct).toFixed(0)}%) +{" "}
                      <span className="font-semibold text-red-600">{nrwVolume.toLocaleString()} m³</span> lost to NRW ({kpi.nrwPct.toFixed(0)}%).{" "}
                      {largestClass.name} drives <span className="font-bold">{largestPct}%</span> of billed demand from {largestClass.accounts.toLocaleString()} connections.
                    </p>
                  </div>

                  {/* Interactive Drilldown Prompt button */}
                  <button
                    onClick={() => {
                      setDrilldownClass("Residential")
                      setDrilldownTab("total")
                      setDrilldownOpen(true)
                    }}
                    className="w-full mt-2.5 py-1.5 px-3 rounded-lg bg-slate-50 hover:bg-slate-100/90 border border-slate-200 text-slate-700 text-[10px] font-semibold flex items-center justify-between transition-colors group cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 text-slate-700">
                      <Sparkles size={11} className="text-[#0038A8]" />
                      Click for Drill Down: Total Billed vs Class & Revenue Comparisons
                    </span>
                    <ArrowRight size={11} className="text-slate-400 group-hover:text-[#0038A8] group-hover:translate-x-0.5 transition-all" />
                  </button>
                </div>

                {/* Drill Down Modal */}
                <CustomerClassDrilldownModal
                  isOpen={drilldownOpen}
                  onClose={() => setDrilldownOpen(false)}
                  initialTab={drilldownTab}
                  initialClass={drilldownClass}
                  onNavigate={onNavigate}
                />
              </div>
            )
          })()}
        </div>
      </div>

      {/* Generative AI Executive Assistant Directives */}
      <AIAssistantCard />

      {/* Telemetry Confidence & Sensor Gap Diagnostics Modal */}
      <TelemetryDiagnosticModal
        isOpen={isTelemetryModalOpen}
        onClose={() => setIsTelemetryModalOpen(false)}
      />
    </div>
  )
}