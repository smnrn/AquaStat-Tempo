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
import { ZONE_TELEMETRY } from "../../constants/telemetryData"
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
        const bg = ZONE_BARANGAY_MAP[z.id] || ""
        const q = filterQuery.toLowerCase()
        return (
          z.name.toLowerCase().includes(q) ||
          `zone ${z.id}`.toLowerCase().includes(q) ||
          bg.toLowerCase().includes(q)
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
            <span>Telemetry (96.2%)</span>
          </button>
          <div className="relative max-w-xs w-full">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filterQuery}
              onChange={e => setFilterQuery(e.target.value)}
              placeholder="Filter barangay (e.g. Panal, Tagas, San Roque)..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#0038A8] focus:ring-2 focus:ring-[#0038A8]/10 transition-all shadow-2xs"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {filteredZones.map(z => {
          const barangayName = ZONE_BARANGAY_MAP[z.id] || z.name
          const telemetry = ZONE_TELEMETRY.find(t => t.zoneId === z.id)
          return (
            <motion.div key={z.id}
              whileHover={{ y: -3, boxShadow: "0 8px 20px -4px rgba(0,0,0,0.10)" }}
              transition={{ duration: 0.18 }}
              onClick={() => setSelectedZone(z)}
              className={`bg-white rounded-xl border p-4 cursor-pointer transition-all ${
                selectedZone?.id === z.id
                  ? "border-[#0038A8] ring-2 ring-[#0038A8]/20 shadow-md"
                  : "border-slate-200 shadow-sm hover:border-[#0038A8]/30"
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Zone {String(z.id).padStart(2,"0")}</span>
                  <p className="text-xs font-semibold text-slate-800 mt-0.5 leading-tight">{barangayName}</p>
                </div>
                <StatusBadge status={z.status} />
              </div>
              <p className="text-lg font-bold font-mono text-slate-900">{(z.consumption/1000).toFixed(1)}k <span className="text-xs font-normal text-slate-400">m³</span></p>
              <div className="mt-2 flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-slate-500">{z.accounts.toLocaleString()} accounts</p>
                  <p className="text-[10px] text-slate-400">NRW: <span className={z.nrw > 20 ? "text-red-500 font-semibold" : z.nrw > 15 ? "text-amber-500" : "text-emerald-500"}>{z.nrw}%</span></p>
                </div>
                <MiniSparkline data={z.trend} color={z.status === "critical" ? "#EF4444" : z.status === "warning" ? "#F59E0B" : "#10B981"} />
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

      {/* Zone drill-down panel */}
      {selectedZone && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl border border-[#0038A8]/20 shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-[#0038A8]/3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Zone {selectedZone.id} — {ZONE_BARANGAY_MAP[selectedZone.id] || selectedZone.name} · Detailed Drill-Down
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{selectedZone.accounts.toLocaleString()} connections · Pop. {selectedZone.population.toLocaleString()}</p>
            </div>
            <button onClick={() => setSelectedZone(null)} className="text-slate-400 hover:text-slate-600 text-xs flex items-center gap-1 border border-slate-200 rounded-lg px-3 py-1.5 hover:bg-slate-50 transition-colors">
              Close ×
            </button>
          </div>
          <div className="p-6 grid grid-cols-3 gap-5">
            <div className="col-span-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">6-Month Consumption Trend</p>
              <ResponsiveContainer width="100%" height={160}>
                <AreaChart data={selectedZone.trend.map((v, i) => ({ month: ["Apr","May","Jun","Jul","Aug","Sep"][i], v }))}>
                  <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis key="xaxis" dataKey="month" tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
                  <YAxis key="yaxis" tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                  <RTooltip key="tooltip" content={(p: any) => <ChartTip {...p} fmt={v => `${v.toLocaleString()} m³`} />} />
                  <Area key="area-trend" type="monotone" dataKey="v" name="Consumption m³" stroke="#0038A8" strokeWidth={2} fill="#0038A8" fillOpacity={0.1} dot={{ fill: "#0038A8", r: 3, strokeWidth: 0 }} activeDot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-3">
              {(() => {
                const tel = ZONE_TELEMETRY.find(t => t.zoneId === selectedZone.id)
                return [
                  { label: "Monthly Volume", value: `${selectedZone.consumption.toLocaleString()} m³`, hi: false },
                  { label: "NRW Rate",       value: `${selectedZone.nrw}%`,                          hi: selectedZone.nrw > 20 },
                  { label: "Active Accounts",value: selectedZone.accounts.toLocaleString(),           hi: false },
                  { label: "Population",     value: selectedZone.population.toLocaleString(),         hi: false },
                  { label: "Hardware Status",value: selectedZone.status.toUpperCase(),                hi: selectedZone.status === "critical" },
                  { label: "Telemetry Feed", value: `${tel?.status === "LIVE" ? "Live RTU" : tel?.status === "IMPUTED" ? "Kalman Imputed" : "Offline Fallback"} (${tel?.confidence || 95}%)`, hi: tel?.status === "OFFLINE" },
                ].map(s => (
                  <div key={s.label} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                    <span className="text-xs text-slate-500">{s.label}</span>
                    <span className={`font-mono text-xs font-semibold ${s.hi ? "text-red-500" : "text-slate-800"}`}>{s.value}</span>
                  </div>
                ))
              })()}
            </div>
          </div>
        </motion.div>
      )}

      {/* Hardware Telemetry Diagnostics Modal */}
      <TelemetryDiagnosticModal
        isOpen={isTelemetryModalOpen}
        onClose={() => setIsTelemetryModalOpen(false)}
      />
    </div>
  )
}