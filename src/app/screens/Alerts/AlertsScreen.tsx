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

export function AlertsScreen() {
  const [activeTab, setActiveTab] = useState("all")
  const [dismissed, setDismissed] = useState<Set<number>>(new Set())
  const tabs = [
    { id: "all",      label: "All Alerts",         count: 8 },
    { id: "shortage", label: "Critical Shortages",  count: 2 },
    { id: "nrw",      label: "NRW Outliers",        count: 3 },
    { id: "pump",     label: "Pump Maintenance",    count: 2 },
    { id: "info",     label: "Info",                count: 1 },
  ]
  const allFiltered = activeTab === "all" ? ALERTS_DATA : ALERTS_DATA.filter(a => a.category === activeTab)
  const filtered = allFiltered.filter(a => !dismissed.has(a.id))

  const severityBorderColor = { critical: "#D32F2F", warning: "#F59E0B", info: "#0038A8" } as const
  const SevIcon = ({ s }: { s: "critical" | "warning" | "info" }) => {
    if (s === "critical") return <AlertCircle size={14} className="text-red-500 flex-shrink-0 mt-0.5" />
    if (s === "warning")  return <AlertTriangle size={14} className="text-amber-500 flex-shrink-0 mt-0.5" />
    return <Info size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Alerts & Operational Notifications</h1>
          <p className="text-sm text-slate-500 mt-0.5">Centralized monitoring & escalation hub · ML-flagged anomalies</p>
        </div>
        <button className="flex items-center gap-1.5 text-xs font-medium text-slate-600 border border-slate-200 bg-white rounded-lg px-3 py-2 hover:bg-slate-50 transition-colors">
          <Filter size={12} /> Filter
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-0">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`flex items-center gap-1.5 text-xs font-medium px-3 py-2 border-b-2 transition-all -mb-px ${activeTab === t.id ? "border-[#0038A8] text-[#0038A8]" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t.label}
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${activeTab === t.id ? "bg-[#0038A8] text-white" : "bg-slate-100 text-slate-500"}`}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Alert cards */}
      <div className="space-y-3">
        <AnimatePresence initial={false}>
        {filtered.map(a => (
          <motion.div key={a.id}
            initial={{ opacity: 0, x: -4, height: "auto" }}
            animate={{ opacity: 1, x: 0, height: "auto" }}
            exit={{ opacity: 0, x: 40, height: 0, marginBottom: 0, overflow: "hidden" }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            whileHover={{ y: -2, boxShadow: "0 8px 16px -4px rgba(0,0,0,0.07)" }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
          >
            <div className="flex">
              <div className="w-1 flex-shrink-0" style={{ background: severityBorderColor[a.severity] }} />
              <div className="flex-1 p-5">
                <div className="flex items-start gap-3">
                  <SevIcon s={a.severity} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3 mb-1">
                      <p className="text-sm font-semibold text-slate-900 leading-snug">{a.title}</p>
                      <SeverityBadge severity={a.severity} />
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed mb-3">{a.detail}</p>
                    <div className="flex items-center gap-4 text-[10px] text-slate-400">
                      <span className="flex items-center gap-1"><MapPin size={9} />{a.zone}</span>
                      <span className="flex items-center gap-1"><Clock size={9} />{a.timestamp}</span>
                      <span className="flex items-center gap-1"><Cpu size={9} />{a.algorithm}</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 mt-4 pt-3 border-t border-slate-100">
                  <button className="text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#002D80] px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5">
                    <CheckCheck size={12} /> Approve Adjustment
                  </button>
                  <button className="text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5">
                    <MapPin size={12} /> Dispatch Inspection
                  </button>
                  <button
                    onClick={() => setDismissed(prev => new Set([...prev, a.id]))}
                    className="text-xs text-slate-400 hover:text-slate-600 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors ml-auto"
                  >
                    Dismiss / Log
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
        </AnimatePresence>
        {filtered.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-12 text-slate-400">
            <CheckCircle2 size={32} className="text-emerald-400 mb-3" />
            <p className="text-sm font-medium text-slate-600">All alerts resolved</p>
            <p className="text-xs text-slate-400 mt-1">No active alerts in this category</p>
          </motion.div>
        )}
      </div>
    </div>
  )
}