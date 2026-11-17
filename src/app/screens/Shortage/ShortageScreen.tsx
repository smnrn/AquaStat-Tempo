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
  const { supplyDemand, kpi, reservoirs, isLive } = useDashboard()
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
                Total Nominal Extraction: 21,688 m³/day (8 Deep Wells + 3 Gravity Springs)
              </p>
            </div>
            <span className="text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
              11 Active · 1 Standby Facility
            </span>
          </div>

                              <div className="space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
            {[
              {
                code: "SPR-02",
                name: "SPR-02 · San Isidro (Boring) Spring",
                location: "Brgy. San Isidro",
                schedule: "24/7 Continuous Natural Gravity Flow",
                type: "Natural Gravity Spring Flow",
                capacity: "3,196.80 m³/day",
                flowRate: "83.91 m³/hr",
                sharePct: 14.7,
                powerCost: "₱0.00 / kWh",
                specificEnergy: "0.00 kWh/m³",
                status: "100% Operational (Gravity)",
                note: "Uninterruptible zero-energy base load discharge feeding San Isidro, Mariroc, and central grid (Sep 2026: 49,550 m³)",
                color: "#10B981"
              },
              {
                code: "SPR-01",
                name: "SPR-01 · Basagan Spring",
                location: "Brgy. Basagan",
                schedule: "24/7 Continuous Natural Gravity Flow",
                type: "Natural Gravity Spring Flow",
                capacity: "2,592.00 m³/day",
                flowRate: "67.16 m³/hr",
                sharePct: 12.0,
                powerCost: "₱0.00 / kWh",
                specificEnergy: "0.00 kWh/m³",
                status: "100% Operational (Gravity)",
                note: "High-elevation gravity main feeding Upper Tabaco sectors at zero electricity cost (Sep 2026: 33,870 m³)",
                color: "#10B981"
              },
              {
                code: "SPR-03",
                name: "SPR-03 · Nagsipit Spring",
                location: "Brgy. Mariroc",
                schedule: "24/7 Continuous Natural Gravity Flow",
                type: "Natural Gravity Spring Flow",
                capacity: "2,400.00 m³/day",
                flowRate: "40.73 m³/hr",
                sharePct: 11.1,
                powerCost: "₱0.00 / kWh",
                specificEnergy: "0.00 kWh/m³",
                status: "100% Operational (Gravity)",
                note: "Gravity transmission supplying Mariroc and auxiliary junction at zero power expense (Sep 2026: 16,677 m³)",
                color: "#10B981"
              },
              {
                code: "PMP-06",
                name: "PMP-06 · San Antonio no. 2 Pumping Station",
                location: "Brgy. San Antonio",
                schedule: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
                type: "Deep Well (Submersible)",
                capacity: "3,746.97 m³/day",
                flowRate: "117.18 m³/hr",
                sharePct: 17.3,
                powerCost: "₱6.20–₱11.80 / kWh (TOU)",
                specificEnergy: "0.39 kWh/m³",
                status: "Duty Pump Running",
                note: "Primary transmission line via 150-200mm trunk to Karangahan/Poblacion grid (Sep 2026: 83,946 m³)",
                color: "#0038A8"
              },
              {
                code: "PMP-05",
                name: "PMP-05 · San Antonio no. 1 Pumping Station",
                location: "Brgy. San Antonio",
                schedule: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
                type: "Deep Well (Submersible)",
                capacity: "2,838.00 m³/day",
                flowRate: "82.09 m³/hr",
                sharePct: 13.1,
                powerCost: "₱6.20–₱11.80 / kWh (TOU)",
                specificEnergy: "0.39 kWh/m³",
                status: "Duty Pump Running",
                note: "Main trunk line extraction supplying central commercial and domestic distribution (Sep 2026: 82,970 m³)",
                color: "#0038A8"
              },
              {
                code: "PMP-02",
                name: "PMP-02 · Karangahan Pumping Station",
                location: "Karangahan Blvd.",
                schedule: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
                type: "Deep Well (Submersible)",
                capacity: "2,470.67 m³/day",
                flowRate: "92.69 m³/hr",
                sharePct: 11.4,
                powerCost: "₱6.20–₱11.80 / kWh (TOU)",
                specificEnergy: "0.39 kWh/m³",
                status: "Duty Pump Running",
                note: "Karangahan Blvd. 200-300mm PVC main spine feeding Panal, Bombon, Tayhi, Cormidal (Sep 2026: 69,700 m³)",
                color: "#2563EB"
              },
              {
                code: "PMP-01",
                name: "PMP-01 · Bongabong Pumping Station",
                location: "Brgy. Bongabong",
                schedule: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
                type: "Deep Well (Submersible)",
                capacity: "1,599.83 m³/day",
                flowRate: "44.57 m³/hr",
                sharePct: 7.4,
                powerCost: "₱6.20–₱11.80 / kWh (TOU)",
                specificEnergy: "0.41 kWh/m³",
                status: "Duty Pump Running",
                note: "Dedicated sector feed for Brgy. Bongabong, Mariroc, and southern interconnection (Sep 2026: 22,023 m³)",
                color: "#3B82F6"
              },
              {
                code: "PMP-07",
                name: "PMP-07 · San Antonio no. 3 Pumping Station",
                location: "Brgy. San Antonio",
                schedule: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
                type: "Deep Well (Submersible)",
                capacity: "1,129.70 m³/day",
                flowRate: "29.22 m³/hr",
                sharePct: 5.2,
                powerCost: "₱6.20–₱11.80 / kWh (TOU)",
                specificEnergy: "0.39 kWh/m³",
                status: "Operational (Energized 2026)",
                note: "Brgy. San Antonio / Brgy. Vicente auxiliary main grid support (Sep 2026: 33,891 m³)",
                color: "#6366F1"
              },
              {
                code: "PMP-03",
                name: "PMP-03 · Pinagbobong Pumping Station",
                location: "Brgy. Pinagbobong",
                schedule: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
                type: "Deep Well (Submersible)",
                capacity: "773.80 m³/day",
                flowRate: "24.05 m³/hr",
                sharePct: 3.6,
                powerCost: "₱6.20–₱11.80 / kWh (TOU)",
                specificEnergy: "0.42 kWh/m³",
                status: "Operational (Sector Duty)",
                note: "Dedicated sector feed for Brgy. Pinagbobong, Matagbak, and Bangkilingan (Sep 2026: 15,531 m³)",
                color: "#8B5CF6"
              },
              {
                code: "PMP-09",
                name: "PMP-09 · San Vicente Pumping Station",
                location: "Brgy. San Vicente",
                schedule: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
                type: "Deep Well (Submersible)",
                capacity: "609.83 m³/day",
                flowRate: "16.58 m³/hr",
                sharePct: 2.8,
                powerCost: "₱6.20–₱11.80 / kWh (TOU)",
                specificEnergy: "0.40 kWh/m³",
                status: "Operational (Energized 2026)",
                note: "Brgy. San Vicente and Brgy. Matagbak distribution line feed (Sep 2026: 11,724 m³)",
                color: "#A855F7"
              },
              {
                code: "PMP-08",
                name: "PMP-08 · San Carlos Pumping Station",
                location: "Brgy. San Carlos",
                schedule: "4:00 AM – 12:00 NN · Mon–Sat (Sun Off · 8h/d)",
                type: "Deep Well (Submersible)",
                capacity: "330.00 m³/day",
                flowRate: "11.71 m³/hr",
                sharePct: 1.5,
                powerCost: "₱6.20–₱11.80 / kWh (TOU)",
                specificEnergy: "0.44 kWh/m³",
                status: "Operational (Coastal Feed)",
                note: "Northern coastal sector feed for San Carlos, Pawa, and Bariw/Malinao (Sep 2026: 9,643 m³)",
                color: "#D946EF"
              },
              {
                code: "PMP-04",
                name: "PMP-04 · Quinastillojan Pumping Station",
                location: "Brgy. Quinastillojan",
                schedule: "Standby / Inactive (0h/d)",
                type: "Deep Well (Submersible)",
                capacity: "0.00 m³/day",
                flowRate: "0.00 m³/hr",
                sharePct: 0.0,
                powerCost: "₱0.00 / kWh",
                specificEnergy: "0.00 kWh/m³",
                status: "Standby / Inactive (0 m³/d)",
                note: "Inactive reserve standby asset per official TCWD 2026 records; 0 m³/day rated capacity",
                color: "#94A3B8"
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
                    {fac.schedule && (
                      <span className="inline-block text-[9px] font-semibold text-slate-600 bg-slate-200/70 border border-slate-300/60 px-1.5 py-0.5 rounded mt-1">
                        ⏱ {fac.schedule}
                      </span>
                    )}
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
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Activity size={16} className="text-[#0038A8]" />
                Distribution Reservoir Storage Gauges
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Live telemetry: tank volume, head pressure &amp; estimated drawdown time
              </p>
            </div>
            <span className="text-[10px] font-mono font-semibold bg-blue-50 text-[#0038A8] border border-blue-200 px-2 py-0.5 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {isLive ? "Live Supabase" : "Telemetry Fleet"}
            </span>
          </div>

          <div className="space-y-4">
            {(reservoirs && reservoirs.length > 0 ? reservoirs : []).map(res => {
              const statusColorClass =
                res.status === "OPTIMAL BUFFER"
                  ? "bg-blue-50 text-blue-700 border-blue-200"
                  : res.status === "PRE-FILLED FOR PEAK"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : res.status === "MODERATE LEVEL"
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-red-50 text-red-700 border-red-200";

              const barColor =
                res.levelPct >= 85 ? "#0038A8" : res.levelPct >= 70 ? "#10B981" : res.levelPct >= 50 ? "#F59E0B" : "#D32F2F";

              return (
                <div key={res.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold text-[#0038A8] bg-blue-100 px-1.5 py-0.5 rounded">
                          {res.id}
                        </span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${statusColorClass}`}>
                          {res.status}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-800 mt-1">{res.name}</h4>
                      <p className="text-[10px] text-slate-400 font-medium">{res.sector}</p>
                    </div>
                    <div className="text-right font-mono">
                      <span className="text-base font-bold text-slate-900">{res.levelPct}%</span>
                      <p className="text-[10px] text-slate-400">{res.currentM3.toLocaleString()} / {res.capacityM3.toLocaleString()} m³</p>
                    </div>
                  </div>

                  {/* Animated Level Bar */}
                  <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden p-0.5">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.max(0, res.levelPct))}%`,
                        backgroundColor: barColor
                      }}
                    />
                  </div>

                  {/* Telemetry Metrics Grid */}
                  <div className="grid grid-cols-2 gap-2 text-[10px] pt-1 border-t border-slate-200/50">
                    <div className="text-slate-500">
                      Pressure Head: <strong className="text-slate-800">{res.pressureHeadPsi} psi</strong>
                    </div>
                    <div className="text-slate-500 text-right">
                      Drawdown Buffer: <strong className={res.drawdownHours < 8 ? "text-amber-600 font-bold" : "text-emerald-700"}>{res.drawdownHours}h</strong>
                    </div>
                  </div>

                  {/* Database-Driven Real Inflow & Demand Balances */}
                  <div className="flex flex-wrap items-center justify-between text-[9px] pt-1 border-t border-dashed border-slate-200 text-slate-400 font-mono">
                    <span>Inflow: <strong className="text-slate-600 font-semibold">{res.dailyInflowM3.toLocaleString()} m³/d</strong></span>
                    <span>Demand: <strong className="text-slate-600 font-semibold">{res.dailyDemandM3.toLocaleString()} m³/d</strong></span>
                    <span className="truncate max-w-[130px]" title={res.connectedSources.join(', ')}>
                      Fed: {res.connectedSources.join(', ')}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  )
}