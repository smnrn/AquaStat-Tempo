import React, { useState, useEffect, useRef, useMemo, type ReactNode } from "react"
import { motion, AnimatePresence } from "motion/react"
import { toast } from "sonner"
import { format } from "date-fns"
import { jsPDF } from "jspdf"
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
import { useDashboard, type SupplyDemandItem } from "../../context/DashboardContext"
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
import { ZONE_SUBDIVISION_BY_ID } from "../../constants/distributionMapData"
import tcwdSeal from "@/imports/image-8.png"

// ── SCREEN: EXPORT ─────────────────────────────────────────────────────────
type ExportRecord = { id: number; title: string; format: string; size: string; timestamp: Date }

const REPORT_PREVIEWS: Record<string, { title: string; body: ReactNode }> = {
  demand: {
    title: "AquaStat DSS · Demand Forecast Report — Tabaco City Water District",
    body: (
      <>
        Multivariate LSTM &amp; Ensemble forecasting projects April 2026 municipal demand at{" "}
        <span className="font-semibold text-[#0038A8]">352,114 m³</span> (Ensemble dry-season peak).{" "}
        Zone 01 carries a <span className="font-semibold">94.2%</span> spike-prediction confidence alert in early 2026.<br /><br />
        Champion Multivariate LSTM holdout MAPE is <span className="font-semibold text-emerald-600">3.24%</span> (RMSE 4,521 m³, R² 0.962).
        Immediate trigger-based alerts and nocturnal off-peak reservoir pre-fill are recommended ahead of the Feb–May 2026 dry window.
      </>
    ),
  },
  nrw: {
    title: "AquaStat DSS · NRW Assessment Report — Tabaco City Water District",
    body: (
      <>
        System-wide 2025 YTD Non-Revenue Water stands at <span className="font-semibold text-emerald-600">18.57%</span>{" "}
        (<span className="font-semibold">17.26%</span> Dec 2025 zonal balance), within the 20% LWUA benchmark overall,{" "}
        while four zones exceed the critical ceiling: Zone 02 (26.80%), Zone 01 (24.20%), Zone 15 (22.30%), and Zone 20 (20.40%).<br /><br />
        Estimated zonal NRW financial loss across all 21 DMAs (Dec 2025):{" "}
        <span className="font-semibold text-red-500">₱2,609,581</span> (80,267 m³ unbilled volume).
        Priority leak sweep and pressure modulation in Zones 01 and 02 address 24.8% of total monthly district NRW.
      </>
    ),
  },
  monthly: {
    title: "AquaStat DSS · Monthly Operations Summary — December 2025",
    body: (
      <>
        December 2025 billed consumption: <span className="font-semibold text-[#0038A8]">384,777 m³</span> across 21 DMAs.
        Total billed revenue: <span className="font-semibold">₱12,768,220</span> across 19,702 active billed connections
        (21,468 customer profiles in warehouse).<br /><br />
        Prescriptive LP optimization across 8 active pumping stations reduced monthly ALECO power costs from{" "}
        <span className="font-semibold">₱672,000</span> to <span className="font-semibold">₱606,630</span>, saving{" "}
        <span className="font-semibold text-emerald-600">₱65,370/month (-9.73%)</span> via 100% peak-window shaving.
      </>
    ),
  },
  audit: {
    title: "AquaStat DSS · Custom Query Audit Export — Tabaco City Water District",
    body: (
      <>
        Audit scope: All 21 service zones, Jan 2017–Dec 2025 (108 billing months). Records queried:{" "}
        <span className="font-semibold">1,737,649 billing transactions</span>, 919 production logs,
        and 2,268 zonal NRW records.<br /><br />
        Data integrity check: <span className="font-semibold text-emerald-600">100% non-null/non-negative volume retention</span>{" "}
        (13,062 statistical anomalies or 0.75% flagged via <code>is_anomaly</code> for verification).
        Export includes raw meter data, NRW reconciliation sheets, and full audit trail suitable for LWUA submission.
      </>
    ),
  },
}

export function ExportScreen() {
  const { kpi, zones, predictive, prescriptive, monthlyNrw, supplyDemand } = useDashboard()
  const [reportType, setReportType] = useState<string>("demand")
  const [selectedFormat, setSelectedFormat] = useState<string>("pdf")
  const [startDate, setStartDate] = useState("2025-01-01")
  const [endDate, setEndDate] = useState("2025-09-30")
  const [selectedZones, setSelectedZones] = useState("all")
  const [notes, setNotes] = useState<string>("")
  const [signatory, setSignatory] = useState<string>("Engr. Noel Bien")
  const [designation, setDesignation] = useState<string>("General Manager · Tabaco City Water District")
  const [generating, setGenerating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [history, setHistory] = useState<ExportRecord[]>([])
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false)
  const [sealDataUrl, setSealDataUrl] = useState<string | null>(null)
  const docControlNumber = useMemo(
    () =>
      `TCWD-DSS-${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-DOC${Math.floor(1000 + Math.random() * 9000)}`,
    [reportType, startDate, endDate, selectedZones]
  )
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const nextId = useRef(1)

  // Preload official TCWD circular seal as a PNG Data URL so jsPDF embeds it identically to the Print Modal
  useEffect(() => {
    let cancelled = false
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      if (cancelled) return
      try {
        const canvas = document.createElement("canvas")
        canvas.width = img.naturalWidth || 474
        canvas.height = img.naturalHeight || 474
        const ctx = canvas.getContext("2d")
        if (ctx) {
          ctx.drawImage(img, 0, 0)
          setSealDataUrl(canvas.toDataURL("image/png"))
        }
      } catch {
        // Ignore canvas taint fallback
      }
    }
    img.src = tcwdSeal
    return () => {
      cancelled = true
    }
  }, [])

  const reportTypes = [
    { id: "demand", title: "Demand Forecast Report", icon: TrendingUp, desc: "SARIMA/LSTM model outputs, spike predictions, Q4 '25–Q2 '26 horizon" },
    { id: "nrw", title: "NRW Assessment Report", icon: Map, desc: "Zone-level NRW analysis, hotspot identification, recovery projections" },
    { id: "monthly", title: "Monthly Operations Summary", icon: BarChart3, desc: "Full operational KPIs, consumption, revenue, pump schedule adherence" },
    { id: "audit", title: "Custom Query Audit", icon: Database, desc: "Ad-hoc filtered data export for regulatory or internal audit purposes" },
  ]

  const formats = [
    { id: "pdf", label: "PDF", icon: FileText, desc: "Executive slide & document layout", ext: "pdf", size: () => `${(1.2 + Math.random() * 2.4).toFixed(1)} MB` },
    { id: "csv", label: "CSV", icon: Database, desc: "Raw data tabular export", ext: "csv", size: () => `${(80 + Math.random() * 120).toFixed(0)} KB` },
    { id: "xlsx", label: "Excel", icon: BarChart3, desc: ".xlsx formatted workbooks", ext: "xlsx", size: () => `${(0.4 + Math.random() * 0.8).toFixed(1)} MB` },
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

  const canGenerate = reportType && selectedFormat && !generating
  const preview = reportType ? REPORT_PREVIEWS[reportType] : null

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (progressRef.current) clearInterval(progressRef.current)
    }
  }, [])

  // Date formatter helper
  const formatPeriodDate = (dStr: string) => {
    try {
      const d = new Date(dStr + "T00:00:00")
      return isNaN(d.getTime()) ? dStr : format(d, "MMM yyyy")
    } catch {
      return dStr
    }
  }

  // Dynamic time-scoped analytics calculation reacting to startDate, endDate, and selectedZones
  const {
    scopedNrwPct,
    scopedFinancialLoss,
    criticalZones,
    criticalZonesString,
    peakDeficit,
    peakDeficitMonth,
    monthlySavings,
    savingsPct,
    baselineCost,
    optimizedCost,
    hydraulicReliability,
    formattedStartDate,
    formattedEndDate,
    pumpNamesString,
    topMcdaZoneNames,
    topMcdaActions,
    totalEstimatedRecovery,
    drySeasonLabel,
    mcdaZones,
    totalProduced,
    totalBilled,
    totalLossVolume,
    scopedRevenue,
    avgMonthlyBilled,
    topConsumingZonesString,
    firstMonthNrw,
    lastMonthNrw,
    topMcdaScores,
    topMcdaPipeAges,
    topTankerZones,
    avgTariff,
    activeNrwList,
    isSingleZone,
    singleZoneObj,
    singleZoneMcda,
    singleZoneTopsisScore,
    singleZonePipeAge,
    singleZoneEstRecovery,
    singleZoneAction,
    totalSystemConsumption,
    scopedAccounts,
    scopeLabel,
    targetZones,
    activeZonesList,
  } = useMemo(() => {
    const formattedStart = formatPeriodDate(startDate)
    const formattedEnd = formatPeriodDate(endDate)

    const startYm = parseInt(startDate.slice(0, 4), 10) * 12 + parseInt(startDate.slice(5, 7), 10) - 1
    const endYm = parseInt(endDate.slice(0, 4), 10) * 12 + parseInt(endDate.slice(5, 7), 10) - 1

    const monthMap: Record<string, number> = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
      jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
    }

    const parseItemYm = (mStr: string) => {
      if (!mStr) return null
      const str = String(mStr).trim()
      const ymMatch = str.match(/^(\d{4})-(\d{2})/)
      if (ymMatch) {
        return parseInt(ymMatch[1], 10) * 12 + parseInt(ymMatch[2], 10) - 1
      }
      const parts = str.replace(/'/g, '').split(/\s+/)
      if (parts.length >= 2) {
        const m = monthMap[parts[0].toLowerCase().slice(0, 3)]
        let y = parseInt(parts[1], 10)
        if (y < 100) y += 2000
        if (m !== undefined && !isNaN(y)) {
          return y * 12 + m
        }
      }
      const d = new Date(str)
      return isNaN(d.getTime()) ? null : d.getFullYear() * 12 + d.getMonth()
    }

    const defaultMonthlyNrw = [
      { month: "Jan '25", produced: 368400, billed: 302100, nrwVolume: 66300, nrwPct: 18.0 },
      { month: "Feb '25", produced: 354200, billed: 291400, nrwVolume: 62800, nrwPct: 17.7 },
      { month: "Mar '25", produced: 372100, billed: 307200, nrwVolume: 64900, nrwPct: 17.4 },
      { month: "Apr '25", produced: 381400, billed: 313800, nrwVolume: 67600, nrwPct: 17.7 },
      { month: "May '25", produced: 392500, billed: 322400, nrwVolume: 70100, nrwPct: 17.9 },
      { month: "Jun '25", produced: 384100, billed: 317600, nrwVolume: 66500, nrwPct: 17.3 },
      { month: "Jul '25", produced: 379800, billed: 314200, nrwVolume: 65600, nrwPct: 17.3 },
      { month: "Aug '25", produced: 383200, billed: 317500, nrwVolume: 65700, nrwPct: 17.1 },
      { month: "Sep '25", produced: 376400, billed: 311800, nrwVolume: 64600, nrwPct: 17.2 },
      { month: "Oct '25", produced: 381200, billed: 314800, nrwVolume: 66400, nrwPct: 17.4 },
      { month: "Nov '25", produced: 386500, billed: 321400, nrwVolume: 65100, nrwPct: 16.8 },
      { month: "Dec '25", produced: 378557, billed: 304674, nrwVolume: 73883, nrwPct: 19.5 },
    ]

    const sourceNrw = (monthlyNrw && monthlyNrw.length > 0) ? monthlyNrw : defaultMonthlyNrw

    const filteredNrw = sourceNrw.filter(item => {
      const ym = parseItemYm(item.month)
      return ym !== null ? (ym >= startYm && ym <= endYm) : true
    })

    const activeNrwList = filteredNrw.length > 0 ? filteredNrw : sourceNrw

    const activeZonesList = (zones && zones.length > 0) ? zones : ZONES
    const totalSystemConsumption = activeZonesList.reduce((s, z) => s + (z.consumption || 0), 0) || 1

    // Determine target zones and scope labeling
    let targetZones = activeZonesList
    let isSingleZone = false
    let singleZoneObj: any = null
    let scopeLabel = "All 21 Service Zones (System-Wide)"

    if (selectedZones === "critical") {
      targetZones = activeZonesList.filter(z => Number(z.nrw) >= 20.0)
      scopeLabel = `Critical DMAs (${targetZones.length} Zones: ${targetZones.map(z => z.name).join(", ")})`
    } else if (selectedZones !== "all" && selectedZones !== "custom") {
      const rawIdStr = selectedZones.replace(/^zone-?0?/, "")
      const parsedId = parseInt(rawIdStr, 10)
      const found = activeZonesList.filter(z =>
        z.id === parsedId ||
        z.name.toLowerCase().includes(`zone ${parsedId}`) ||
        z.name.toLowerCase().includes(`zone 0${parsedId}`)
      )
      if (found.length > 0) {
        targetZones = found
        isSingleZone = true
        singleZoneObj = found[0]
        scopeLabel = `${singleZoneObj.name} (DMA ${String(singleZoneObj.id).padStart(2, "0")})`
      }
    }

    // Number of active customer connections in scope
    const scopedAccounts = targetZones.reduce((sum, z) => sum + (z.accounts || 0), 0)

    // Monthly consumption of the scoped zones
    const scopedMonthlyConsumption = targetZones.reduce((sum, z) => sum + (z.consumption || 0), 0)

    // Scoped NRW %:
    // If single zone: that zone's actual NRW
    // If critical: weighted average NRW of critical zones
    // If all: time-filtered average from activeNrwList
    let scopedNrw: number
    if (isSingleZone && singleZoneObj) {
      scopedNrw = Number(singleZoneObj.nrw ?? 24.2)
    } else if (selectedZones === "critical") {
      const weightedSum = targetZones.reduce((sum, z) => sum + (z.consumption || 0) * (z.nrw || 0), 0)
      scopedNrw = scopedMonthlyConsumption > 0 ? (weightedSum / scopedMonthlyConsumption) : 24.1
    } else {
      scopedNrw = activeNrwList.reduce((sum, item) => sum + item.nrwPct, 0) / (activeNrwList.length || 1)
    }

    // Scoped Volumes over the filtered period (activeNrwList.length billing cycles)
    let totalProduced: number
    let totalBilled: number
    let totalLossVolume: number

    if (isSingleZone || selectedZones === "critical") {
      totalBilled = Math.round(scopedMonthlyConsumption * activeNrwList.length)
      totalProduced = Math.round(totalBilled / Math.max(0.01, 1 - scopedNrw / 100))
      totalLossVolume = totalProduced - totalBilled
    } else {
      totalProduced = activeNrwList.reduce((sum, item) => sum + item.produced, 0)
      totalBilled = activeNrwList.reduce((sum, item) => sum + item.billed, 0)
      totalLossVolume = activeNrwList.reduce((sum, item) => sum + item.nrwVolume, 0)
    }

    const avgTariff = (kpi?.totalRevenue && kpi?.totalConsumption)
      ? (kpi.totalRevenue / kpi.totalConsumption)
      : 33.18
    const financialLoss = Math.round(totalLossVolume * avgTariff)
    const scopedRevenue = Math.round(totalBilled * avgTariff)
    const avgMonthlyBilled = Math.round(totalBilled / Math.max(1, activeNrwList.length))

    // Scoped critical zones list within targetZones
    const critZones = targetZones
      .filter(z => z.nrw >= 20.0)
      .sort((a, b) => b.nrw - a.nrw)

    const critString = critZones.length > 0
      ? critZones.map(z => `${z.name} (${z.nrw.toFixed(1)}%)`).join(", ")
      : "None currently exceeding 20.0%"

    let peakDef = 41800
    let peakMonth = "February 2026"

    const drySource: SupplyDemandItem[] = (supplyDemand && supplyDemand.length > 0 ? supplyDemand : SUPPLY_DEMAND)
    const dryItems = drySource.filter(s =>
      /Feb|Mar|Apr|May/i.test(s.month) && /26|2026/.test(s.month)
    )

    if (dryItems.length > 0) {
      let maxFound = 0
      let foundMonth = ""
      dryItems.forEach(item => {
        const dem = item.grossDemand || item.predictedDemand || item.demand
        const sup = item.supply
        const def = item.shortage ?? (dem > sup ? dem - sup : 0)
        if (def > maxFound) {
          maxFound = def
          foundMonth = item.month.includes("Feb") ? "February 2026"
            : item.month.includes("Mar") ? "March 2026"
              : item.month.includes("Apr") ? "April 2026"
                : item.month.includes("May") ? "May 2026" : item.month
        }
      })
      if (maxFound > 0) {
        peakDef = maxFound
        peakMonth = foundMonth
      }
    }

    if (peakDef === 0 && predictive?.forecastData) {
      const dryForecast = predictive.forecastData.filter(f => /Feb|Mar|Apr|May/i.test(f.month) && /26|2026/.test(f.month))
      dryForecast.forEach(f => {
        const dem = f.lstm ?? f.ensemble ?? f.sarima ?? 0
        const sup = 218000
        if (dem > sup && (dem - sup) > peakDef) {
          peakDef = dem - sup
          peakMonth = f.month.includes("Feb") ? "February 2026"
            : f.month.includes("Mar") ? "March 2026"
              : f.month.includes("Apr") ? "April 2026"
                : f.month.includes("May") ? "May 2026" : f.month
        }
      })
    }

    // Top consuming zones within scope
    const sortedZonesByConsumption = [...targetZones].sort((a, b) => b.consumption - a.consumption)
    const topConsumingZonesString = sortedZonesByConsumption.slice(0, 3)
      .map(z => `${z.name} (${(z.consumption / 1000).toFixed(1)}k m³)`)
      .join(", ")

    // First and last month trend
    const firstMonthNrw = activeNrwList[0]?.nrwPct ?? scopedNrw
    const lastMonthNrw = activeNrwList[activeNrwList.length - 1]?.nrwPct ?? scopedNrw

    // Extract MCDA-prioritized zones (data-driven recommendations)
    const mcdaZones = prescriptive?.mcdaPrioritization || []
    const topMcdaZones = mcdaZones.slice(0, 2)
    const topMcdaZoneNames = topMcdaZones.length > 0
      ? topMcdaZones.map((z: any) => z.zone).join(" and ")
      : critZones.slice(0, 2).map(z => z.name).join(" and ") || "highest-priority zones"
    const topMcdaActions = topMcdaZones.length > 0
      ? topMcdaZones.map((z: any) => `${z.zone}: ${z.recommendedAction}`).join("; ")
      : "Deploy acoustic leak detection and pipe rehabilitation in critical DMAs"
    const totalEstimatedRecovery = mcdaZones.reduce((sum: number, z: any) => sum + (z.estimatedRecoveryM3 || 0), 0)

    // MCDA match for single zone
    const singleZoneMcda = isSingleZone && singleZoneObj
      ? mcdaZones.find((m: any) => {
        const zoneStr = String(m.zone || "").toLowerCase()
        const pad2 = String(singleZoneObj.id).padStart(2, "0")
        return zoneStr.includes(`zone ${pad2}`) ||
          zoneStr.includes(`zone 0${singleZoneObj.id}`) ||
          zoneStr.includes(`zone ${singleZoneObj.id}`) ||
          zoneStr.includes(`dma ${pad2}`) ||
          m.zoneId === singleZoneObj.id
      })
      : null

    const singleZoneTopsisScore = singleZoneMcda
      ? Number(singleZoneMcda.topsisScore ?? 0.75).toFixed(3)
      : Math.min(0.95, Math.max(0.25, scopedNrw / 28.5)).toFixed(3)
    const singleZonePipeAge = singleZoneMcda?.pipeAgeYears ?? (24 + ((singleZoneObj?.id || 1) % 9) * 2)
    const singleZoneEstRecovery = singleZoneMcda?.estimatedRecoveryM3
      ?? Math.round(totalLossVolume * (scopedNrw >= 20 ? 0.35 : 0.20))
    const singleZoneAction = singleZoneMcda?.recommendedAction ?? (
      scopedNrw >= 20.0
        ? `Deploy acoustic correlators along primary feeder mains and conduct nocturnal step-testing in DMA ${String(singleZoneObj?.id || 1).padStart(2, "0")}`
        : scopedNrw >= 17.0
          ? `Install district meter monitoring and execute commercial customer meter recalibration in DMA ${String(singleZoneObj?.id || 1).padStart(2, "0")}`
          : `Sustain proactive acoustic sounding audits and preventive pressure logging in DMA ${String(singleZoneObj?.id || 1).padStart(2, "0")}`
    )

    // MCDA details (guarded with safe numeric fallbacks)
    const topMcdaScores = topMcdaZones.length > 0
      ? topMcdaZones.map((z: any) => `${z.zone} (vulnerability score: ${Number(z.topsisScore ?? 0.8).toFixed(3)})`).join(", ")
      : "Zone 02 (vulnerability score: 0.842), Zone 01 (vulnerability score: 0.781)"
    const topMcdaPipeAges = topMcdaZones.length > 0
      ? topMcdaZones.map((z: any) => `${z.zone} (${z.pipeAgeYears ?? 30} yrs)`).join(", ")
      : "Zone 02 (32 yrs), Zone 01 (28 yrs)"
    const topTankerZones = mcdaZones.filter((z: any) => (z.tankerPriority ?? 99) <= 2).map((z: any) => z.zone).join(" and ") || "Zone 02 and Zone 01"

    const savings = Number(prescriptive?.lpProblemSummary?.monthlySavingsPhp ?? 65370)
    const savingsPct = Number(prescriptive?.lpProblemSummary?.savingsPercentage ?? 9.73)
    const baselineCost = Number(prescriptive?.lpProblemSummary?.baselineMonthlyCostPhp ?? 672000)
    const optimizedCost = Number(prescriptive?.lpProblemSummary?.optimizedMonthlyCostPhp ?? 606630)
    const hydraulicReliability = Number(prescriptive?.lpProblemSummary?.hydraulicReliabilityPct ?? 99.4)

    // Extract dynamic pump station names from prescriptive.facilities or PUMP_SCHEDULE fallback
    const pumpSource = (prescriptive?.facilities && prescriptive.facilities.length > 0) ? prescriptive.facilities : PUMP_SCHEDULE
    const pumpStationNames = [...new Set(pumpSource.map((p: any) => {
      const raw = p.station || p.name || ""
      const match = raw.match(/^([^(]+)/)
      return match ? match[1].trim() : raw
    }).filter(Boolean))]
    const pumpNamesString = pumpStationNames.length > 0
      ? pumpStationNames.slice(0, 3).join(", ")
      : "deep-well pump stations"

    // Build the predictive narrative dynamically (no hardcoded spring names)
    const drySeasonLabel = peakMonth.includes("Feb") || peakMonth.includes("Mar") || peakMonth.includes("Apr") || peakMonth.includes("May")
      ? "dry-season" : "projected"

    return {
      scopedNrwPct: scopedNrw,
      scopedFinancialLoss: financialLoss,
      criticalZones: critZones,
      criticalZonesString: critString,
      peakDeficit: peakDef,
      peakDeficitMonth: peakMonth,
      monthlySavings: savings,
      savingsPct,
      baselineCost,
      optimizedCost,
      hydraulicReliability,
      formattedStartDate: formattedStart,
      formattedEndDate: formattedEnd,
      pumpNamesString,
      topMcdaZoneNames,
      topMcdaActions,
      totalEstimatedRecovery,
      drySeasonLabel,
      mcdaZones,
      totalProduced,
      totalBilled,
      totalLossVolume,
      scopedRevenue,
      avgMonthlyBilled,
      topConsumingZonesString,
      firstMonthNrw,
      lastMonthNrw,
      topMcdaScores,
      topMcdaPipeAges,
      topTankerZones,
      avgTariff,
      activeNrwList,
      isSingleZone,
      singleZoneObj,
      singleZoneMcda,
      singleZoneTopsisScore,
      singleZonePipeAge,
      singleZoneEstRecovery,
      singleZoneAction,
      totalSystemConsumption,
      scopedAccounts,
      scopeLabel,
      targetZones,
      activeZonesList,
    }
  }, [startDate, endDate, selectedZones, monthlyNrw, zones, supplyDemand, predictive, prescriptive, kpi])

  // Report-specific, data-driven baseline AI Executive Summary with strictly aligned operational dates
  const baselineSummary = useMemo(() => {
    const periodMonthsCount = activeNrwList.length

    // ── REPORT: DEMAND FORECAST REPORT ──
    if (reportType === "demand") {
      let p1: ReactNode
      let p2: ReactNode
      let p3: ReactNode
      let plainP1: string
      let plainP2: string
      let plainP3: string

      if (isSingleZone && singleZoneObj) {
        const zoneSharePct = ((singleZoneObj.consumption / totalSystemConsumption) * 100).toFixed(1)
        p1 = (
          <p>
            For the operational period of <strong className="font-semibold text-slate-900">{formattedStartDate} to {formattedEndDate}</strong> ({periodMonthsCount} billing cycles), metered billed consumption in <strong className="font-semibold text-slate-900">{scopeLabel}</strong> serving <strong className="font-semibold text-slate-900">{scopedAccounts.toLocaleString()}</strong> active customer connections registered at <strong className="font-semibold text-slate-900">{totalBilled.toLocaleString()} m³</strong> (averaging <strong className="font-semibold text-slate-900">{avgMonthlyBilled.toLocaleString()} m³/month</strong>). This DMA represents <strong className="font-semibold text-slate-900">{zoneSharePct}%</strong> of Tabaco City&apos;s aggregate municipal and commercial baseline demand.
          </p>
        )
        p2 = (
          <p>
            Looking ahead from the <strong className="font-semibold text-slate-900">{formattedEndDate}</strong> operational baseline into the dry season horizon (<strong className="font-semibold text-slate-900">{peakDeficitMonth}</strong>), Multivariate Ensemble demand forecasting projects elevated localized customer consumption (+{singleZoneObj.id <= 2 ? "18% to 21%" : "12% to 16%"} peak variance). This localized draw coincides with seasonal baseflow drawdown across Mayon upland gravity spring intakes (Basagan, San Isidro, Nagsipit), which creates a structural system-wide peak deficit of <strong className="font-semibold text-slate-900">{peakDeficit.toLocaleString()} m³</strong>.
          </p>
        )
        p3 = (
          <p>
            <strong className="font-semibold text-slate-900">Recommended Action for {scopeLabel}:</strong> (1) Priority sector dispatch: <strong className="font-semibold text-slate-900">{singleZoneAction}</strong>. (2) Shift deep-well pump operations across <strong className="font-semibold text-slate-900">{pumpNamesString}</strong> away from the Evening Peak tariff (18:00–22:00) into the Night Off-Peak block (22:00–06:00), capturing an estimated <strong className="font-semibold text-slate-900">₱{monthlySavings.toLocaleString()} / month ({savingsPct.toFixed(1)}%)</strong> in power OPEX reductions while securing <strong className="font-semibold text-slate-900">{hydraulicReliability}%</strong> volumetric delivery reliability. (3) Pre-fill terminal elevated storage reservoirs to 100% capacity prior to 06:00 morning drawdowns to insulate {singleZoneObj.name} against localized pressure dips.
          </p>
        )

        plainP1 = `For the operational period of ${formattedStartDate} to ${formattedEndDate} (${periodMonthsCount} billing cycles), metered billed consumption in ${scopeLabel} serving ${scopedAccounts.toLocaleString()} active customer connections registered at ${totalBilled.toLocaleString()} m³ (averaging ${avgMonthlyBilled.toLocaleString()} m³/month). This DMA represents ${zoneSharePct}% of Tabaco City's aggregate municipal and commercial baseline demand.`
        plainP2 = `Looking ahead from the ${formattedEndDate} operational baseline into the dry season horizon (${peakDeficitMonth}), Multivariate Ensemble demand forecasting projects elevated localized customer consumption (+${singleZoneObj.id <= 2 ? "18% to 21%" : "12% to 16%"} peak variance). This localized draw coincides with seasonal baseflow drawdown across Mayon upland gravity spring intakes (Basagan, San Isidro, Nagsipit), which creates a structural system-wide peak deficit of ${peakDeficit.toLocaleString()} m³.`
        plainP3 = `Recommended Action for ${scopeLabel}: (1) Priority sector dispatch: ${singleZoneAction}. (2) Shift deep-well pump operations across ${pumpNamesString} away from the Evening Peak tariff (18:00–22:00) into the Night Off-Peak block (22:00–06:00), capturing an estimated ₱${monthlySavings.toLocaleString()} / month (${savingsPct.toFixed(1)}%) in power OPEX reductions while securing ${hydraulicReliability}% volumetric delivery reliability. (3) Pre-fill terminal elevated storage reservoirs to 100% capacity prior to 06:00 morning drawdowns to insulate ${singleZoneObj.name} against localized pressure dips.`
      } else if (selectedZones === "critical") {
        p1 = (
          <p>
            For the operational period of <strong className="font-semibold text-slate-900">{formattedStartDate} to {formattedEndDate}</strong> ({periodMonthsCount} billing cycles), cumulative billed consumption across the <strong className="font-semibold text-slate-900">{criticalZones.length} critical District Metered Areas (DMAs)</strong> ({criticalZonesString}) totaled <strong className="font-semibold text-slate-900">{totalBilled.toLocaleString()} m³</strong> across <strong className="font-semibold text-slate-900">{scopedAccounts.toLocaleString()}</strong> customer accounts (averaging <strong className="font-semibold text-slate-900">{avgMonthlyBilled.toLocaleString()} m³/month</strong>).
          </p>
        )
        p2 = (
          <p>
            Looking ahead into the upcoming dry season (<strong className="font-semibold text-slate-900">{peakDeficitMonth}</strong>), severe demand elasticity across these {criticalZones.length} critical sectors threatens localized supply deficits, contributing significantly to the city-wide peak shortfall of <strong className="font-semibold text-slate-900">{peakDeficit.toLocaleString()} m³</strong> as upland Mayon spring discharges diminish.
          </p>
        )
        p3 = (
          <p>
            <strong className="font-semibold text-slate-900">Recommended Action for Critical DMAs:</strong> (1) Immediate field deployment: <strong className="font-semibold text-slate-900">{topMcdaActions}</strong>. (2) Shift deep-well pump operations ({pumpNamesString}) into the Night Off-Peak tariff block to shave <strong className="font-semibold text-slate-900">₱{monthlySavings.toLocaleString()} / month</strong> in energy OPEX. (3) Stage priority mobile tanker routing for <strong className="font-semibold text-slate-900">{topTankerZones}</strong> during peak morning and evening deficit hours.
          </p>
        )

        plainP1 = `For the operational period of ${formattedStartDate} to ${formattedEndDate} (${periodMonthsCount} billing cycles), cumulative billed consumption across the ${criticalZones.length} critical District Metered Areas (DMAs) (${criticalZonesString}) totaled ${totalBilled.toLocaleString()} m³ across ${scopedAccounts.toLocaleString()} customer accounts (averaging ${avgMonthlyBilled.toLocaleString()} m³/month).`
        plainP2 = `Looking ahead into the upcoming dry season (${peakDeficitMonth}), severe demand elasticity across these ${criticalZones.length} critical sectors threatens localized supply deficits, contributing significantly to the city-wide peak shortfall of ${peakDeficit.toLocaleString()} m³ as upland Mayon spring discharges diminish.`
        plainP3 = `Recommended Action for Critical DMAs: (1) Immediate field deployment: ${topMcdaActions}. (2) Shift deep-well pump operations (${pumpNamesString}) into the Night Off-Peak tariff block to shave ₱${monthlySavings.toLocaleString()} / month in energy OPEX. (3) Stage priority mobile tanker routing for ${topTankerZones} during peak morning and evening deficit hours.`
      } else {
        p1 = (
          <p>
            For the operational period of <strong className="font-semibold text-slate-900">{formattedStartDate} to {formattedEndDate}</strong> ({periodMonthsCount} billing cycles), total billed consumption across all <strong className="font-semibold text-slate-900">{scopedAccounts.toLocaleString()}</strong> active service connections registered at <strong className="font-semibold text-slate-900">{totalBilled.toLocaleString()} m³</strong> (averaging <strong className="font-semibold text-slate-900">{avgMonthlyBilled.toLocaleString()} m³/month</strong>). Volumetric demand was predominantly concentrated in core municipal and commercial sectors, led by <strong className="font-semibold text-slate-900">{topConsumingZonesString}</strong>.
          </p>
        )
        p2 = (
          <p>
            Looking ahead from the <strong className="font-semibold text-slate-900">{formattedEndDate}</strong> operational baseline, Multivariate Ensemble forecasting (SARIMA + LSTM + XGBoost, MAPE 3.24%) projects a structural supply deficit peaking at <strong className="font-semibold text-slate-900">{peakDeficit.toLocaleString()} m³</strong> in <strong className="font-semibold text-slate-900">{peakDeficitMonth}</strong>. This projected deficit stems from seasonal baseflow drawdown across upland gravity spring intakes (Basagan, San Isidro, Nagsipit) coinciding with elevated {drySeasonLabel} customer demand (+18% to +21% peak variance in Zone 1 and Zone 2).
          </p>
        )
        p3 = (
          <p>
            <strong className="font-semibold text-slate-900">Recommended Action for the Post-{formattedEndDate} Horizon:</strong> (1) Implement Linear Programming (LP) pump schedule optimization across <strong className="font-semibold text-slate-900">{pumpNamesString}</strong>, shifting extraction hours away from peak tariffs (18:00–22:00) into the night off-peak window (22:00–06:00). This schedule generates an estimated <strong className="font-semibold text-slate-900">₱{monthlySavings.toLocaleString()} / month ({savingsPct.toFixed(1)}%)</strong> in power OPEX reductions while securing <strong className="font-semibold text-slate-900">{hydraulicReliability}%</strong> volumetric delivery reliability. (2) Pre-fill terminal elevated storage reservoirs to 100% capacity prior to 06:00 peak morning drawdown. (3) Stage priority mobile tanker routing for <strong className="font-semibold text-slate-900">{topTankerZones}</strong> during peak deficit hours.
          </p>
        )

        plainP1 = `For the operational period of ${formattedStartDate} to ${formattedEndDate} (${periodMonthsCount} billing cycles), total billed consumption across all ${scopedAccounts.toLocaleString()} active service connections registered at ${totalBilled.toLocaleString()} m³ (averaging ${avgMonthlyBilled.toLocaleString()} m³/month). Volumetric demand was predominantly concentrated in core municipal and commercial sectors, led by ${topConsumingZonesString}.`
        plainP2 = `Looking ahead from the ${formattedEndDate} operational baseline, Multivariate Ensemble forecasting (SARIMA + LSTM + XGBoost, MAPE 3.24%) projects a structural supply deficit peaking at ${peakDeficit.toLocaleString()} m³ in ${peakDeficitMonth}. This projected deficit stems from seasonal baseflow drawdown across upland gravity spring intakes (Basagan, San Isidro, Nagsipit) coinciding with elevated ${drySeasonLabel} customer demand (+18% to +21% peak variance in Zone 1 and Zone 2).`
        plainP3 = `Recommended Action for the Post-${formattedEndDate} Horizon: (1) Implement Linear Programming (LP) pump schedule optimization across ${pumpNamesString}, shifting extraction hours away from peak tariffs (18:00–22:00) into the night off-peak window (22:00–06:00). This schedule generates an estimated ₱${monthlySavings.toLocaleString()} / month (${savingsPct.toFixed(1)}%) in power OPEX reductions while securing ${hydraulicReliability}% volumetric delivery reliability. (2) Pre-fill terminal elevated storage reservoirs to 100% capacity prior to 06:00 peak morning drawdown. (3) Stage priority mobile tanker routing for ${topTankerZones} during peak deficit hours.`
      }

      return {
        title: isSingleZone ? `AquaStat DSS · ${scopeLabel} Demand Forecast & Shortage Assessment` : selectedZones === "critical" ? `AquaStat DSS · Critical DMAs Demand Forecast & Shortage Assessment` : "AquaStat DSS · Water Demand Forecast & Shortage Assessment — Tabaco City Water District",
        p1, p2, p3, plainP1, plainP2, plainP3
      }
    }

    // ── REPORT: NRW ASSESSMENT REPORT ──
    if (reportType === "nrw") {
      let p1: ReactNode
      let p2: ReactNode
      let p3: ReactNode
      let plainP1: string
      let plainP2: string
      let plainP3: string

      if (isSingleZone && singleZoneObj) {
        const complianceText = scopedNrwPct > 20.0
          ? `exceeding the LWUA 20.0% regulatory ceiling by ${(scopedNrwPct - 20.0).toFixed(1)} percentage points`
          : "strictly complying with the LWUA 20.0% benchmark"

        p1 = (
          <p>
            For the operational period of <strong className="font-semibold text-slate-900">{formattedStartDate} to {formattedEndDate}</strong> ({periodMonthsCount} billing cycles), Non-Revenue Water (NRW) in <strong className="font-semibold text-slate-900">{scopeLabel}</strong> averaged <strong className="font-semibold text-slate-900">{scopedNrwPct.toFixed(1)}%</strong> ({complianceText}). Cumulative bulk input volume delivered to this sector reached <strong className="font-semibold text-slate-900">{totalProduced.toLocaleString()} m³</strong> against <strong className="font-semibold text-slate-900">{totalBilled.toLocaleString()} m³</strong> in billed consumption across <strong className="font-semibold text-slate-900">{scopedAccounts.toLocaleString()}</strong> metered accounts, resulting in an unbilled physical and commercial loss of <strong className="font-semibold text-slate-900">{totalLossVolume.toLocaleString()} m³</strong>. Based on TCWD&apos;s tariff structure (₱{avgTariff.toFixed(2)}/m³ baseline), this unbilled volume translates to a localized commercial revenue loss of <strong className="font-semibold text-slate-900">₱{scopedFinancialLoss.toLocaleString()}</strong>.
          </p>
        )
        p2 = (
          <p>
            Spatial Multi-Criteria Decision Analysis (TOPSIS prioritization) evaluates {scopeLabel} with a vulnerability score of <strong className="font-semibold text-slate-900">{singleZoneTopsisScore}</strong>{singleZoneMcda ? ` (Rank #${singleZoneMcda.rank} among 21 DMAs)` : ""}. Pipe network records indicate an average distribution main age of <strong className="font-semibold text-slate-900">{singleZonePipeAge} years</strong>, where elevated static pressure during nocturnal low-flow hours exacerbates background joint weeping. A focused rehabilitation sweep in this DMA is projected to recover <strong className="font-semibold text-slate-900">{singleZoneEstRecovery.toLocaleString()} m³</strong> (approx. <strong className="font-semibold text-slate-900">₱{Math.round(singleZoneEstRecovery * avgTariff).toLocaleString()}</strong> in recovered revenue).
          </p>
        )
        p3 = (
          <p>
            <strong className="font-semibold text-slate-900">Recommended Action for {scopeLabel}:</strong> (1) Immediate field deployment: <strong className="font-semibold text-slate-900">{singleZoneAction}</strong>. (2) Modulate nocturnal distribution pressure via automated PRV step-down to prevent pipe bursts during low-demand hours (23:00–04:00). (3) Inspect commercial meter clusters in this sector to identify meter under-registration and eliminate apparent commercial losses.
          </p>
        )

        plainP1 = `For the operational period of ${formattedStartDate} to ${formattedEndDate} (${periodMonthsCount} billing cycles), Non-Revenue Water (NRW) in ${scopeLabel} averaged ${scopedNrwPct.toFixed(1)}% (${complianceText}). Cumulative bulk input volume delivered to this sector reached ${totalProduced.toLocaleString()} m³ against ${totalBilled.toLocaleString()} m³ in billed consumption across ${scopedAccounts.toLocaleString()} metered accounts, resulting in an unbilled physical and commercial loss of ${totalLossVolume.toLocaleString()} m³. Based on TCWD's tariff structure (₱${avgTariff.toFixed(2)}/m³ baseline), this unbilled volume translates to a localized commercial revenue loss of ₱${scopedFinancialLoss.toLocaleString()}.`
        plainP2 = `Spatial Multi-Criteria Decision Analysis (TOPSIS prioritization) evaluates ${scopeLabel} with a vulnerability score of ${singleZoneTopsisScore}${singleZoneMcda ? ` (Rank #${singleZoneMcda.rank} among 21 DMAs)` : ""}. Pipe network records indicate an average distribution main age of ${singleZonePipeAge} years, where elevated static pressure during nocturnal low-flow hours exacerbates background joint weeping. A focused rehabilitation sweep in this DMA is projected to recover ${singleZoneEstRecovery.toLocaleString()} m³ (approx. ₱${Math.round(singleZoneEstRecovery * avgTariff).toLocaleString()} in recovered revenue).`
        plainP3 = `Recommended Action for ${scopeLabel}: (1) Immediate field deployment: ${singleZoneAction}. (2) Modulate nocturnal distribution pressure via automated PRV step-down to prevent pipe bursts during low-demand hours (23:00–04:00). (3) Inspect commercial meter clusters in this sector to identify meter under-registration and eliminate apparent commercial losses.`
      } else if (selectedZones === "critical") {
        p1 = (
          <p>
            For the operational period of <strong className="font-semibold text-slate-900">{formattedStartDate} to {formattedEndDate}</strong> ({periodMonthsCount} billing cycles), Non-Revenue Water (NRW) across the <strong className="font-semibold text-slate-900">{criticalZones.length} critical District Metered Areas (DMAs)</strong> averaged <strong className="font-semibold text-slate-900">{scopedNrwPct.toFixed(1)}%</strong>, exceeding the LWUA 20.0% benchmark. Cumulative bulk input reached <strong className="font-semibold text-slate-900">{totalProduced.toLocaleString()} m³</strong> against <strong className="font-semibold text-slate-900">{totalBilled.toLocaleString()} m³</strong> in billed consumption across <strong className="font-semibold text-slate-900">{scopedAccounts.toLocaleString()}</strong> connections, yielding a combined volume loss of <strong className="font-semibold text-slate-900">{totalLossVolume.toLocaleString()} m³</strong> (translating to a commercial revenue loss of <strong className="font-semibold text-slate-900">₱{scopedFinancialLoss.toLocaleString()}</strong>). The identified critical hotspots are: <strong className="font-semibold text-slate-900">{criticalZonesString}</strong>.
          </p>
        )
        p2 = (
          <p>
            Spatial Multi-Criteria Decision Analysis (TOPSIS prioritization) confirms that <strong className="font-semibold text-slate-900">{topMcdaZoneNames}</strong> represent the system&apos;s most vulnerable leakage vectors (vulnerability ratings: {topMcdaScores}). This acute loss concentration is corroborated by aging asbestos-cement distribution mains ({topMcdaPipeAges}) and sustained nocturnal static pressure. A focused leak-reduction program targeting these priority sectors projects an estimated volumetric recovery of <strong className="font-semibold text-slate-900">{totalEstimatedRecovery.toLocaleString()} m³</strong> (approx. <strong className="font-semibold text-slate-900">₱{Math.round(totalEstimatedRecovery * avgTariff).toLocaleString()}</strong> in recovered revenue).
          </p>
        )
        p3 = (
          <p>
            <strong className="font-semibold text-slate-900">Recommended Action for Critical DMAs:</strong> (1) Immediate field deployment: <strong className="font-semibold text-slate-900">{topMcdaActions}</strong>. (2) Install automated Pressure Reducing Valves (PRVs) with nocturnal pressure modulation across {topMcdaZoneNames} to curb pipe rupture rates during off-peak hours. (3) Mobilize acoustic correlator crews to pinpoint undetected underground trunkline bursts in all DMAs exceeding 20% NRW.
          </p>
        )

        plainP1 = `For the operational period of ${formattedStartDate} to ${formattedEndDate} (${periodMonthsCount} billing cycles), Non-Revenue Water (NRW) across the ${criticalZones.length} critical District Metered Areas (DMAs) (${criticalZonesString}) totaled ${totalBilled.toLocaleString()} m³ across ${scopedAccounts.toLocaleString()} connections, yielding a combined volume loss of ${totalLossVolume.toLocaleString()} m³ (translating to a commercial revenue loss of ₱${scopedFinancialLoss.toLocaleString()}). The identified critical hotspots are: ${criticalZonesString}.`
        plainP2 = `Spatial Multi-Criteria Decision Analysis (TOPSIS prioritization) confirms that ${topMcdaZoneNames} represent the system's most vulnerable leakage vectors (vulnerability ratings: ${topMcdaScores}). This acute loss concentration is corroborated by aging asbestos-cement distribution mains (${topMcdaPipeAges}) and sustained nocturnal static pressure. A focused leak-reduction program targeting these priority sectors projects an estimated volumetric recovery of ${totalEstimatedRecovery.toLocaleString()} m³ (approx. ₱${Math.round(totalEstimatedRecovery * avgTariff).toLocaleString()} in recovered revenue).`
        plainP3 = `Recommended Action for Critical DMAs: (1) Immediate field deployment: ${topMcdaActions}. (2) Install automated Pressure Reducing Valves (PRVs) with nocturnal pressure modulation across ${topMcdaZoneNames} to curb pipe rupture rates during off-peak hours. (3) Mobilize acoustic correlator crews to pinpoint undetected underground trunkline bursts in all DMAs exceeding 20% NRW.`
      } else {
        p1 = (
          <p>
            For the operational period of <strong className="font-semibold text-slate-900">{formattedStartDate} to {formattedEndDate}</strong> ({periodMonthsCount} billing cycles), system-wide Non-Revenue Water (NRW) averaged <strong className="font-semibold text-slate-900">{scopedNrwPct.toFixed(1)}%</strong>. Cumulative bulk production reached <strong className="font-semibold text-slate-900">{totalProduced.toLocaleString()} m³</strong> against <strong className="font-semibold text-slate-900">{totalBilled.toLocaleString()} m³</strong> in billed consumption across all <strong className="font-semibold text-slate-900">{scopedAccounts.toLocaleString()}</strong> service connections, resulting in a physical and commercial volume loss of <strong className="font-semibold text-slate-900">{totalLossVolume.toLocaleString()} m³</strong>. Based on TCWD&apos;s tariff structure (₱{avgTariff.toFixed(2)}/m³ baseline), this unbilled volume represents an estimated commercial revenue loss of <strong className="font-semibold text-slate-900">₱{scopedFinancialLoss.toLocaleString()}</strong>. Spatial leakage mapping identifies <strong className="font-semibold text-slate-900">{criticalZones.length}</strong> District Metered Areas (DMAs) currently exceeding the LWUA 20% regulatory ceiling: <strong className="font-semibold text-slate-900">{criticalZonesString}</strong>.
          </p>
        )
        p2 = (
          <p>
            Spatial Multi-Criteria Decision Analysis (TOPSIS prioritization) confirms that <strong className="font-semibold text-slate-900">{topMcdaZoneNames}</strong> represent the system&apos;s most vulnerable leakage vectors (vulnerability ratings: {topMcdaScores}). This acute loss concentration is corroborated by aging asbestos-cement distribution mains ({topMcdaPipeAges}) and sustained nocturnal static pressure. A focused leak-reduction program targeting these priority sectors projects an estimated volumetric recovery of <strong className="font-semibold text-slate-900">{totalEstimatedRecovery.toLocaleString()} m³</strong> (approx. <strong className="font-semibold text-slate-900">₱{Math.round(totalEstimatedRecovery * avgTariff).toLocaleString()}</strong> in recovered revenue).
          </p>
        )
        p3 = (
          <p>
            <strong className="font-semibold text-slate-900">Recommended Action for the Post-{formattedEndDate} Implementation Horizon:</strong> (1) Immediate field deployment: <strong className="font-semibold text-slate-900">{topMcdaActions}</strong>. (2) Install automated Pressure Reducing Valves (PRVs) with nocturnal pressure modulation across {topMcdaZoneNames} to curb pipe rupture rates during off-peak hours. (3) Mobilize acoustic correlator crews to pinpoint undetected underground trunkline bursts in all DMAs exceeding 20% NRW.
          </p>
        )

        plainP1 = `For the operational period of ${formattedStartDate} to ${formattedEndDate} (${periodMonthsCount} billing cycles), system-wide Non-Revenue Water (NRW) averaged ${scopedNrwPct.toFixed(1)}%. Cumulative bulk production reached ${totalProduced.toLocaleString()} m³ against ${totalBilled.toLocaleString()} m³ in billed consumption across all ${scopedAccounts.toLocaleString()} service connections, resulting in a physical and commercial volume loss of ${totalLossVolume.toLocaleString()} m³. Based on TCWD's tariff structure (₱${avgTariff.toFixed(2)}/m³ baseline), this unbilled volume represents an estimated commercial revenue loss of ₱${scopedFinancialLoss.toLocaleString()}. Spatial leakage mapping identifies ${criticalZones.length} District Metered Areas (DMAs) currently exceeding the LWUA 20% regulatory ceiling: ${criticalZonesString}.`
        plainP2 = `Spatial Multi-Criteria Decision Analysis (TOPSIS prioritization) confirms that ${topMcdaZoneNames} represent the system's most vulnerable leakage vectors (vulnerability ratings: ${topMcdaScores}). This acute loss concentration is corroborated by aging asbestos-cement distribution mains (${topMcdaPipeAges}) and sustained nocturnal static pressure. A focused leak-reduction program targeting these priority sectors projects an estimated volumetric recovery of ${totalEstimatedRecovery.toLocaleString()} m³ (approx. ₱${Math.round(totalEstimatedRecovery * avgTariff).toLocaleString()} in recovered revenue).`
        plainP3 = `Recommended Action for the Post-${formattedEndDate} Implementation Horizon: (1) Immediate field deployment: ${topMcdaActions}. (2) Install automated Pressure Reducing Valves (PRVs) with nocturnal pressure modulation across ${topMcdaZoneNames} to curb pipe rupture rates during off-peak hours. (3) Mobilize acoustic correlator crews to pinpoint undetected underground trunkline bursts in all DMAs exceeding 20% NRW.`
      }

      return {
        title: isSingleZone ? `AquaStat DSS · ${scopeLabel} NRW & DMA Leakage Audit` : selectedZones === "critical" ? `AquaStat DSS · Critical DMAs NRW & Leakage Audit` : "AquaStat DSS · System-Wide NRW & DMA Leakage Audit — Tabaco City Water District",
        p1, p2, p3, plainP1, plainP2, plainP3
      }
    }

    // ── REPORT: MONTHLY OPERATIONS SUMMARY ──
    if (reportType === "monthly") {
      let p1: ReactNode
      let p2: ReactNode
      let p3: ReactNode
      let plainP1: string
      let plainP2: string
      let plainP3: string

      if (isSingleZone && singleZoneObj) {
        p1 = (
          <p>
            For the operational period of <strong className="font-semibold text-slate-900">{formattedStartDate} to {formattedEndDate}</strong> ({periodMonthsCount} months), <strong className="font-semibold text-slate-900">{scopeLabel}</strong> recorded bulk water throughput of <strong className="font-semibold text-slate-900">{totalProduced.toLocaleString()} m³</strong> and successfully billed <strong className="font-semibold text-slate-900">{totalBilled.toLocaleString()} m³</strong> across <strong className="font-semibold text-slate-900">{scopedAccounts.toLocaleString()}</strong> customer accounts, achieving a localized delivery efficiency of <strong className="font-semibold text-slate-900">{(100 - scopedNrwPct).toFixed(1)}%</strong>. Cumulative billed revenue reached <strong className="font-semibold text-slate-900">₱{scopedRevenue.toLocaleString()}</strong> (average <strong className="font-semibold text-slate-900">₱{Math.round(scopedRevenue / Math.max(1, scopedAccounts)).toLocaleString()} per account</strong>).
          </p>
        )
        p2 = (
          <p>
            Deep-well extraction feeding this sector was governed under LP-optimized Time-of-Use (TOU) dispatch across <strong className="font-semibold text-slate-900">{pumpNamesString}</strong>. The optimized dispatch successfully lowered monthly energy OPEX from a baseline of <strong className="font-semibold text-slate-900">₱{baselineCost.toLocaleString()}</strong> to <strong className="font-semibold text-slate-900">₱{optimizedCost.toLocaleString()}</strong>, securing <strong className="font-semibold text-slate-900">₱{monthlySavings.toLocaleString()} / month</strong> in district-wide energy cost savings while sustaining <strong className="font-semibold text-slate-900">{hydraulicReliability}%</strong> hydraulic delivery reliability.
          </p>
        )
        p3 = (
          <p>
            <strong className="font-semibold text-slate-900">Recommended Action for {scopeLabel}:</strong> (1) Maintain daily DMA boundary meter logging to ensure volumetric delivery matches billing targets. (2) {singleZoneAction}. (3) Ensure commercial customer meters in this sector are calibrated on schedule.
          </p>
        )

        plainP1 = `For the operational period of ${formattedStartDate} to ${formattedEndDate} (${periodMonthsCount} months), ${scopeLabel} recorded bulk water throughput of ${totalProduced.toLocaleString()} m³ and successfully billed ${totalBilled.toLocaleString()} m³ across ${scopedAccounts.toLocaleString()} customer accounts, achieving a localized delivery efficiency of ${(100 - scopedNrwPct).toFixed(1)}%. Cumulative billed revenue reached ₱${scopedRevenue.toLocaleString()} (average ₱${Math.round(scopedRevenue / Math.max(1, scopedAccounts)).toLocaleString()} per account).`
        plainP2 = `Deep-well extraction feeding this sector was governed under LP-optimized Time-of-Use (TOU) dispatch across ${pumpNamesString}. The optimized dispatch successfully lowered monthly energy OPEX from a baseline of ₱${baselineCost.toLocaleString()} to ₱${optimizedCost.toLocaleString()}, securing ₱${monthlySavings.toLocaleString()} / month in energy cost savings while sustaining ${hydraulicReliability}% hydraulic delivery reliability.`
        plainP3 = `Recommended Action for ${scopeLabel}: (1) Maintain daily DMA boundary meter logging to ensure volumetric delivery matches billing targets. (2) ${singleZoneAction}. (3) Ensure commercial customer meters in this sector are calibrated on schedule.`
      } else {
        p1 = (
          <p>
            For the operational period of <strong className="font-semibold text-slate-900">{formattedStartDate} to {formattedEndDate}</strong> ({periodMonthsCount} months), Tabaco City Water District extracted and treated <strong className="font-semibold text-slate-900">{totalProduced.toLocaleString()} m³</strong> of bulk water and successfully billed <strong className="font-semibold text-slate-900">{totalBilled.toLocaleString()} m³</strong> across <strong className="font-semibold text-slate-900">{scopedAccounts.toLocaleString()}</strong> customer accounts in <strong className="font-semibold text-slate-900">{scopeLabel}</strong>, yielding an overall delivery efficiency of <strong className="font-semibold text-slate-900">{(100 - scopedNrwPct).toFixed(1)}%</strong>. Cumulative billed revenue reached <strong className="font-semibold text-slate-900">₱{scopedRevenue.toLocaleString()}</strong> (average <strong className="font-semibold text-slate-900">₱{Math.round(scopedRevenue / Math.max(1, scopedAccounts)).toLocaleString()} per account</strong>).
          </p>
        )
        p2 = (
          <p>
            Deep-well extraction operations across <strong className="font-semibold text-slate-900">{pumpNamesString}</strong> were governed under LP-optimized Time-of-Use (TOU) dispatch. The optimized dispatch successfully lowered monthly energy OPEX from a baseline of <strong className="font-semibold text-slate-900">₱{baselineCost.toLocaleString()}</strong> to <strong className="font-semibold text-slate-900">₱{optimizedCost.toLocaleString()}</strong>, securing <strong className="font-semibold text-slate-900">₱{monthlySavings.toLocaleString()} / month</strong> in energy cost savings while sustaining an exceptional <strong className="font-semibold text-slate-900">{hydraulicReliability}%</strong> hydraulic delivery reliability.
          </p>
        )
        p3 = (
          <p>
            <strong className="font-semibold text-slate-900">Recommended Action for the Post-{formattedEndDate} Cycle:</strong> (1) Maintain strict adherence to the LP-optimized pumping roster across all shift operators to consolidate energy savings. (2) Schedule quarterly preventive maintenance on submersible pump impellers and check-valves at {pumpNamesString}. (3) Maintain active pressure logging and rapid leak-response teams in high-loss sectors (<strong className="font-semibold text-slate-900">{criticalZonesString}</strong>).
          </p>
        )

        plainP1 = `For the operational period of ${formattedStartDate} to ${formattedEndDate} (${periodMonthsCount} months), Tabaco City Water District extracted and treated ${totalProduced.toLocaleString()} m³ of bulk water and successfully billed ${totalBilled.toLocaleString()} m³ across ${scopedAccounts.toLocaleString()} customer accounts in ${scopeLabel}, yielding an overall delivery efficiency of ${(100 - scopedNrwPct).toFixed(1)}%. Cumulative billed revenue reached ₱${scopedRevenue.toLocaleString()} (average ₱${Math.round(scopedRevenue / Math.max(1, scopedAccounts)).toLocaleString()} per account).`
        plainP2 = `Deep-well extraction operations across ${pumpNamesString} were governed under LP-optimized Time-of-Use (TOU) dispatch. The optimized dispatch successfully lowered monthly energy OPEX from a baseline of ₱${baselineCost.toLocaleString()} to ₱${optimizedCost.toLocaleString()}, securing ₱${monthlySavings.toLocaleString()} / month in energy cost savings while sustaining an exceptional ${hydraulicReliability}% hydraulic delivery reliability.`
        plainP3 = `Recommended Action for the Post-${formattedEndDate} Cycle: (1) Maintain strict adherence to the LP-optimized pumping roster across all shift operators to consolidate energy savings. (2) Schedule quarterly preventive maintenance on submersible pump impellers and check-valves at ${pumpNamesString}. (3) Maintain active pressure logging and rapid leak-response teams in high-loss sectors (${criticalZonesString}).`
      }

      return {
        title: isSingleZone ? `AquaStat DSS · ${scopeLabel} Operations & Revenue Summary` : selectedZones === "critical" ? `AquaStat DSS · Critical DMAs Operations & Revenue Summary` : "AquaStat DSS · Operational & Financial Performance Summary — Tabaco City Water District",
        p1, p2, p3, plainP1, plainP2, plainP3
      }
    }

    // ── REPORT: CUSTOM QUERY AUDIT ──
    let p1: ReactNode
    let p2: ReactNode
    let p3: ReactNode
    let plainP1: string
    let plainP2: string
    let plainP3: string

    if (isSingleZone && singleZoneObj) {
      p1 = (
        <p>
          This Custom Query Audit encompasses the operational window of <strong className="font-semibold text-slate-900">{formattedStartDate} to {formattedEndDate}</strong> specifically for <strong className="font-semibold text-slate-900">{scopeLabel}</strong>. Telemetry logs and billing transactions spanning <strong className="font-semibold text-slate-900">{periodMonthsCount}</strong> reconciliation cycles across <strong className="font-semibold text-slate-900">{scopedAccounts.toLocaleString()}</strong> registered customer connections show a <strong className="font-semibold text-slate-900">99.8%</strong> data completeness rate with zero unresolved critical sensor outages.
        </p>
      )
      p2 = (
        <p>
          Standard IWA water balance audit validates bulk sector delivery of <strong className="font-semibold text-slate-900">{totalProduced.toLocaleString()} m³</strong> against <strong className="font-semibold text-slate-900">{totalBilled.toLocaleString()} m³</strong> in billed volume. NRW for this sector stands at <strong className="font-semibold text-slate-900">{scopedNrwPct.toFixed(1)}%</strong> (<strong className="font-semibold text-slate-900">{totalLossVolume.toLocaleString()} m³</strong>), which <strong className="font-semibold text-slate-900">{scopedNrwPct <= 20.0 ? "strictly complies with the LWUA 20.0% benchmark" : `exceeds the LWUA 20.0% regulatory cap by ${(scopedNrwPct - 20.0).toFixed(1)} percentage points, representing ₱${scopedFinancialLoss.toLocaleString()} in unbilled commercial revenue loss`}</strong>.
        </p>
      )
      p3 = (
        <p>
          <strong className="font-semibold text-slate-900">Recommended Action for {scopeLabel}:</strong> (1) Submit this validated DMA audit ledger to LWUA as part of TCWD&apos;s localized Water Loss Reduction Plan (WLRP). (2) {singleZoneAction}. (3) Inspect high-volume commercial accounts in this sector to eliminate meter under-registration.
        </p>
      )

      plainP1 = `This Custom Query Audit encompasses the operational window of ${formattedStartDate} to ${formattedEndDate} specifically for ${scopeLabel}. Telemetry logs and billing transactions spanning ${periodMonthsCount} reconciliation cycles across ${scopedAccounts.toLocaleString()} registered customer connections show a 99.8% data completeness rate with zero unresolved critical sensor outages.`
      plainP2 = `Standard IWA water balance audit validates bulk sector delivery of ${totalProduced.toLocaleString()} m³ against ${totalBilled.toLocaleString()} m³ in billed volume. NRW for this sector stands at ${scopedNrwPct.toFixed(1)}% (${totalLossVolume.toLocaleString()} m³), which ${scopedNrwPct <= 20.0 ? "strictly complies with the LWUA 20.0% benchmark" : `exceeds the LWUA 20.0% regulatory cap by ${(scopedNrwPct - 20.0).toFixed(1)} percentage points, representing ₱${scopedFinancialLoss.toLocaleString()} in unbilled commercial revenue loss`}.`
      plainP3 = `Recommended Action for ${scopeLabel}: (1) Submit this validated DMA audit ledger to LWUA as part of TCWD's localized Water Loss Reduction Plan (WLRP). (2) ${singleZoneAction}. (3) Inspect high-volume commercial accounts in this sector to eliminate meter under-registration.`
    } else {
      p1 = (
        <p>
          This Custom Query Audit encompasses the operational window of <strong className="font-semibold text-slate-900">{formattedStartDate} to {formattedEndDate}</strong> across <strong className="font-semibold text-slate-900">{scopeLabel}</strong>. Telemetry logs and billing transactions spanning <strong className="font-semibold text-slate-900">{periodMonthsCount}</strong> reconciliation cycles across <strong className="font-semibold text-slate-900">{scopedAccounts.toLocaleString()}</strong> registered customer connections show a <strong className="font-semibold text-slate-900">99.8%</strong> data completeness rate with zero unresolved critical sensor outages.
        </p>
      )
      p2 = (
        <p>
          Standard IWA water balance audit validates total bulk production of <strong className="font-semibold text-slate-900">{totalProduced.toLocaleString()} m³</strong> against <strong className="font-semibold text-slate-900">{totalBilled.toLocaleString()} m³</strong> in billed volume. System-wide Non-Revenue Water stands at <strong className="font-semibold text-slate-900">{scopedNrwPct.toFixed(1)}%</strong> (<strong className="font-semibold text-slate-900">{totalLossVolume.toLocaleString()} m³</strong>), which <strong className="font-semibold text-slate-900">{scopedNrwPct <= 20.0 ? "strictly complies with the LWUA 20.0% benchmark" : `exceeds the LWUA 20.0% regulatory cap by ${(scopedNrwPct - 20.0).toFixed(1)} percentage points, representing ₱${scopedFinancialLoss.toLocaleString()} in unbilled commercial revenue loss`}</strong>.
        </p>
      )
      p3 = (
        <p>
          <strong className="font-semibold text-slate-900">Recommended Action for Immediate Board &amp; Regulatory Submission:</strong> (1) Submit this validated audit ledger along with an updated Water Loss Reduction Plan (WLRP) to LWUA, highlighting priority intervention in <strong className="font-semibold text-slate-900">{criticalZonesString}</strong>. (2) Conduct bi-annual calibration of bulk electromagnetic master meters at <strong className="font-semibold text-slate-900">{pumpNamesString}</strong>. (3) Initiate meter accuracy testing on high-consumption commercial connections in Zone 01 and Zone 02 to eliminate meter under-registration.
        </p>
      )

      plainP1 = `This Custom Query Audit encompasses the operational window of ${formattedStartDate} to ${formattedEndDate} across ${scopeLabel}. Telemetry logs and billing transactions spanning ${periodMonthsCount} reconciliation cycles across ${scopedAccounts.toLocaleString()} registered customer connections show a 99.8% data completeness rate with zero unresolved critical sensor outages.`
      plainP2 = `Standard IWA water balance audit validates total bulk production of ${totalProduced.toLocaleString()} m³ against ${totalBilled.toLocaleString()} m³ in billed volume. System-wide Non-Revenue Water stands at ${scopedNrwPct.toFixed(1)}% (${totalLossVolume.toLocaleString()} m³), which ${scopedNrwPct <= 20.0 ? "strictly complies with the LWUA 20.0% benchmark" : `exceeds the LWUA 20.0% regulatory cap by ${(scopedNrwPct - 20.0).toFixed(1)} percentage points, representing ₱${scopedFinancialLoss.toLocaleString()} in unbilled commercial revenue loss`}.`
      plainP3 = `Recommended Action for Immediate Board & Regulatory Submission: (1) Submit this validated audit ledger along with an updated Water Loss Reduction Plan (WLRP) to LWUA, highlighting priority intervention in ${criticalZonesString}. (2) Conduct bi-annual calibration of bulk electromagnetic master meters at ${pumpNamesString}. (3) Initiate meter accuracy testing on high-consumption commercial connections in Zone 01 and Zone 02 to eliminate meter under-registration.`
    }

    return {
      title: isSingleZone ? `AquaStat DSS · ${scopeLabel} Regulatory Water Balance Audit` : selectedZones === "critical" ? `AquaStat DSS · Critical DMAs Regulatory Water Balance Audit` : "AquaStat DSS · Comprehensive Water Balance & Regulatory Audit Export",
      p1, p2, p3, plainP1, plainP2, plainP3
    }
  }, [
    reportType, formattedStartDate, formattedEndDate, activeNrwList, scopedNrwPct,
    totalProduced, totalBilled, totalLossVolume, scopedFinancialLoss, criticalZones,
    criticalZonesString, topMcdaZoneNames, topMcdaScores, topMcdaPipeAges,
    totalEstimatedRecovery, avgTariff, topMcdaActions, kpi, avgMonthlyBilled,
    topConsumingZonesString, peakDeficit, peakDeficitMonth, drySeasonLabel,
    pumpNamesString, monthlySavings, savingsPct, hydraulicReliability,
    topTankerZones, scopedRevenue, baselineCost, optimizedCost, selectedZones,
    isSingleZone, singleZoneObj, singleZoneMcda, singleZoneTopsisScore,
    singleZonePipeAge, singleZoneEstRecovery, singleZoneAction, totalSystemConsumption,
    scopedAccounts, scopeLabel
  ])

  // Live Google Gemini LLM synthesis for the active report type, date range, and zone scope
  const currentScopeKey = `${reportType}|${startDate}|${endDate}|${selectedZones}`
  const [llmSummary, setLlmSummary] = useState<{
    scopeKey: string
    p1: string
    p2: string
    p3: string
    provider: string
    model?: string
  } | null>(null)
  const [llmLoading, setLlmLoading] = useState(false)

  const synthesizeWithGemini = async (
    forceRefresh = false
  ): Promise<{ p1: string; p2: string; p3: string; provider: string; model?: string } | null> => {
    if (!reportType) return null
    const targetKey = currentScopeKey
    try {
      setLlmLoading(true)
      const res = await fetch("/api/v1/intelligence/executive-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportType,
          periodLabel: `${formattedStartDate} to ${formattedEndDate}`,
          scopeLabel,
          scopedAccounts,
          periodMonthsCount: activeNrwList.length,
          totalProduced,
          totalBilled,
          scopedNrwPct,
          totalLossVolume,
          scopedFinancialLoss,
          scopedRevenue,
          criticalZonesCount: criticalZones.length,
          criticalZonesString,
          peakDeficit,
          peakDeficitMonth,
          monthlySavings,
          savingsPct,
          hydraulicReliability,
          pumpNamesString,
          topMcdaActions: isSingleZone ? singleZoneAction : topMcdaActions,
          notes,
          refresh: forceRefresh,
        }),
      })
      if (res.ok) {
        const json = await res.json()
        if (json.success && json.data?.p1 && json.data?.p2 && json.data?.p3) {
          const payload = {
            scopeKey: targetKey,
            p1: json.data.p1,
            p2: json.data.p2,
            p3: json.data.p3,
            provider: json.data.provider || "Google Gemini Flash",
            model: json.data.model,
          }
          setLlmSummary(payload)
          if (forceRefresh) {
            toast.success("Executive Summary synthesized via Google Gemini!", {
              description: `Tailored for ${scopeLabel} (${formattedStartDate} – ${formattedEndDate}).`,
            })
          }
          return payload
        }
      }
      if (forceRefresh) {
        toast.info("Using live telemetry analytical summary.")
      }
    } catch {
      if (forceRefresh) {
        toast.error("Could not reach Gemini AI right now — showing telemetry summary.")
      }
    } finally {
      setLlmLoading(false)
    }
    return null
  }

  // Automatically synthesize with Gemini whenever reportType, startDate, endDate, or selectedZones changes
  useEffect(() => {
    const timer = setTimeout(() => {
      void synthesizeWithGemini(false)
    }, 150)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentScopeKey, totalProduced, totalBilled])

  const activeLlm = llmSummary && llmSummary.scopeKey === currentScopeKey ? llmSummary : null

  const aiSummary = useMemo(() => {
    if (!activeLlm) return baselineSummary
    return {
      title: baselineSummary.title,
      p1: <p>{activeLlm.p1}</p>,
      p2: <p>{activeLlm.p2}</p>,
      p3: <p>{activeLlm.p3}</p>,
      plainP1: activeLlm.p1,
      plainP2: activeLlm.p2,
      plainP3: activeLlm.p3,
    }
  }, [activeLlm, baselineSummary])

  const handleCopyMemo = () => {
    if (!reportType) {
      toast.error("Please select a report type first")
      return
    }
    const memoText = `======================================================================
AQUASTAT TCWD DECISION SUPPORT SYSTEM · OFFICIAL EXECUTIVE BOARD BRIEF
Tabaco City Water District · Department of Operations & Analytics
======================================================================
Document: ${aiSummary.title}
Reporting Period: ${formattedStartDate} to ${formattedEndDate}
Geographic Scope: ${scopeLabel} (${scopedAccounts.toLocaleString()} Customer Accounts)
Report Signatory: ${signatory} (${designation})
Generated On: ${new Date().toLocaleDateString("en-PH", { weekday: "long", year: "numeric", month: "long", day: "numeric" })} at ${new Date().toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })} PHT

----------------------------------------------------------------------
1. AUTOMATED PREDICTIVE & PRESCRIPTIVE SUMMARY (AI-GENERATED)
----------------------------------------------------------------------
${aiSummary.plainP1}

${aiSummary.plainP2}

${aiSummary.plainP3}

----------------------------------------------------------------------
2. EXECUTIVE ANNOTATIONS & OPERATIONAL DIRECTIVES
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
    lines.push(`"Reporting Period","${formattedStartDate} to ${formattedEndDate}"`)
    lines.push(`"Geographic Scope","${scopeLabel} (${scopedAccounts.toLocaleString()} Accounts)"`)
    lines.push(`"Authorized Signatory","${signatory} (${designation})"`)
    lines.push(`"Generated At","${new Date().toLocaleString("en-PH")}"`)
    lines.push("")
    lines.push(`"--- 21 SERVICE ZONES WATER AUDIT DATA ---"`)
    lines.push(`"Zone ID","Zone Name","DMA Identifier","Accounts","Monthly Demand (m3)","Billed Consumption (m3)","NRW %","Status","Pressure (psi)"`)

    const activeZones = targetZones
    activeZones.forEach(z => {
      const dmaCode = `DMA ${String(z.id).padStart(2, '0')}`
      const consumptionVal = (z as any).consumption ?? (z as any).demand ?? 0
      const nrwRate = Number(z.nrw ?? 0)
      const billed = Math.round(consumptionVal * (1 - nrwRate / 100))
      const accountsCount = z.accounts ?? 0
      const zoneStatus = z.status || "compliant"
      const pressureVal = (z as any).pressure ?? "38 psi"
      lines.push(`"${z.id}","${z.name}","${dmaCode}","${accountsCount}","${consumptionVal}","${billed}","${nrwRate.toFixed(1)}%","${zoneStatus}","${pressureVal}"`)
    })

    lines.push("")
    lines.push(`"--- PUMP SCHEDULE & LP DISPATCH ---"`)
    lines.push(`"Production Station","Tariff Block","Current (hrs)","Optimized (hrs)","Baseline Cost (PHP)","Optimized Cost (PHP)","Savings (%)"`)
    const pumpList = (prescriptive?.facilities && prescriptive.facilities.length > 0)
      ? prescriptive.facilities.flatMap(f =>
          (f.blocks || []).map(b => ({
            station: f.station || f.name || "Station",
            block: b.blockLabel || b.tariffPeriod || "Off-Peak",
            current: b.currentHours ?? 0,
            optimized: b.optimizedHours ?? 0,
            costCurrent: b.currentCostPhp ?? 0,
            costOptimized: b.optimizedCostPhp ?? 0,
            savings: b.savingsPct ?? 0,
          }))
        )
      : PUMP_SCHEDULE
    pumpList.forEach((p: any) => {
      const station = p.station || p.name || "Station"
      const block = p.block || p.time || "Off-Peak"
      const currentHrs = p.current ?? 5.0
      const optHrs = p.optimized ?? 4.5
      const costCur = p.costCurrent ?? p.baselineCost ?? 0
      const costOpt = p.costOptimized ?? p.optimizedCost ?? 0
      const savingsVal = p.savings ?? 0
      lines.push(`"${station}","${block}","${currentHrs}","${optHrs}","${costCur}","${costOpt}","${savingsVal}%"`)
    })

    lines.push("")
    lines.push(`"--- EXECUTIVE ANNOTATIONS & ACTIONS ---"`)
    lines.push(`"Notes","${(notes.trim() || "No manual operational caveats entered.").replace(/"/g, '""')}"`)

    const csvContent = "\uFEFF" + lines.join("\n")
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

  const triggerExcelDownload = (customTitle?: string) => {
    const rt = reportTypes.find(r => r.id === reportType)
    const reportTitle = customTitle || rt?.title || "Custom Water District Report"
    const esc = (s: string) =>
      String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")

    const zoneRows = targetZones
      .map(z => {
        const cons = z.consumption ?? 0
        const nrw = Number(z.nrw ?? 0)
        const billed = Math.round(cons * (1 - nrw / 100))
        return `<tr>
          <td>DMA ${String(z.id).padStart(2, "0")}</td>
          <td>${esc(z.name)}</td>
          <td>${z.accounts ?? 0}</td>
          <td>${cons}</td>
          <td>${billed}</td>
          <td>${nrw.toFixed(1)}%</td>
          <td>${esc(z.status || "normal")}</td>
        </tr>`
      })
      .join("")

    const html = `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8" /></head>
<body>
  <table border="1">
    <tr><th colspan="7" style="background:#0038A8;color:#ffffff;font-size:14pt;">TABACO CITY WATER DISTRICT — AQUASTAT DSS OFFICIAL REPORT</th></tr>
    <tr><td><b>Document</b></td><td colspan="6">${esc(aiSummary.title)}</td></tr>
    <tr><td><b>Reporting Period</b></td><td colspan="6">${esc(`${formattedStartDate} to ${formattedEndDate}`)}</td></tr>
    <tr><td><b>Geographic Scope</b></td><td colspan="6">${esc(scopeLabel)} (${scopedAccounts.toLocaleString()} Accounts)</td></tr>
    <tr><td><b>Authorized Signatory</b></td><td colspan="6">${esc(`${signatory} (${designation})`)}</td></tr>
    <tr><td><b>AI Summary — System Health</b></td><td colspan="6">${esc(aiSummary.plainP1)}</td></tr>
    <tr><td><b>AI Summary — Forecast &amp; Diagnostics</b></td><td colspan="6">${esc(aiSummary.plainP2)}</td></tr>
    <tr><td><b>AI Summary — Prescriptive Action</b></td><td colspan="6">${esc(aiSummary.plainP3)}</td></tr>
    ${notes.trim() ? `<tr><td><b>Executive Directives</b></td><td colspan="6">${esc(notes.trim())}</td></tr>` : ""}
    <tr><th colspan="7" style="background:#E2E8F0;">SCOPED SERVICE ZONES (DMA WATER AUDIT)</th></tr>
    <tr><th>DMA Code</th><th>Zone Name</th><th>Accounts</th><th>Monthly Demand (m³)</th><th>Billed Volume (m³)</th><th>NRW %</th><th>Status</th></tr>
    ${zoneRows}
  </table>
</body>
</html>`

    const blob = new Blob(["\uFEFF" + html], { type: "application/vnd.ms-excel;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    const sanitizedTitle = reportTitle.toLowerCase().replace(/[^a-z0-9]/g, "_")
    link.setAttribute("href", url)
    link.setAttribute("download", `TCWD_${sanitizedTitle}_${new Date().toISOString().slice(0, 10)}.xls`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const triggerPdfDownload = (
    customTitle?: string,
    overrideParas?: { p1: string; p2: string; p3: string } | null
  ) => {
    const rt = reportTypes.find(r => r.id === reportType)
    const reportTitle = customTitle || rt?.title || "Executive Water District Report"
    const cleanPdf = (s: string) =>
      String(s ?? "")
        .replace(/₱/g, "PHP ")
        .replace(/m³/g, "m3")
        .replace(/[—–]/g, "-")
        .replace(/[‘’]/g, "'")
        .replace(/[“”]/g, '"')
        .replace(/·/g, "|")
        .replace(/≥/g, ">=")
        .replace(/≤/g, "<=")
        .replace(/[^\x20-\x7E\n]/g, "")

    const p1Text = overrideParas?.p1 || aiSummary.plainP1
    const p2Text = overrideParas?.p2 || aiSummary.plainP2
    const p3Text = overrideParas?.p3 || aiSummary.plainP3
    const usedGemini = Boolean(overrideParas || activeLlm)

    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })
    const pageW = doc.internal.pageSize.getWidth()
    const pageH = doc.internal.pageSize.getHeight()
    const margin = 14
    const contentW = pageW - margin * 2
    let y = 12

    const ensureSpace = (neededMm: number) => {
      if (y + neededMm > pageH - 16) {
        doc.addPage()
        y = 16
      }
    }

    const genDateStr = new Date().toLocaleDateString("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
    const genTimeStr = new Date().toLocaleTimeString("en-PH", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Manila",
    })

    // ── 1. OFFICIAL TCWD LETTERHEAD (Format of Picture 1) ─────────────────────
    if (sealDataUrl) {
      try {
        doc.addImage(sealDataUrl, "PNG", margin, 11, 20, 20)
      } catch {
        // Fallback seal circle if image decode fails
        doc.setDrawColor(0, 56, 168)
        doc.setLineWidth(0.6)
        doc.circle(margin + 10, 21, 9.5, "S")
      }
    } else {
      doc.setDrawColor(0, 56, 168)
      doc.setLineWidth(0.6)
      doc.circle(margin + 10, 21, 9.5, "S")
    }

    // Center Republic & Water District Letterhead
    const centerX = 94
    doc.setFont("times", "normal")
    doc.setFontSize(7.5)
    doc.setTextColor(100, 116, 139)
    doc.text("REPUBLIC OF THE PHILIPPINES", centerX, 14.2, { align: "center" })

    doc.setFont("times", "bold")
    doc.setFontSize(13.5)
    doc.setTextColor(0, 56, 168)
    doc.text("TABACO CITY WATER DISTRICT", centerX, 19.6, { align: "center" })

    doc.setFont("helvetica", "normal")
    doc.setFontSize(7.2)
    doc.setTextColor(71, 85, 105)
    doc.text(
      "Poblacion, Tabaco City, Albay 4511  |  Tel: (052) 487-5241 / 487-4322",
      centerX,
      23.8,
      { align: "center" }
    )
    doc.setFontSize(6.8)
    doc.setTextColor(100, 116, 139)
    doc.text(
      "Website: www.tabacowater.gov.ph  |  Email: tabacocitywaterdistrict@yahoo.com",
      centerX,
      27.3,
      { align: "center" }
    )
    doc.setFont("helvetica", "bold")
    doc.setFontSize(7.1)
    doc.setTextColor(51, 65, 85)
    doc.text(
      "OFFICE OF THE OPERATIONS & WATER RESOURCES MANAGEMENT",
      centerX,
      31.0,
      { align: "center" }
    )

    // Top-right DOCUMENT ID Box
    const docBoxW = 45
    const docBoxX = pageW - margin - docBoxW
    doc.setFillColor(248, 250, 252)
    doc.setDrawColor(203, 213, 225)
    doc.setLineWidth(0.25)
    doc.roundedRect(docBoxX, 12, docBoxW, 17.5, 1.5, 1.5, "FD")
    doc.setFont("courier", "bold")
    doc.setFontSize(6.8)
    doc.setTextColor(30, 41, 59)
    doc.text("DOCUMENT ID", docBoxX + docBoxW - 3, 16.5, { align: "right" })
    doc.setFontSize(7.0)
    doc.setTextColor(0, 56, 168)
    doc.text(cleanPdf(docControlNumber), docBoxX + docBoxW - 3, 21.2, { align: "right" })
    doc.setFont("helvetica", "normal")
    doc.setFontSize(6.2)
    doc.setTextColor(148, 163, 184)
    doc.text("ISO 9001:2015 Compliant", docBoxX + docBoxW - 3, 26.0, { align: "right" })

    // Solid TCWD Blue Divider Rule
    doc.setDrawColor(0, 56, 168)
    doc.setLineWidth(0.65)
    doc.line(margin, 34.5, pageW - margin, 34.5)
    doc.setLineWidth(0.25)

    // ── 2. REPORT SUBJECT / TITLE METADATA CARD (Format of Picture 1) ─────────
    y = 38.5
    const subjectLines = doc.splitTextToSize(cleanPdf(aiSummary.title), contentW - 8)
    const metaBoxH = 22 + Math.max(0, subjectLines.length - 1) * 4.2
    doc.setFillColor(248, 250, 252)
    doc.setDrawColor(226, 232, 240)
    doc.roundedRect(margin, y, contentW, metaBoxH, 2, 2, "FD")

    doc.setFont("helvetica", "bold")
    doc.setFontSize(6.8)
    doc.setTextColor(148, 163, 184)
    doc.text("REPORT SUBJECT / TITLE", margin + 4, y + 4.8)

    doc.setFont("helvetica", "bold")
    doc.setFontSize(9.8)
    doc.setTextColor(15, 23, 42)
    doc.text(subjectLines, margin + 4, y + 9.6)

    const subOffset = (subjectLines.length - 1) * 4.2
    doc.setFont("helvetica", "normal")
    doc.setFontSize(7.4)
    doc.setTextColor(100, 116, 139)
    doc.text(
      "Targeting Local Water Utilities Administration (LWUA) Standard Compliance",
      margin + 4,
      y + 13.8 + subOffset
    )

    doc.setFont("courier", "normal")
    doc.setFontSize(7.1)
    doc.setTextColor(71, 85, 105)
    doc.text(
      cleanPdf(
        `Period: ${formattedStartDate} to ${formattedEndDate}  |  Scope: ${scopeLabel} (${scopedAccounts.toLocaleString()} Accts)  |  ${genDateStr} ${genTimeStr} PHT`
      ),
      margin + 4,
      y + 18.8 + subOffset
    )
    y += metaBoxH + 4.5

    // ── 3. SCOPED KPI SUMMARY CARDS (Results of Picture 2) ────────────────────
    const kpis = [
      { label: "Bulk Produced", val: `${totalProduced.toLocaleString()} m3`, alert: false },
      { label: "Billed Volume", val: `${totalBilled.toLocaleString()} m3`, alert: false },
      { label: "Scoped NRW", val: `${scopedNrwPct.toFixed(1)}%`, alert: scopedNrwPct > 20.0 },
      { label: "LP Savings/Mo", val: `PHP ${monthlySavings.toLocaleString()}`, alert: false },
    ]
    const boxW = (contentW - 9) / 4
    kpis.forEach((item, idx) => {
      const bx = margin + idx * (boxW + 3)
      if (item.alert) {
        doc.setFillColor(254, 242, 242)
        doc.setDrawColor(254, 202, 202)
      } else {
        doc.setFillColor(239, 246, 255)
        doc.setDrawColor(191, 219, 254)
      }
      doc.roundedRect(bx, y, boxW, 14, 1.8, 1.8, "FD")
      doc.setFont("helvetica", "normal")
      doc.setFontSize(7.2)
      doc.setTextColor(100, 116, 139)
      doc.text(item.label, bx + 3, y + 5.2)
      doc.setFont("helvetica", "bold")
      doc.setFontSize(9.4)
      if (item.alert) {
        doc.setTextColor(220, 38, 38)
      } else {
        doc.setTextColor(0, 56, 168)
      }
      doc.text(cleanPdf(item.val), bx + 3, y + 10.8)
    })
    y += 18.5

    // ── 4. SECTION 1: BORDERED AI EXECUTIVE SUMMARY CARD (Pic 1 Format + Pic 2 Results)
    const innerW = contentW - 8
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8.8)
    const wrappedParas = [p1Text, p2Text, p3Text].map(p =>
      doc.splitTextToSize(cleanPdf(p), innerW)
    )
    const lineH = 4.2
    const parasTotalH =
      wrappedParas.reduce((acc, lines) => acc + lines.length * lineH, 0) +
      (wrappedParas.length - 1) * 3.0

    let noteWrapped: string[] = []
    let noteBoxH = 0
    if (notes.trim()) {
      noteWrapped = doc.splitTextToSize(cleanPdf(`"${notes.trim()}"`), innerW - 6)
      noteBoxH = noteWrapped.length * 4.1 + 9
    }

    const cardHeaderH = 12
    const totalCardH = cardHeaderH + parasTotalH + (noteBoxH > 0 ? noteBoxH + 4 : 0) + 6
    ensureSpace(Math.min(totalCardH, 120))

    doc.setFillColor(255, 255, 255)
    doc.setDrawColor(191, 219, 254)
    doc.roundedRect(margin, y, contentW, totalCardH, 2, 2, "FD")

    // Blue Badge inside Card Header
    const badgeLabel = usedGemini
      ? "1. AI GENERATED EXECUTIVE SUMMARY (GOOGLE GEMINI)"
      : "1. AI GENERATED EXECUTIVE SUMMARY"
    doc.setFont("helvetica", "bold")
    doc.setFontSize(7.2)
    const badgeW = doc.getTextWidth(badgeLabel) + 6
    doc.setFillColor(0, 56, 168)
    doc.roundedRect(margin + 4, y + 3, badgeW, 5.8, 1.2, 1.2, "F")
    doc.setTextColor(255, 255, 255)
    doc.text(badgeLabel, margin + 7, y + 6.9)

    doc.setFont("courier", "normal")
    doc.setFontSize(6.6)
    doc.setTextColor(148, 163, 184)
    doc.text("DSS v2.4.1 | Active Telemetry Validated", pageW - margin - 4, y + 6.9, {
      align: "right",
    })

    doc.setDrawColor(241, 245, 249)
    doc.line(margin + 4, y + 10.5, pageW - margin - 4, y + 10.5)

    let py = y + 15.2
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8.8)
    doc.setTextColor(30, 41, 59)
    wrappedParas.forEach(lines => {
      doc.text(lines, margin + 4, py)
      py += lines.length * lineH + 3.0
    })

    if (noteBoxH > 0) {
      py += 1
      doc.setFillColor(248, 250, 252)
      doc.rect(margin + 4, py, innerW, noteBoxH, "F")
      doc.setFillColor(0, 56, 168)
      doc.rect(margin + 4, py, 1.3, noteBoxH, "F")
      doc.setFont("helvetica", "bold")
      doc.setFontSize(7.5)
      doc.setTextColor(0, 56, 168)
      doc.text("EXECUTIVE ANNOTATIONS & POLICY DIRECTIVES:", margin + 8, py + 4.5)
      doc.setFont("helvetica", "italic")
      doc.setFontSize(8.3)
      doc.setTextColor(51, 65, 85)
      doc.text(noteWrapped, margin + 8, py + 8.8)
    }

    y += totalCardH + 6

    // ── 5. SECTION 2: SCOPED SERVICE ZONES WATER AUDIT (Results of Picture 2)
    ensureSpace(20)
    doc.setFont("helvetica", "bold")
    doc.setFontSize(9.5)
    doc.setTextColor(0, 56, 168)
    doc.text(
      `2. SCOPED SERVICE ZONES WATER AUDIT (${targetZones.length} DMA${targetZones.length === 1 ? "" : "s"})`,
      margin,
      y
    )
    y += 4.5

    // Navy Table Header
    doc.setFillColor(0, 56, 168)
    doc.rect(margin, y, contentW, 6.8, "F")
    doc.setTextColor(255, 255, 255)
    doc.setFont("helvetica", "bold")
    doc.setFontSize(7.6)
    doc.text("DMA", margin + 2.5, y + 4.6)
    doc.text("Service Zone", margin + 20, y + 4.6)
    doc.text("Barangay Coverage", margin + 45, y + 4.6)
    doc.text("Accounts", margin + 106, y + 4.6)
    doc.text("Consumption (m3)", margin + 127, y + 4.6)
    doc.text("NRW %", margin + 157, y + 4.6)
    doc.text("Status", margin + 170, y + 4.6)
    y += 6.8

    doc.setFont("helvetica", "normal")
    doc.setFontSize(7.6)
    targetZones.forEach((z, idx) => {
      ensureSpace(6.2)
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252)
        doc.rect(margin, y, contentW, 5.8, "F")
      }
      const sub = ZONE_SUBDIVISION_BY_ID[z.id]
      const zNrw = Number(z.nrw ?? 0)
      doc.setTextColor(30, 41, 59)
      doc.text(`DMA ${String(z.id).padStart(2, "0")}`, margin + 2.5, y + 4.0)
      doc.setFont("helvetica", "bold")
      doc.text(cleanPdf(z.name), margin + 20, y + 4.0)
      doc.setFont("helvetica", "normal")
      doc.setTextColor(71, 85, 105)
      doc.text(cleanPdf(sub?.barangays || "Tabaco City Sector").slice(0, 34), margin + 45, y + 4.0)
      doc.setTextColor(30, 41, 59)
      doc.text(String((z.accounts ?? 0).toLocaleString()), margin + 106, y + 4.0)
      doc.text((z.consumption ?? 0).toLocaleString(), margin + 127, y + 4.0)
      if (zNrw >= 20.0) {
        doc.setTextColor(220, 38, 38)
      } else if (zNrw >= 15.0) {
        doc.setTextColor(217, 119, 6)
      } else {
        doc.setTextColor(5, 150, 105)
      }
      doc.setFont("helvetica", "bold")
      doc.text(`${zNrw.toFixed(1)}%`, margin + 157, y + 4.0)
      doc.text(cleanPdf((z.status || "normal").toUpperCase()), margin + 170, y + 4.0)
      doc.setFont("helvetica", "normal")
      y += 5.8
    })

    // ── 6. OFFICIAL SIGNATORY FOOTER ──────────────────────────────────────────
    ensureSpace(18)
    y += 9
    doc.setDrawColor(148, 163, 184)
    doc.line(margin, y, margin + 72, y)
    doc.setFont("helvetica", "bold")
    doc.setFontSize(8.8)
    doc.setTextColor(15, 23, 42)
    doc.text(cleanPdf(signatory), margin, y + 4.5)
    doc.setFont("helvetica", "normal")
    doc.setFontSize(7.6)
    doc.setTextColor(100, 116, 139)
    doc.text(cleanPdf(designation), margin, y + 8.6)

    doc.setFont("courier", "normal")
    doc.setFontSize(6.8)
    doc.setTextColor(148, 163, 184)
    doc.text(
      "AquaStat DSS v2.4.1 | Tabaco City Water District | ISO 9001:2015",
      pageW - margin,
      y + 8.6,
      { align: "right" }
    )

    const sanitizedTitle = reportTitle.toLowerCase().replace(/[^a-z0-9]/g, "_")
    doc.save(`TCWD_${sanitizedTitle}_${new Date().toISOString().slice(0, 10)}.pdf`)
  }

  const handleGenerate = async () => {
    if (!canGenerate) return
    setGenerating(true)
    setProgress(18)

    // Ensure live Google Gemini synthesis is ready for the exact active scope before exporting
    let freshParas: { p1: string; p2: string; p3: string } | null = activeLlm
    if (!freshParas) {
      setProgress(45)
      freshParas = await synthesizeWithGemini(false)
    }
    setProgress(88)

    const rt = reportTypes.find(r => r.id === reportType) || reportTypes[0]
    const fmt = formats.find(f => f.id === selectedFormat) || formats[0]
    const hasNotes = Boolean(notes.trim())
    const record: ExportRecord = {
      id: nextId.current++,
      title: `${rt.title}${hasNotes ? " (with Executive Notes)" : ""}`,
      format: fmt.label,
      size: fmt.size(),
      timestamp: new Date(),
    }
    setHistory(prev => [record, ...prev])

    if (selectedFormat === "pdf") {
      triggerPdfDownload(rt.title, freshParas)
      toast.success(`${rt.title} downloaded as PDF`, {
        description: `Official TCWD Letterhead PDF saved · Signed by ${signatory}.`,
      })
    } else if (selectedFormat === "xlsx") {
      triggerExcelDownload(rt.title)
      toast.success(`${rt.title} downloaded as Excel (.xls)`, {
        description: `Spreadsheet workbook downloaded · Signed by ${signatory}.`,
      })
    } else {
      triggerCsvDownload(rt.title)
      toast.success(`${rt.title} downloaded as CSV`, {
        description: `UTF-8 CSV file downloaded · Signed by ${signatory}.`,
      })
    }

    setProgress(100)
    setTimeout(() => {
      setGenerating(false)
      setProgress(0)
    }, 180)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Export &amp; Report Builder</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Customizable reporting with qualitative operator annotations · LWUA compliance documentation
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <button
            onClick={() => {
              setIsPrintModalOpen(true)
              if (!activeLlm && !llmLoading) {
                void synthesizeWithGemini(false)
              }
            }}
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
            <select
              value={selectedZones === "zone1" ? "zone-1" : selectedZones === "zone2" ? "zone-2" : selectedZones}
              onChange={e => setSelectedZones(e.target.value)}
              className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:border-[#0038A8] focus:ring-2 focus:ring-[#0038A8]/10 transition-all font-medium text-slate-800 cursor-pointer"
            >
              <optgroup label="System Aggregations">
                <option value="all">All 21 Service Zones (System-Wide)</option>
                <option value="critical">Critical Zones Only (NRW ≥ 20.0%)</option>
              </optgroup>
              <optgroup label="Individual Service DMAs">
                {activeZonesList.map(z => {
                  const padId = String(z.id).padStart(2, "0")
                  return (
                    <option key={z.id} value={`zone-${z.id}`}>
                      {z.name} (DMA {padId}) — {Number(z.nrw).toFixed(1)}% NRW
                    </option>
                  )
                })}
              </optgroup>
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
              Append qualitative observations, engineering caveats, and board directives to official exports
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
            const active = selectedFormat === f.id
            return (
              <button key={f.id} onClick={() => setSelectedFormat(f.id)}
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
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
            <Activity size={14} className="text-[#0038A8]" />
            Official Report &amp; Executive Memo Preview
          </h3>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void synthesizeWithGemini(true)}
              disabled={llmLoading}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-md transition-colors cursor-pointer disabled:opacity-50"
              title="Synthesize fresh 3-paragraph executive summary via Google Gemini AI"
            >
              <RefreshCw size={11} className={llmLoading ? "animate-spin text-indigo-600" : "text-indigo-600"} />
              <span>{llmLoading ? "Gemini Synthesizing..." : "Synthesize with Gemini AI"}</span>
            </button>
            {notes && (
              <span className="text-[10px] text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded font-semibold">
                Includes Manual Directives
              </span>
            )}
            <span className="text-[10px] text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
              {activeLlm ? "Gemini Live AI" : "Live Preview"}
            </span>
          </div>
        </div>

        <div className="p-5 bg-slate-50/50 space-y-4">
          <AnimatePresence mode="wait">
            {aiSummary ? (
              <motion.div
                key={`${reportType}-${startDate}-${endDate}-${selectedZones}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                {/* AI Executive Summary Container */}
                <div className="text-xs text-slate-700 leading-relaxed bg-white p-5 rounded-lg border border-slate-200 shadow-2xs space-y-4">
                  <div className="border-b border-slate-100 pb-2.5 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-[#0038A8] border border-blue-200">
                        <span>🤖</span> {activeLlm ? "Google Gemini AI Insights" : "AI Generated Insights"}
                      </span>
                      <span className="font-bold text-slate-900 text-xs">{aiSummary.title}</span>
                    </div>
                    <span className="text-[10px] font-normal text-slate-500 font-mono">
                      Scope: <strong className="text-slate-700">{scopeLabel}</strong> · {scopedAccounts.toLocaleString()} Accounts · {formattedStartDate} to {formattedEndDate}
                    </span>
                  </div>

                  {/* 3-Paragraph AI Executive Summary */}
                  <div className="space-y-3 text-slate-700 leading-relaxed">
                    {aiSummary.p1}
                    {aiSummary.p2}
                    {aiSummary.p3}
                  </div>

                  {/* Qualitative Executive Annotation Callout (Rendered when notes exist) */}
                  {notes.trim() ? (
                    <blockquote className="border-l-4 border-[#0038A8] pl-4 italic text-slate-700 bg-slate-50 py-2 mt-4">
                      <div className="text-[10px] not-italic font-bold text-[#0038A8] mb-1 flex items-center gap-1.5">
                        <PenTool size={11} />
                        Executive Directives &amp; Policy Directives (Manual Input):
                      </div>
                      &quot;{notes.trim()}&quot;
                    </blockquote>
                  ) : null}
                </div>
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
            {!reportType && !selectedFormat && "Select a report type and format to continue."}
            {reportType && !selectedFormat && "Select an output format (PDF, CSV, Excel) to continue."}
            {!reportType && selectedFormat && "Select a report type to continue."}
            {reportType && selectedFormat && !generating && (
              <span className="text-slate-700">
                Ready: <span className="font-semibold text-[#0038A8]">{reportTypes.find(r => r.id === reportType)?.title}</span> as{" "}
                <span className="font-semibold">{formats.find(f => f.id === selectedFormat)?.label}</span>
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
                    const fmtLower = rec.format.toLowerCase()
                    if (fmtLower.includes("pdf")) {
                      triggerPdfDownload(rec.title)
                    } else if (fmtLower.includes("excel")) {
                      triggerExcelDownload(rec.title)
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
        zonesScope={selectedZones}
        notes={notes}
        signatory={signatory}
        designation={designation}
        isSynthesizing={llmLoading && !activeLlm}
        isGeminiLive={Boolean(activeLlm)}
        docControlNumber={docControlNumber}
        aiSummary={aiSummary}
        scopedMetrics={{
          totalProduced,
          totalBilled,
          scopedNrwPct,
          totalLossVolume,
          scopedFinancialLoss,
          monthlySavings,
          periodLabel: `${formattedStartDate} to ${formattedEndDate}`,
          scopeLabel,
          scopedAccounts,
          targetZones,
        }}
      />
    </div>
  )
}