import React, { useState, useEffect, useRef, useMemo, type ReactNode } from "react"
import { motion, AnimatePresence } from "motion/react"
import { toast } from "sonner"
import {
  LayoutDashboard, BarChart3, TrendingUp, Droplets, CloudSun, Map,
  Grid3x3, Zap, Bell, Download, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Search, Menu,
  RefreshCw, Eye, EyeOff, AlertTriangle, Info, Clock, User, Lock,
  Shield, ArrowUpRight, ArrowDownRight, CheckCircle2, AlertCircle,
  Filter, Calendar, FileText, Database, Printer,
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
import { TCWDPrintableReportModal } from "../../components/modals/TCWDPrintableReportModal"
import { useWeatherData, calcDemandDelta } from "../../hooks/useWeatherData"

// ── SCREEN: EXPORT ─────────────────────────────────────────────────────────
type ExportRecord = { id: number; title: string; format: string; size: string; timestamp: Date }

const REPORT_PREVIEWS: Record<string, { title: string; body: ReactNode }> = {
  demand: {
    title: "AquaStat DSS · Demand Forecast Report — Tabaco City Water District",
    body: (
      <>
        Ensemble ML models (SARIMA + LSTM) project total Q4 2025 consumption at{" "}
        <span className="font-semibold text-[#0038A8]">196,400 m³</span>, a{" "}
        <span className="font-semibold">+1.4% uplift</span> over Q3 baseline. Peak demand is forecast in{" "}
        <span className="font-semibold">April 2026</span> (Zone 1: +18% variance, Zone 2: +21% variance).<br /><br />
        The dry season window (Feb–May 2026) carries a projected supply deficit of{" "}
        <span className="font-semibold text-red-500">41,800 m³/month</span>. Model MAPE is 3.24% with 94.2% spike-prediction confidence for Zone 1.
        Immediate trigger-based alerts are recommended for February 2026.
      </>
    ),
  },
  nrw: {
    title: "AquaStat DSS · NRW Assessment Report — Tabaco City Water District",
    body: (
      <>
        System-wide Non-Revenue Water stands at <span className="font-semibold text-red-500">28.0%</span>,
        exceeding the LWUA benchmark of 20% by <span className="font-semibold">8 percentage points</span>.
        Six zones exceed the critical threshold: Zone 2 (27.0%), Zone 1 (24.2%), Zone 9 (22.1%),
        Zone 15 (21.8%), Zone 7 (20.9%), and Zone 12 (20.3%).<br /><br />
        Estimated monthly revenue loss from NRW:{" "}
        <span className="font-semibold text-red-500">₱1,240,000</span>.
        Priority pipe rehabilitation in Zones 1 and 2 is projected to recover{" "}
        <span className="font-semibold text-emerald-600">4.2% NRW within 90 days</span>.
      </>
    ),
  },
  monthly: {
    title: "AquaStat DSS · Monthly Operations Summary — September 2025",
    body: (
      <>
        September 2025 consumption: <span className="font-semibold text-[#0038A8]">193,748 m³</span> (+1.1% MoM).
        Total billed revenue: <span className="font-semibold">₱5,184,230</span>. Average revenue per account: ₱194.
        Pump schedule adherence: <span className="font-semibold text-emerald-600">91.4%</span>.<br /><br />
        Active service connections: 26,720 across 21 zones.
        Three pressure alerts logged in Zone 7 (resolved within SLA).
        No supply disruptions exceeding 4 hours were recorded.
        LP optimization saved <span className="font-semibold text-emerald-600">₱84,350</span> in pump energy costs.
      </>
    ),
  },
  audit: {
    title: "AquaStat DSS · Custom Query Audit Export — Tabaco City Water District",
    body: (
      <>
        Audit scope: All 21 service zones, Jan–Sep 2025. Records queried:{" "}
        <span className="font-semibold">217,440 billing transactions</span>, 8,760 hourly meter readings,
        and 1,247 maintenance work orders.<br /><br />
        Data integrity check: <span className="font-semibold text-emerald-600">99.8% complete</span> (427 missing meter reads in Zone 11 — flagged for field verification).
        Export includes raw meter data, NRW reconciliation sheets, and full audit trail
        suitable for LWUA submission.
      </>
    ),
  },
}

export function ExportScreen() {
  const [reportType, setReportType] = useState<string | null>(null)
  const [format, setFormat] = useState<string | null>(null)
  const [startDate, setStartDate] = useState("2025-01-01")
  const [endDate, setEndDate] = useState("2025-09-30")
  const [zones, setZones] = useState("all")
  const [notes, setNotes] = useState<string>("")
  const [signatory, setSignatory] = useState<string>("Noel Bien")
  const [designation, setDesignation] = useState<string>("System Administrator · TCWD")
  const [generating, setGenerating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [history, setHistory] = useState<ExportRecord[]>([])
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false)
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const nextId = useRef(1)

  const reportTypes = [
    { id: "demand",  title: "Demand Forecast Report",    icon: TrendingUp, desc: "SARIMA/LSTM model outputs, spike predictions, Q4 '25–Q2 '26 horizon" },
    { id: "nrw",     title: "NRW Assessment Report",     icon: Map,        desc: "Zone-level NRW analysis, hotspot identification, recovery projections" },
    { id: "monthly", title: "Monthly Operations Summary",icon: BarChart3,  desc: "Full operational KPIs, consumption, revenue, pump schedule adherence" },
    { id: "audit",   title: "Custom Query Audit",        icon: Database,   desc: "Ad-hoc filtered data export for regulatory or internal audit purposes" },
  ]

  const formats = [
    { id: "pdf",  label: "PDF",   icon: FileText, desc: "Executive slide & document layout", ext: "pdf",  size: () => `${(1.2 + Math.random() * 2.4).toFixed(1)} MB` },
    { id: "csv",  label: "CSV",   icon: Database, desc: "Raw data tabular export",            ext: "csv",  size: () => `${(80 + Math.random() * 120).toFixed(0)} KB` },
    { id: "xlsx", label: "Excel", icon: BarChart3, desc: ".xlsx formatted workbooks",         ext: "xlsx", size: () => `${(0.4 + Math.random() * 0.8).toFixed(1)} MB` },
  ]

  const NOTE_PRESETS = [
    {
      label: "Q1 2026 Peak Season Action Directive",
      text: "Directives approved for TCWD Board Action: (1) Pre-fill elevated storage reservoirs at 100% capacity during Off-Peak tariff block (22:00-06:00). (2) Throttle deep-well pumps during Evening Peak (18:00-22:00) to shave ₱656,100/mo in electricity tariffs. (3) Stage mobile water tankers for priority supply in Zones 1 and 2."
    },
    {
      label: "LWUA NRW Compliance Milestone",
      text: "Board Resolution Compliance Note: System NRW at 28.0% exceeds the 20.0% LWUA threshold. Acoustic leak sweeps in Zone 2 DMA successfully recovered an estimated 4.2% physical losses. Field inspection of Cluster 4 delinquent accounts scheduled for next cycle."
    },
    {
      label: "Pumping Dispatch & Engineering Caveat",
      text: "Engineering Advisory: San Antonio no. 2 (PMP-06) deep well scheduled for routine submersible impeller servicing on Oct 18. San Antonio no. 1 (PMP-05) and Karangahan (PMP-02) will absorb intermediate hydraulic grid flow under standard operating tariffs."
    }
  ]

  const canGenerate = reportType && format && !generating
  const preview = reportType ? REPORT_PREVIEWS[reportType] : null

  const handleCopyMemo = () => {
    if (!reportType) {
      toast.error("Please select a report type first")
      return
    }
    const rt = reportTypes.find(r => r.id === reportType)
    const memoText = `======================================================================
AQUASTAT TCWD DECISION SUPPORT SYSTEM · OFFICIAL EXECUTIVE BOARD BRIEF
Tabaco City Water District · Department of Operations & Analytics
======================================================================
Document: ${rt?.title || "Executive Briefing"}
Reporting Period: ${startDate} to ${endDate}
Geographic Scope: ${zones === "all" ? "All 21 Service Zones" : zones.toUpperCase()}
Report Signatory: ${signatory} (${designation})
Generated On: ${new Date().toLocaleDateString("en-PH", { weekday: "long", year: "numeric", month: "long", day: "numeric" })} at ${new Date().toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })} PHT

----------------------------------------------------------------------
1. AUTOMATED PREDICTIVE & PRESCRIPTIVE SUMMARY
----------------------------------------------------------------------
${rt?.id === "demand" ? "Ensemble ML models (SARIMA + LSTM) project total Q4 2025 consumption at 196,400 m³ (+1.4% MoM). Peak dry season demand arrives April 2026 with an anticipated deficit of 41,800 m³/mo in Zones 1 and 2 (Model MAPE: 3.24%)." : rt?.desc}

----------------------------------------------------------------------
2. EXECUTIVE ANNOTATIONS & OPERATIONAL DIRECTIVES (§1.3.2 Objective 1)
----------------------------------------------------------------------
${notes.trim() ? notes : "No manual notes or operational caveats entered by the operator."}

----------------------------------------------------------------------
3. COMPLIANCE & AUTHORIZATION
----------------------------------------------------------------------
Submitted to: General Manager & TCWD Board of Directors
Status: APPROVED FOR DISTRIBUTION AND LWUA SUBMISSION
======================================================================`

    navigator.clipboard.writeText(memoText)
    toast.success("Executive Board Memo copied to clipboard!", {
      description: `Includes automated analytics and notes signed by ${signatory}.`
    })
  }

  const triggerCsvDownload = (customTitle?: string) => {
    const rt = reportTypes.find(r => r.id === reportType)
    const reportTitle = customTitle || rt?.title || "Custom Water District Report"
    const lines: string[] = []
    lines.push(`"TABACO CITY WATER DISTRICT - AQUASTAT DSS OFFICIAL REPORT"`)
    lines.push(`"Document","${reportTitle}"`)
    lines.push(`"Reporting Period","${startDate} to ${endDate}"`)
    lines.push(`"Geographic Scope","${zones === "all" ? "All 20 Service Zones" : zones.toUpperCase()}"`)
    lines.push(`"Authorized Signatory","${signatory} (${designation})"`)
    lines.push(`"Generated At","${new Date().toLocaleString("en-PH")}"`)
    lines.push("")
    lines.push(`"--- 21 SERVICE ZONES WATER AUDIT DATA ---"`)
    lines.push(`"Zone ID","Zone Name","DMA Identifier","Accounts","Monthly Demand (m3)","Billed Consumption (m3)","NRW %","Status","Pressure (psi)"`)

    ZONES.forEach(z => {
      const dmaCode = `DMA ${String(z.id).padStart(2, '0')}`
      const billed = Math.round(z.demand * (1 - z.nrw / 100))
      lines.push(`"${z.id}","${z.name}","${dmaCode}","${z.accounts}","${z.demand}","${billed}","${z.nrw}%","${z.status}","${z.pressure}"`)
    })

    lines.push("")
    lines.push(`"--- PUMP SCHEDULE & LP DISPATCH ---"`)
    lines.push(`"Time Block","Tariff Tier","San Vicente PS-01 (kW)","Bonga Booster (kW)","Pinagbobong (kW)","Tariff (PHP/kWh)"`)
    PUMP_SCHEDULE.forEach(p => {
      lines.push(`"${p.time}","${p.tier}","${p.pump1}","${p.pump2}","${p.pump3}","${p.cost}"`)
    })

    lines.push("")
    lines.push(`"--- EXECUTIVE ANNOTATIONS & ACTIONS (§1.3.2 Objective 1) ---"`)
    lines.push(`"Notes","${(notes.trim() || "No manual operational caveats entered.").replace(/"/g, '""')}"`)

    const csvContent = lines.join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    const sanitizedTitle = reportTitle.toLowerCase().replace(/[^a-z0-9]/g, "_")
    link.setAttribute("href", url)
    link.setAttribute("download", `TCWD_${sanitizedTitle}_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleGenerate = () => {
    if (!canGenerate) return
    setGenerating(true)
    setProgress(0)
    let p = 0
    progressRef.current = setInterval(() => {
      p += Math.random() * 18 + 4
      if (p >= 100) {
        p = 100
        clearInterval(progressRef.current!)
        const rt = reportTypes.find(r => r.id === reportType)!
        const fmt = formats.find(f => f.id === format)!
        const hasNotes = Boolean(notes.trim())
        const record: ExportRecord = {
          id: nextId.current++,
          title: `${rt.title}${hasNotes ? " (with Executive Notes)" : ""}`,
          format: fmt.label,
          size: fmt.size(),
          timestamp: new Date(),
        }
        setHistory(prev => [record, ...prev])

        if (format === "pdf") {
          setIsPrintModalOpen(true)
          toast.success(`${rt.title} compiled successfully`, {
            description: `Official document ready for printing and PDF export. Signed by ${signatory}.`,
          })
        } else {
          triggerCsvDownload(rt.title)
          toast.success(`${rt.title} exported to ${fmt.label}`, {
            description: `File download triggered (${record.size}) · Signed by ${signatory}.`,
          })
        }

        setGenerating(false)
        setProgress(0)
      }
      setProgress(Math.min(p, 100))
    }, 120)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Export &amp; Report Builder</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Customizable reporting with qualitative operator annotations · LWUA compliance documentation (§1.3.2 Objective 1, §3.6.10)
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <button
            onClick={() => setIsPrintModalOpen(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#002a80] px-3.5 py-2 rounded-lg transition-colors cursor-pointer shadow-2xs"
            title="Open printable TCWD Water District official executive audit and board report"
          >
            <Printer size={13} />
            <span>Print Official Report (PDF)</span>
          </button>
          {reportType && (
            <button
              onClick={handleCopyMemo}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#0038A8] bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-2 rounded-lg transition-colors cursor-pointer shadow-2xs"
              title="Copy complete board report with manual annotations"
            >
              <Copy size={13} />
              <span>Copy Board Memo</span>
            </button>
          )}
        </div>
      </div>

      {/* Step 1: Report type */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h3 className="text-sm font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-[#0038A8] text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">1</span>
          Select Report Type
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {reportTypes.map(r => {
            const Icon = r.icon
            const active = reportType === r.id
            return (
              <motion.button key={r.id} whileHover={{ y: -1 }} onClick={() => setReportType(r.id)}
                className={`text-left p-4 rounded-xl border-2 transition-all ${active ? "border-[#0038A8] bg-[#0038A8]/[0.04]" : "border-slate-200 hover:border-slate-300"}`}>
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${active ? "bg-[#0038A8] text-white" : "bg-slate-100 text-slate-500"}`}>
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold ${active ? "text-[#0038A8]" : "text-slate-800"}`}>{r.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 leading-snug">{r.desc}</p>
                  </div>
                  {active && <CheckCircle2 size={16} className="text-[#0038A8] ml-auto flex-shrink-0 mt-0.5" />}
                </div>
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Step 2: Period */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h3 className="text-sm font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-[#0038A8] text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">2</span>
          Period &amp; Scope
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Start Date</label>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
              className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:border-[#0038A8] focus:ring-2 focus:ring-[#0038A8]/10 transition-all" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">End Date</label>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
              className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:border-[#0038A8] focus:ring-2 focus:ring-[#0038A8]/10 transition-all" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Service Zones</label>
            <select value={zones} onChange={e => setZones(e.target.value)}
              className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:border-[#0038A8] focus:ring-2 focus:ring-[#0038A8]/10 transition-all">
              <option value="all">All 21 Zones</option>
              <option value="critical">Critical Zones Only (6)</option>
              <option value="zone1">Zone 1 (DMA 01)</option>
              <option value="zone2">Zone 2 (DMA 02)</option>
              <option value="custom">Custom Selection…</option>
            </select>
          </div>
        </div>
      </div>

      {/* Step 3: Executive Annotations & Manual Notes (§1.3.2 Objective 1, §3.6.10) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#0038A8] text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">3</span>
              <MessageSquare size={14} className="text-[#0038A8]" />
              Executive Annotations &amp; Policy Directives (Manual Input)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Manuscript §1.3.2 Objective 1 requirement: append qualitative observations, engineering caveats, and board directives to official exports
            </p>
          </div>
          <span className="text-[10px] font-mono text-slate-400 self-end sm:self-auto">
            {notes.length} characters
          </span>
        </div>

        {/* Quick Insert Preset Buttons */}
        <div>
          <p className="text-[11px] font-semibold text-slate-500 mb-2 uppercase tracking-wide flex items-center gap-1">
            <Sparkles size={11} className="text-[#0038A8]" />
            Quick Insert Standard Directives:
          </p>
          <div className="flex flex-wrap gap-2">
            {NOTE_PRESETS.map((preset, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setNotes(preset.text)}
                className="text-[11px] bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-[#0038A8] border border-slate-200 hover:border-blue-300 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer text-left"
              >
                + {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Notes Textarea */}
        <div className="relative">
          <textarea
            rows={3}
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Type executive observations, operational caveats, or official board directives to be included with this export (e.g. 'Priority pipe rehabilitation authorized for Zone 2 DMA in Q1 2026. Pre-fill elevated storage reservoirs during Night Off-Peak block.')..."
            className="w-full text-xs text-slate-800 border border-slate-200 rounded-lg p-3 bg-slate-50/70 focus:outline-none focus:border-[#0038A8] focus:ring-2 focus:ring-[#0038A8]/10 transition-all resize-y leading-relaxed"
          />
          {notes && (
            <button
              onClick={() => setNotes("")}
              className="absolute top-2 right-2 text-[10px] text-slate-400 hover:text-slate-600 bg-white/80 border border-slate-200 px-1.5 py-0.5 rounded cursor-pointer transition-colors"
            >
              Clear
            </button>
          )}
        </div>

        {/* Signatory credentials */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1 uppercase tracking-wider">
              Reporting Signatory
            </label>
            <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50/50">
              <User size={13} className="text-slate-400 flex-shrink-0" />
              <input
                type="text"
                value={signatory}
                onChange={e => setSignatory(e.target.value)}
                className="w-full text-xs text-slate-800 bg-transparent focus:outline-none font-medium"
                placeholder="Operator name"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1 uppercase tracking-wider">
              Official Designation / Department
            </label>
            <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50/50">
              <Shield size={13} className="text-slate-400 flex-shrink-0" />
              <input
                type="text"
                value={designation}
                onChange={e => setDesignation(e.target.value)}
                className="w-full text-xs text-slate-800 bg-transparent focus:outline-none font-medium"
                placeholder="Department role"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Step 4: Output Format */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h3 className="text-sm font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-[#0038A8] text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">4</span>
          Output Format
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {formats.map(f => {
            const Icon = f.icon
            const active = format === f.id
            return (
              <button key={f.id} onClick={() => setFormat(f.id)}
                className={`p-4 rounded-xl border-2 text-left transition-all ${active ? "border-[#0038A8] bg-[#0038A8]/[0.04]" : "border-slate-200 hover:border-slate-300"}`}>
                <Icon size={20} className={active ? "text-[#0038A8]" : "text-slate-400"} />
                <p className={`text-sm font-bold mt-2 ${active ? "text-[#0038A8]" : "text-slate-700"}`}>{f.label}</p>
                <p className="text-xs text-slate-500 mt-0.5">{f.desc}</p>
              </button>
            )
          })}
        </div>
      </div>

      {/* Dynamic Summary Preview (with integrated Manual Notes Addendum) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
            <Activity size={14} className="text-[#0038A8]" />
            Official Report &amp; Executive Memo Preview
          </h3>
          <div className="flex items-center gap-2">
            {notes && (
              <span className="text-[10px] text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded font-semibold">
                Includes Manual Directives
              </span>
            )}
            <span className="text-[10px] text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
              Live Preview
            </span>
          </div>
        </div>

        <div className="p-5 bg-slate-50/50 space-y-4">
          <AnimatePresence mode="wait">
            {preview ? (
              <motion.div key={reportType} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }} className="space-y-4">
                {/* Machine Learning / Statistical Core Summary */}
                <div className="text-xs text-slate-700 leading-relaxed bg-white p-4 rounded-lg border border-slate-200 shadow-2xs">
                  <p className="font-bold text-slate-900 mb-2 border-b border-slate-100 pb-1.5 flex items-center justify-between">
                    <span>{preview.title}</span>
                    <span className="text-[10px] font-normal text-slate-400 font-mono">
                      Scope: {zones === "all" ? "All Zones" : zones} · {startDate} to {endDate}
                    </span>
                  </p>
                  <div>{preview.body}</div>
                </div>

                {/* Qualitative Executive Annotation Callout (Rendered when notes exist) */}
                {notes.trim() ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-blue-50/80 border-l-4 border-l-[#0038A8] border-y border-r border-blue-200 rounded-r-lg p-3.5 text-xs text-blue-900 space-y-2 shadow-2xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs flex items-center gap-1.5 text-[#0038A8]">
                        <PenTool size={12} />
                        Executive Observation &amp; Operational Caveats (§3.6.10):
                      </span>
                      <span className="text-[10px] font-mono text-blue-600">
                        Signatory: {signatory} ({designation})
                      </span>
                    </div>
                    <p className="text-blue-950 font-sans italic leading-relaxed pl-2">
                      &quot;{notes}&quot;
                    </p>
                    <div className="text-[10px] text-blue-600 pt-1 border-t border-blue-200/60 flex items-center justify-between">
                      <span>Certified for LWUA compliance review &amp; TCWD Engineering Section</span>
                      <span>Recorded: {new Date().toLocaleDateString("en-PH")}</span>
                    </div>
                  </motion.div>
                ) : (
                  <div className="text-[11px] text-slate-400 italic bg-white/70 p-3 rounded border border-dashed border-slate-200 text-center">
                    Optional: Add manual text directives or caveats in Step 3 above to embed executive commentary into this export.
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.p key="placeholder" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="text-xs text-slate-400 italic py-4 text-center">
                Select a report type above to preview the automated summary and manual executive annotations.
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Generate Button + Progress */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            {!reportType && !format && "Select a report type and format to continue."}
            {reportType && !format && "Select an output format (PDF, CSV, Excel) to continue."}
            {!reportType && format && "Select a report type to continue."}
            {reportType && format && !generating && (
              <span className="text-slate-700">
                Ready: <span className="font-semibold text-[#0038A8]">{reportTypes.find(r => r.id === reportType)?.title}</span> as{" "}
                <span className="font-semibold">{formats.find(f => f.id === format)?.label}</span>
                {notes.trim() && <span className="text-emerald-600 font-semibold"> (with Executive Annotations)</span>}
              </span>
            )}
            {generating && <span className="text-[#0038A8] font-semibold">Compiling document… {Math.round(progress)}%</span>}
          </div>
          <div className="flex items-center gap-2">
            {reportType && (
              <button
                type="button"
                onClick={handleCopyMemo}
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
              >
                <Copy size={14} />
                <span>Copy Memo</span>
              </button>
            )}
            <button onClick={handleGenerate} disabled={!canGenerate}
              className="flex items-center gap-2 text-sm font-semibold text-white px-6 py-2.5 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0 cursor-pointer shadow-sm"
              style={{ background: generating ? "#6B8FD4" : "#0038A8" }}>
              {generating ? (
                <><motion.span animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }} className="inline-block"><RefreshCw size={15} /></motion.span> Generating…</>
              ) : (
                <><Download size={15} /> Generate &amp; Download</>
              )}
            </button>
          </div>
        </div>
        {generating && (
          <div className="mt-3">
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <motion.div className="h-full bg-[#0038A8] rounded-full" style={{ width: `${progress}%` }}
                transition={{ duration: 0.1 }} />
            </div>
          </div>
        )}
      </div>

      {/* Recent Exports */}
      {history.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <CheckCircle2 size={14} className="text-emerald-500" /> Recent Exports — This Session
            </h3>
            <span className="text-[10px] text-slate-400">{history.length} file{history.length !== 1 ? "s" : ""}</span>
          </div>
          <div className="divide-y divide-slate-100">
            {history.map(rec => (
              <motion.div key={rec.id} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                className="px-5 py-3 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 size={15} className="text-emerald-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">{rec.title}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{rec.format} · {rec.size} · {rec.timestamp.toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })} PHT</p>
                </div>
                <button
                  onClick={() => {
                    if (rec.format.toLowerCase().includes("pdf")) {
                      setIsPrintModalOpen(true)
                    } else {
                      triggerCsvDownload(rec.title)
                    }
                  }}
                  className="text-xs text-[#0038A8] hover:underline font-medium flex-shrink-0 flex items-center gap-1 cursor-pointer"
                >
                  <Download size={12} /> Re-download
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Official TCWD Executive Printable Report Modal (§1.3.2 Objective 1, ISO 9001 Compliance) */}
      <TCWDPrintableReportModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        reportType={reportType || "monthly"}
        startDate={startDate}
        endDate={endDate}
        zonesScope={zones}
        notes={notes}
        signatory={signatory}
        designation={designation}
      />
    </div>
  )
}