import React, { useState, useEffect, useRef, useMemo, type ReactNode } from "react"
import { motion, AnimatePresence } from "motion/react"
import { toast } from "sonner"
import {
  LayoutDashboard, BarChart3, TrendingUp, Droplets, CloudSun, Map,
  Grid3x3, Zap, Bell, Download, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Search, Menu,
  RefreshCw, Eye, EyeOff, AlertTriangle, Info, Clock, User, Lock,
  Shield, ArrowUpRight, ArrowDownRight, CheckCircle2, AlertCircle,
  Filter, Calendar, FileText, Database,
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
import { useWeatherData, calcDemandDelta } from "../../hooks/useWeatherData"

export function ShortageScreen() {
  const { supplyDemand, kpi } = useDashboard()
  const chartSupplyDemand = supplyDemand.length > 0 ? supplyDemand.slice(-18) : SUPPLY_DEMAND
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Supply & Shortage Monitoring</h1>
        <p className="text-sm text-slate-500 mt-0.5">Production capacity vs. predicted demand · Jan 2025 – Jun 2026</p>
      </div>

      {/* Capacity Banner */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total System Capacity", value: "300,000 m³/mo", sub: "85% sustainable = 255,000 m³", color: "#0038A8", bg: "bg-blue-50 border-blue-200" },
          { label: "Current Sep '25 Demand", value: "193,748 m³",    sub: "76.0% of sustainable capacity", color: "#10B981", bg: "bg-emerald-50 border-emerald-200" },
          { label: "Predicted Dry Season Gap", value: "41,800 m³",   sub: "Across 4 critical months (Feb–May '26)", color: "#D32F2F", bg: "bg-red-50 border-red-200" },
        ].map(c => (
          <div key={c.label} className={`rounded-xl border p-4 ${c.bg}`}>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">{c.label}</p>
            <p className="text-2xl font-bold font-mono" style={{ color: c.color }}>{c.value}</p>
            <p className="text-xs text-slate-500 mt-1">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Status Indicator */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-6">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-200" />
          <span className="text-sm font-semibold text-slate-700">Current Status:</span>
          <span className="text-sm font-bold text-emerald-600">Within Capacity</span>
        </div>
        <div className="h-5 w-px bg-slate-200" />
        <div className="text-sm text-slate-600">
          <span className="font-semibold">Days to Next Predicted Deficit:</span>
          <span className="font-bold text-amber-600 ml-1">48 Days (Jan 2026)</span>
        </div>
        <div className="h-5 w-px bg-slate-200" />
        <div className="text-sm text-slate-600">
          <span className="font-semibold">Active Shortage Zones:</span>
          <span className="font-bold text-slate-800 ml-1">0 <span className="text-slate-400 font-normal">(Predicted: 3 by Feb '26)</span></span>
        </div>
      </div>

      {/* Supply vs Demand Chart */}
      <ChartCard title="Supply vs Demand Forecast — Jan 2025 to Jun 2026">
        <div className="mb-3 flex flex-wrap items-center gap-5 text-xs">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-4 h-1 bg-[#10B981] inline-block rounded" />
            Actual Water Supply (Production m³)
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-4 h-1 bg-[#0038A8] inline-block rounded" />
            Sustainable Capacity (m³)
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-4 h-0.5 border-t-2 border-dashed border-[#D32F2F] inline-block" />
            Predicted Demand (m³)
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-4 h-3 bg-[#D32F2F]/10 rounded inline-block border border-[#D32F2F]/20" />
            Shortage Risk Window (Feb–Apr '26)
          </span>
        </div>
        <svg style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }} aria-hidden>
          <defs>
            <linearGradient id="supplyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0038A8" stopOpacity={0.12} />
              <stop offset="100%" stopColor="#0038A8" stopOpacity={0.02} />
            </linearGradient>
          </defs>
        </svg>
        <ResponsiveContainer width="100%" height={330}>
          <ComposedChart data={chartSupplyDemand} margin={{ left: 4, right: 16, top: 4, bottom: 4 }}>
            <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
            <XAxis key="xaxis" dataKey="month" tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
            <YAxis key="yaxis" tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false}
              tickFormatter={v => `${(v/1000).toFixed(0)}k`} domain={[140000, 310000]} />
            <RTooltip key="tooltip" content={(p: any) => <ChartTip {...p} fmt={v => `${v != null ? Number(v).toLocaleString() : "N/A"} m³`} />} />
            <ReferenceArea key="refarea-shortage" x1="Feb '26" x2="Apr '26" fill="#D32F2F" fillOpacity={0.08} label={{ value: "Shortage Zone", fill: "#D32F2F", fontSize: 9 }} />
            
            {/* 1. Actual Water Supply (Real bulk production from Supabase ref_mds_monthly) */}
            <Line
              key="line-actual-supply"
              type="monotone"
              dataKey="actualSupply"
              name="Actual Water Supply m³"
              stroke="#10B981"
              strokeWidth={2.5}
              dot={{ fill: "#10B981", r: 3, strokeWidth: 1.5, stroke: "#fff" }}
              activeDot={{ r: 5 }}
              connectNulls={false}
            />

            {/* 2. Sustainable Supply (Rated operational capacity limit) */}
            <Area
              key="area-supply"
              type="monotone"
              dataKey="supply"
              name="Sustainable Capacity m³"
              stroke="#0038A8"
              strokeWidth={2}
              fill="url(#supplyGrad)"
              activeDot={false}
            />

            {/* 3. Predicted Demand (Forecasted consumption curve) */}
            <Line
              key="line-demand"
              type="monotone"
              dataKey="demand"
              name="Predicted Demand m³"
              stroke="#D32F2F"
              strokeWidth={2}
              strokeDasharray="6 3"
              dot={{ fill: "#D32F2F", r: 2.5, strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Zone shortage forecast */}
      <ChartCard title="Predicted Shortage Severity by Zone — Dry Season 2026">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={[
            { zone: "Zone 1",  gap: 3840 }, { zone: "Zone 2",  gap: 4120 }, { zone: "Zone 15", gap: 3280 },
            { zone: "Zone 7",  gap: 2640 }, { zone: "Zone 17", gap: 1980 }, { zone: "Zone 9",  gap: 1620 },
          ]} margin={{ left: 4, right: 8 }}>
            <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
            <XAxis key="xaxis" dataKey="zone" tick={{ fontSize: 11, fill: "#475569" }} axisLine={false} tickLine={false} />
            <YAxis key="yaxis" tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(1)}k`} />
            <RTooltip key="tooltip" content={(p: any) => <ChartTip {...p} fmt={v => `${v.toLocaleString()} m³`} />} />
            <Bar key="bar-gap" dataKey="gap" name="Projected Deficit m³" fill="#D32F2F" radius={[4, 4, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* ── PRODUCTION SOURCES & ACTIVE RESERVOIR STORAGE GAUGE CARDS ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Water Supply Infrastructure Matrix (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Droplets size={16} className="text-[#0038A8]" />
                Tabaco City Water Supply Infrastructure &amp; Production Sources
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Total Nominal Extraction: 15,500 m³/day (Deep Wells + Gravity Springs)
              </p>
            </div>
            <span className="text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
              4 Production Facilities Active
            </span>
          </div>

          <div className="space-y-3">
            {[
              {
                name: "Mayon Mountain Gravity Springs (Pinagbobong & Buang)",
                type: "Natural Gravity Spring Flow",
                capacity: "1,800 m³/day",
                sharePct: 11.6,
                powerCost: "₱0.00 / kWh",
                specificEnergy: "0.00 kWh/m³",
                status: "100% Operational",
                note: "Uninterruptible gravity discharge; zero grid electricity expense",
                color: "#10B981"
              },
              {
                name: "San Vicente Main Pumping Station PS-01",
                type: "Submersible Deep Well (60 HP)",
                capacity: "6,000 m³/day",
                sharePct: 38.7,
                powerCost: "₱6.20–₱11.80 / kWh (TOU)",
                specificEnergy: "0.38 kWh/m³",
                status: "Duty Pump Running",
                note: "Primary base-load extraction supplying Tabaco Central & Poblacion",
                color: "#0038A8"
              },
              {
                name: "Booster Station A — Panal Intermediate",
                type: "Deep Well & Intermediate Booster",
                capacity: "4,500 m³/day",
                sharePct: 29.0,
                powerCost: "₱6.20–₱11.80 / kWh (TOU)",
                specificEnergy: "0.44 kWh/m³",
                status: "Variable Frequency Drive",
                note: "Feeds Zone 2 and industrial commercial consumers along national highway",
                color: "#3B82F6"
              },
              {
                name: "Booster Station B — Buang High-Elevation",
                type: "High-Head Multi-Stage Booster",
                capacity: "3,200 m³/day",
                sharePct: 20.7,
                powerCost: "₱6.20–₱11.80 / kWh (TOU)",
                specificEnergy: "0.52 kWh/m³",
                status: "Standby Throttled",
                note: "High specific energy; scheduled for evening peak shaving reduction",
                color: "#F59E0B"
              }
            ].map(fac => (
              <div key={fac.name} className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: fac.color }} />
                      {fac.name}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{fac.type}</p>
                  </div>
                  <div className="text-right flex-shrink-0 font-mono">
                    <span className="text-xs font-bold text-slate-900">{fac.capacity}</span>
                    <span className="text-[10px] text-slate-400 ml-1.5 font-normal">({fac.sharePct}%)</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between text-[10px] pt-1.5 border-t border-slate-200/50 gap-2">
                  <span className="text-slate-500">Power: <strong className="text-slate-700">{fac.powerCost}</strong> · Spec. Energy: <strong className="text-slate-700">{fac.specificEnergy}</strong></span>
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.2 rounded border border-emerald-200">{fac.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Elevated Reservoir Storage Level Gauges (5 Cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Activity size={16} className="text-[#0038A8]" />
              Distribution Reservoir Storage Gauges
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Live telemetry: tank volume, head pressure &amp; estimated drawdown time
            </p>
          </div>

          <div className="space-y-4">
            {[
              {
                id: "RES-01",
                name: "San Vicente Elevated Reservoir",
                capacityM3: 2500,
                currentM3: 2200,
                levelPct: 88,
                pressureHeadPsi: 32.4,
                drawdownHours: 14.2,
                status: "OPTIMAL BUFFER",
                color: "#0038A8"
              },
              {
                id: "RES-02",
                name: "Panal Ground Balancing Tank",
                capacityM3: 3800,
                currentM3: 3496,
                levelPct: 92,
                pressureHeadPsi: 28.1,
                drawdownHours: 18.6,
                status: "PRE-FILLED FOR PEAK",
                color: "#10B981"
              },
              {
                id: "RES-03",
                name: "Buang Mountain Break-Pressure Tank",
                capacityM3: 1200,
                currentM3: 936,
                levelPct: 78,
                pressureHeadPsi: 19.8,
                drawdownHours: 8.5,
                status: "MODERATE LEVEL",
                color: "#F59E0B"
              }
            ].map(res => (
              <div key={res.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2.5">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-[#0038A8] bg-blue-100 px-1.5 py-0.5 rounded">
                      {res.id}
                    </span>
                    <h4 className="text-xs font-bold text-slate-800 mt-1">{res.name}</h4>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-base font-bold text-slate-900">{res.levelPct}%</span>
                    <p className="text-[10px] text-slate-400">{res.currentM3} / {res.capacityM3} m³</p>
                  </div>
                </div>

                {/* Animated Level Bar */}
                <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${res.levelPct}%`,
                      backgroundColor: res.color
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] pt-1 border-t border-slate-200/50">
                  <div className="text-slate-500">
                    Pressure Head: <strong className="text-slate-800">{res.pressureHeadPsi} psi</strong>
                  </div>
                  <div className="text-slate-500 text-right">
                    Drawdown Buffer: <strong className="text-emerald-700">{res.drawdownHours}h</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}