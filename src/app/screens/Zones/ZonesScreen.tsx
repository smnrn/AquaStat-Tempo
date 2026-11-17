import React, { useState, useEffect, useRef, useMemo, type ReactNode } from "react"
import { createPortal } from "react-dom"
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
  KPICard, ChartCard, ChartTip, StatusBadge, SeverityBadge, MiniSparkline, NRWGauge, useCountUp, nrwColor
} from "../../components/common/CommonUI"
import {
  ZONES, TOP10_ZONES, ANNUAL_TREND, FORECAST_DATA, SUPPLY_DEMAND,
  CUSTOMER_CLASS, ALERTS_DATA, PUMP_SCHEDULE, WEATHER_FORECAST,
  TEMP_DEMAND, TYPHOON_LOG, HEATMAP_MONTHS, HEATMAP_DATA,
  TOP_ACCOUNTS, ALLOC_DIRECTIVES
} from "../../constants/mockData"
import { CustomerClassDrilldownModal } from "../../components/modals/CustomerClassDrilldownModal"
import { TelemetryDiagnosticModal } from "../../components/modals/TelemetryDiagnosticModal"
import { ZONE_TELEMETRY, TELEMETRY_SUMMARY } from "../../constants/telemetryData"
import { useWeatherData, calcDemandDelta } from "../../hooks/useWeatherData"

export function ZonesScreen({ initialZoneId, onClearInitialZone }: { initialZoneId?: number | null; onClearInitialZone?: () => void }) {
  const { zones: ZONES, kpi } = useDashboard()
  const [selectedZone, setSelectedZone] = useState<typeof ZONES[0] | null>(null)
  const [filterQuery, setFilterQuery] = useState("")
  const [isTelemetryModalOpen, setIsTelemetryModalOpen] = useState(false)

  useEffect(() => {
    if (initialZoneId) {
      const found = ZONES.find(z => z.id === initialZoneId)
      if (found) {
        setSelectedZone(found)
        onClearInitialZone?.()
      }
    }
  }, [initialZoneId, ZONES, onClearInitialZone])

  const filteredZones = filterQuery.trim() === ""
    ? ZONES
    : ZONES.filter(z => {
        const q = filterQuery.toLowerCase()
        return (
          z.name.toLowerCase().includes(q) ||
          `zone ${z.id}`.toLowerCase().includes(q) ||
          `z${z.id}`.toLowerCase().includes(q)
        )
      })

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Service Zone Analysis</h1>
          <p className="text-sm text-slate-500 mt-0.5">Granular consumption profiling · {ZONES.length} service zones · {kpi.latestMonth || "Dec 2025"}</p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setIsTelemetryModalOpen(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
            title="View hardware telemetry diagnostics, packet drop rates, and sensor gap timeline"
          >
            <Radio size={13} className="text-emerald-600 animate-pulse" />
            <span>Telemetry ({TELEMETRY_SUMMARY.overallConfidence}%)</span>
          </button>
          <div className="relative max-w-xs w-full">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filterQuery}
              onChange={e => setFilterQuery(e.target.value)}
              placeholder="Filter by zone (e.g. Zone 1, Zone 2)..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#0038A8] focus:ring-2 focus:ring-[#0038A8]/10 transition-all shadow-2xs"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {filteredZones.map(z => {
          const telemetry = ZONE_TELEMETRY.find(t => t.zoneId === z.id)
          return (
            <motion.div key={z.id}
              whileHover={{ y: -3, boxShadow: "0 8px 20px -4px rgba(0,0,0,0.10)" }}
              transition={{ duration: 0.18 }}
              onClick={() => setSelectedZone(prev => prev?.id === z.id ? null : z)}
              className={`bg-white rounded-xl border p-4 cursor-pointer transition-all ${
                selectedZone?.id === z.id
                  ? "border-[#0038A8] ring-2 ring-[#0038A8]/20 shadow-md"
                  : "border-slate-200 shadow-sm hover:border-[#0038A8]/30"
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">DMA {String(z.id).padStart(2,"0")}</span>
                  <p className="text-sm font-bold text-slate-900 mt-0.5 leading-tight">{z.name}</p>
                </div>
                <StatusBadge status={z.status} nrw={z.nrw} />
              </div>
              <p className="text-lg font-bold font-mono text-slate-900">{(z.consumption/1000).toFixed(1)}k <span className="text-xs font-normal text-slate-400">m³</span></p>
              <div className="mt-2 flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-slate-500">{z.accounts.toLocaleString()} accounts</p>
                  <p className="text-[10px] text-slate-400">NRW: <span className={z.nrw >= 20.0 ? "text-red-500 font-semibold" : z.nrw >= 15.0 ? "text-amber-500" : "text-emerald-500"}>{z.nrw}%</span></p>
                </div>
                <MiniSparkline data={z.trend} color={z.nrw >= 20.0 ? "#EF4444" : z.nrw >= 15.0 ? "#F59E0B" : "#10B981"} />
              </div>
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                <span className="flex items-center gap-1 text-slate-500 font-mono">
                  <span className={`w-1.5 h-1.5 rounded-full ${telemetry?.status === "LIVE" ? "bg-emerald-500" : telemetry?.status === "IMPUTED" ? "bg-amber-400 animate-pulse" : "bg-red-500"}`}></span>
                  {telemetry?.status === "LIVE" ? "Live RTU" : telemetry?.status === "IMPUTED" ? "Kalman Imputed" : "Offline Fallback"}
                </span>
                <span className="font-mono text-slate-400">{telemetry?.confidence}%</span>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Zone Detail Slide-Over Drawer — rendered via portal to escape overflow-hidden ancestors */}
      {typeof document !== "undefined" && createPortal(
      <AnimatePresence>
        {selectedZone && (() => {
          const z = selectedZone
          const c = nrwColor(z.nrw)
          const nrwLoss = Math.round(z.consumption * z.nrw / (100 - z.nrw))
          const tel = ZONE_TELEMETRY.find(t => t.zoneId === z.id)
          return (
            <>
              {/* Subtle backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedZone(null)}
                className="fixed inset-0 bg-slate-900/15 backdrop-blur-[1px] z-40 transition-opacity"
              />
              <motion.div
                key={z.id}
                initial={{ x: 380, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 380, opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 28 }}
                className="fixed right-0 bottom-0 w-full sm:w-96 bg-white border-l border-slate-200 shadow-2xl z-50 overflow-y-auto flex flex-col"
                style={{ top: "3.5rem" }}
              >
                {/* Header */}
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur z-10">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">DMA {String(z.id).padStart(2, "0")}</span>
                      <StatusBadge status={z.status} nrw={z.nrw} />
                    </div>
                    <h2 className="text-base font-bold text-slate-900 mt-0.5">{z.name}</h2>
                    <p className="text-[11px] text-slate-500">Detailed Operational Drill-Down</p>
                  </div>
                  <button
                    onClick={() => setSelectedZone(null)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    aria-label="Close drawer"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Content */}
                <div className="p-5 space-y-5 flex-1">
                  {/* Hero Metric Banner */}
                  <div className="rounded-xl p-4 text-center border" style={{ background: c.bg, borderColor: c.border }}>
                    <p className="text-4xl font-bold font-mono leading-none" style={{ color: c.text }}>{z.nrw}%</p>
                    <p className="text-[11px] mt-1.5 font-medium" style={{ color: c.text }}>
                      NRW Rate · LWUA Target ≤20.0%
                    </p>
                  </div>

                  {/* Demographics & Active Connections */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Zone Demographics</h3>
                    {[
                      { label: "Active Connections", value: `${z.accounts.toLocaleString()} accounts`, hi: false },
                      { label: "Service Population", value: `${z.population.toLocaleString()} residents`, hi: false },
                      { label: "Monthly Billed Volume", value: `${z.consumption.toLocaleString()} m³`, hi: false },
                      { label: "Est. Physical Water Loss", value: `${nrwLoss.toLocaleString()} m³`, hi: z.nrw >= 20.0 },
                      { label: "Est. Revenue Loss", value: `₱${Math.round(nrwLoss * 24).toLocaleString()}/mo`, hi: z.nrw >= 20.0 },
                      { label: "Hardware Status", value: z.status.toUpperCase(), hi: z.status === "critical" || z.nrw >= 20.0 },
                    ].map(r => (
                      <div key={r.label} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                        <span className="text-xs text-slate-500">{r.label}</span>
                        <span className={`font-mono text-xs font-bold ${r.hi ? "text-red-500" : "text-slate-800"}`}>{r.value}</span>
                      </div>
                    ))}
                  </div>

                  {/* Live RTU Telemetry Section */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Live RTU Telemetry</h3>
                      <span className="text-[10px] font-mono font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {tel?.confidence ?? 95}% Confidence
                      </span>
                    </div>
                    {[
                      {
                        label: "Telemetry Mode",
                        value: `${tel?.status === "LIVE" ? "Live RTU" : tel?.status === "IMPUTED" ? "Kalman Imputed" : "Offline Fallback"} (${tel?.confidence ?? 95}%)`,
                        hi: tel?.status === "OFFLINE"
                      },
                      { label: "RTU Device Model", value: tel?.deviceModel ?? "SCADA-RTU-800", hi: false },
                      { label: "Transmission Protocol", value: tel?.protocol ?? "Modbus TCP over IPsec", hi: false },
                      { label: "Telemetry Latency", value: tel?.latency ?? "320 ms", hi: false },
                      { label: "Signal Strength (RSSI)", value: tel?.rssi ?? "-68 dBm", hi: false },
                      { label: "RTU Battery Status", value: tel?.batteryStatus ?? "98% (Float)", hi: false },
                    ].map(t => (
                      <div key={t.label} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                        <span className="text-xs text-slate-500">{t.label}</span>
                        <span className={`font-mono text-xs font-semibold ${t.hi ? "text-red-500" : "text-slate-700"}`}>{t.value}</span>
                      </div>
                    ))}
                  </div>

                  {/* 6-Month Trend */}
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">6-Month Consumption Trend</p>
                    <ResponsiveContainer width="100%" height={150}>
                      <AreaChart data={(z.trend ?? []).map((v, i) => { const months = ["Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec","Jan","Feb","Mar"]; return { month: months[i % months.length], v }; })}>
                        <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                        <XAxis key="xaxis" dataKey="month" tick={{ fontSize: 9, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
                        <YAxis key="yaxis" tick={{ fontSize: 9, fill: "#94A3B8" }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} width={28} />
                        <RTooltip key="tooltip" content={(p: any) => <ChartTip {...p} fmt={v => `${v.toLocaleString()} m³`} />} />
                        <Area key="area-trend" type="monotone" dataKey="v" name="Consumption m³" stroke={c.fill} strokeWidth={2} fill={c.fill} fillOpacity={0.12} dot={{ fill: c.fill, r: 3, strokeWidth: 0 }} activeDot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </motion.div>
            </>
          )
        })()}
      </AnimatePresence>
      , document.body)}

      {/* Hardware Telemetry Diagnostics Modal */}
      <TelemetryDiagnosticModal
        isOpen={isTelemetryModalOpen}
        onClose={() => setIsTelemetryModalOpen(false)}
      />
    </div>
  )
}