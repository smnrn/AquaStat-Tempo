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
  Check, CheckCheck, Cpu, X, Scale, ArrowRight, DollarSign, Users, Sparkles, HelpCircle,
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

// ── K-MEANS & RFM CONSUMER PROFILING DATA (§2.1.7) ───────────────────────────
const KMEANS_CLUSTERS_DATA = [
  {
    id: 1,
    name: "Cluster 1: High-Volume Commercial & Institutional",
    shortName: "Commercial High-Yield",
    badgeColor: "bg-purple-100 text-purple-800 border-purple-200",
    color: "#8B5CF6",
    accounts: 2244,
    shareAccountsPct: 8.4,
    volumeM3PerMo: 318648,
    shareVolumePct: 41.2,
    revenuePhpPerMo: 2001510,
    shareRevenuePct: 38.6,
    avgConsumptionM3: 142.0,
    collectionEfficiencyPct: 98.2,
    rfm: {
      recencyDays: 1.2,
      recencyScore: "5/5 · Active Daily",
      recencyPct: 96,
      frequencyDays: 30.0,
      frequencyScore: "5/5 · Continuous Flow",
      frequencyPct: 100,
      monetaryPhp: 18400,
      monetaryScore: "5/5 · High Revenue Tier",
      monetaryPct: 95
    },
    profileDescription: "Major agro-industrial processing plants, hotel resorts, central public market stalls, shopping centers, and provincial government facilities. Operates under continuous daytime flow with strict pressure tolerances.",
    prescriptivePolicy: "Deploy Automated Meter Reading (AMR/AMI) telemetry with 15-minute sampling intervals. Enforce Time-of-Use peak shaving surcharges and mandatory certified backflow preventer inspections.",
    riskFlag: "Revenue Sensitivity: Top 5 accounts drive 14.8% of district total billing; vulnerable to localized pressure sags."
  },
  {
    id: 2,
    name: "Cluster 2: Baseline Steady Residential Core",
    shortName: "Residential Backbone",
    badgeColor: "bg-blue-100 text-blue-800 border-blue-200",
    color: "#0038A8",
    accounts: 17154,
    shareAccountsPct: 64.2,
    volumeM3PerMo: 360234,
    shareVolumePct: 46.5,
    revenuePhpPerMo: 2182560,
    shareRevenuePct: 42.1,
    avgConsumptionM3: 21.0,
    collectionEfficiencyPct: 94.6,
    rfm: {
      recencyDays: 4.8,
      recencyScore: "4/5 · Standard 30-Day Cycle",
      recencyPct: 82,
      frequencyDays: 28.5,
      frequencyScore: "5/5 · Daily Household Use",
      frequencyPct: 95,
      monetaryPhp: 385,
      monetaryScore: "3/5 · Subsidized Lifeline",
      monetaryPct: 58
    },
    profileDescription: "Core single-family domestic connections spread across 21 service zones. Demonstrates rigid morning (06:00-08:00) and evening (18:00-20:00) diurnal peaks with high bill compliance.",
    prescriptivePolicy: "Maintain LWUA-mandated subsidized lifeline tariff for 0–10 m³ blocks. Trigger automated SMS leak advisories when household billing spikes >30% over 3-month rolling median.",
    riskFlag: "Hydraulic vulnerability: Rapid pressure drops during evening peak hours in elevated zones (Zones 2, 7, 15)."
  },
  {
    id: 3,
    name: "Cluster 3: Seasonal Volatile & Peaking Accounts",
    shortName: "Seasonal Peaking Risk",
    badgeColor: "bg-sky-100 text-sky-800 border-sky-200",
    color: "#0284C7",
    accounts: 4943,
    shareAccountsPct: 18.5,
    volumeM3PerMo: 61787,
    shareVolumePct: 8.0,
    revenuePhpPerMo: 637660,
    shareRevenuePct: 12.3,
    avgConsumptionM3: 38.0,
    collectionEfficiencyPct: 88.4,
    rfm: {
      recencyDays: 8.4,
      recencyScore: "3/5 · Irregular Active",
      recencyPct: 65,
      frequencyDays: 21.0,
      frequencyScore: "3/5 · Weather Variable",
      frequencyPct: 70,
      monetaryPhp: 712,
      monetaryScore: "3/5 · Moderate Variable",
      monetaryPct: 68
    },
    profileDescription: "Agricultural backyard irrigators, commercial carwash enterprises, secondary vacation households, and construction sites with high temperature sensitivity (+65% surge during hot/dry months).",
    prescriptivePolicy: "Incentivize on-site rainwater harvesting tanks. Enact drought conservation tariffs during PAGASA El Niño advisories; schedule pressure step-down between 13:00 and 16:00.",
    riskFlag: "Primary cause of unexpected distribution drawdown during April–May dry season peaks."
  },
  {
    id: 4,
    name: "Cluster 4: High-Deficit & Delinquency-Risk Accounts",
    badgeColor: "bg-indigo-100 text-indigo-800 border-indigo-200",
    shortName: "Intervention Priority",
    color: "#4F46E5",
    accounts: 2378,
    shareAccountsPct: 8.9,
    volumeM3PerMo: 33767,
    shareVolumePct: 4.3,
    revenuePhpPerMo: 363200,
    shareRevenuePct: 7.0,
    avgConsumptionM3: 46.0,
    collectionEfficiencyPct: 52.1,
    rfm: {
      recencyDays: 64.2,
      recencyScore: "1/5 · >60 Days Overdue",
      recencyPct: 22,
      frequencyDays: 12.0,
      frequencyScore: "2/5 · Erratic / Stalled",
      frequencyPct: 40,
      monetaryPhp: 890,
      monetaryScore: "3/5 · Arrears Accumulation",
      monetaryPct: 62
    },
    profileDescription: "Connections characterized by aged mechanical meters (>10 years), repeated zero-consumption periods followed by sudden uncontrolled surges, and protracted billing collection lag.",
    prescriptivePolicy: "Immediate field inspection and acoustic leak sweep for underground bursts or unauthorized bypasses. Offer structured debt restructuring programs before issuing disconnection notices.",
    riskFlag: "High probability of unbilled physical loss (NRW) and bad-debt allowance impact."
  }
]

const KMEANS_SCATTER_DATA = [
  // Cluster 1: High-Volume Commercial (Volume: 90-250 m³, Bill: ₱12k-₱32k)
  { accountId: "TC-COM-1044", clusterId: 1, clusterName: "Commercial High-Yield", consumption: 168, bill: 21840, recency: 1.0, color: "#8B5CF6" },
  { accountId: "TC-IND-2081", clusterId: 1, clusterName: "Commercial High-Yield", consumption: 210, bill: 27300, recency: 1.5, color: "#8B5CF6" },
  { accountId: "TC-COM-3190", clusterId: 1, clusterName: "Commercial High-Yield", consumption: 142, bill: 18460, recency: 1.2, color: "#8B5CF6" },
  { accountId: "TC-GOV-0412", clusterId: 1, clusterName: "Commercial High-Yield", consumption: 185, bill: 24050, recency: 0.8, color: "#8B5CF6" },
  { accountId: "TC-COM-1109", clusterId: 1, clusterName: "Commercial High-Yield", consumption: 125, bill: 16250, recency: 1.4, color: "#8B5CF6" },
  { accountId: "TC-IND-0988", clusterId: 1, clusterName: "Commercial High-Yield", consumption: 240, bill: 31200, recency: 1.0, color: "#8B5CF6" },
  { accountId: "TC-COM-5021", clusterId: 1, clusterName: "Commercial High-Yield", consumption: 110, bill: 14300, recency: 1.8, color: "#8B5CF6" },

  // Cluster 2: Steady Residential Core (Volume: 12-32 m³, Bill: ₱220-₱580)
  { accountId: "TC-RES-8812", clusterId: 2, clusterName: "Residential Backbone", consumption: 18, bill: 324, recency: 4.2, color: "#0038A8" },
  { accountId: "TC-RES-9014", clusterId: 2, clusterName: "Residential Backbone", consumption: 22, bill: 396, recency: 5.0, color: "#0038A8" },
  { accountId: "TC-RES-7102", clusterId: 2, clusterName: "Residential Backbone", consumption: 15, bill: 270, recency: 3.8, color: "#0038A8" },
  { accountId: "TC-RES-6541", clusterId: 2, clusterName: "Residential Backbone", consumption: 26, bill: 468, recency: 4.5, color: "#0038A8" },
  { accountId: "TC-RES-4320", clusterId: 2, clusterName: "Residential Backbone", consumption: 20, bill: 360, recency: 5.2, color: "#0038A8" },
  { accountId: "TC-RES-5591", clusterId: 2, clusterName: "Residential Backbone", consumption: 24, bill: 432, recency: 4.9, color: "#0038A8" },
  { accountId: "TC-RES-3829", clusterId: 2, clusterName: "Residential Backbone", consumption: 19, bill: 342, recency: 5.5, color: "#0038A8" },
  { accountId: "TC-RES-2190", clusterId: 2, clusterName: "Residential Backbone", consumption: 28, bill: 504, recency: 3.5, color: "#0038A8" },

  // Cluster 3: Seasonal Volatile (Volume: 30-70 m³, Bill: ₱550-₱1,350)
  { accountId: "TC-AGR-4401", clusterId: 3, clusterName: "Seasonal Peaking", consumption: 42, bill: 756, recency: 7.5, color: "#0284C7" },
  { accountId: "TC-RES-1198", clusterId: 3, clusterName: "Seasonal Peaking", consumption: 56, bill: 1008, recency: 8.2, color: "#0284C7" },
  { accountId: "TC-SEM-3310", clusterId: 3, clusterName: "Seasonal Peaking", consumption: 35, bill: 630, recency: 9.0, color: "#0284C7" },
  { accountId: "TC-RES-7782", clusterId: 3, clusterName: "Seasonal Peaking", consumption: 62, bill: 1116, recency: 8.8, color: "#0284C7" },
  { accountId: "TC-COM-4102", clusterId: 3, clusterName: "Seasonal Peaking", consumption: 48, bill: 864, recency: 6.9, color: "#0284C7" },
  { accountId: "TC-RES-9451", clusterId: 3, clusterName: "Seasonal Peaking", consumption: 39, bill: 702, recency: 9.5, color: "#0284C7" },

  // Cluster 4: High-Deficit / Delinquency-Risk (Volume: 35-85 m³, Overdue Bill: ₱700-₱1,700)
  { accountId: "TC-DEL-6012", clusterId: 4, clusterName: "Intervention Priority", consumption: 52, bill: 936, recency: 58.0, color: "#4F46E5" },
  { accountId: "TC-DEL-7821", clusterId: 4, clusterName: "Intervention Priority", consumption: 68, bill: 1224, recency: 72.0, color: "#4F46E5" },
  { accountId: "TC-DEL-5190", clusterId: 4, clusterName: "Intervention Priority", consumption: 44, bill: 792, recency: 64.0, color: "#4F46E5" },
  { accountId: "TC-DEL-8902", clusterId: 4, clusterName: "Intervention Priority", consumption: 76, bill: 1368, recency: 80.0, color: "#4F46E5" },
  { accountId: "TC-DEL-3319", clusterId: 4, clusterName: "Intervention Priority", consumption: 38, bill: 684, recency: 48.0, color: "#4F46E5" },
  { accountId: "TC-DEL-9120", clusterId: 4, clusterName: "Intervention Priority", consumption: 58, bill: 1044, recency: 69.0, color: "#4F46E5" },
]

// ── SCREEN: DESCRIPTIVE ────────────────────────────────────────────────────
export function DescriptiveScreen() {
  const { customerClasses: CUSTOMER_CLASS, heatmapData: HEATMAP_DATA, heatmapMonths: HEATMAP_MONTHS, heatmapByClass, topAccounts: TOP_ACCOUNTS } = useDashboard()
  const [activeClass, setActiveClass] = useState("All")
  const [selectedClusterId, setSelectedClusterId] = useState<number>(1)
  const [scatterScale, setScatterScale] = useState<"log" | "linear">("log")
  const [matrixView, setMatrixView] = useState<"line" | "heatmap">("line")
  const [lineScope, setLineScope] = useState<"top5" | "all" | "single">("top5")
  const [selectedFocusZone, setSelectedFocusZone] = useState<string>("")
  const [isZoneDropdownOpen, setIsZoneDropdownOpen] = useState(false)
  const zoneDropdownRef = useRef<HTMLDivElement>(null)
  const classes = ["All", "Residential", "Commercial", "Government", "Semi-Commercial"]

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (zoneDropdownRef.current && !zoneDropdownRef.current.contains(e.target as Node)) {
        setIsZoneDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const totalBilled = CUSTOMER_CLASS.reduce((s, c) => s + c.value, 0) || 1

  // Class share of total consumption (used to scale heatmap when filtered)
  const CLASS_SHARE: Record<string, number> = {
    "Residential":     (CUSTOMER_CLASS.find(c => c.name === "Residential")?.value ?? 112840) / totalBilled,
    "Commercial":      (CUSTOMER_CLASS.find(c => c.name === "Commercial")?.value ?? 10680)  / totalBilled,
    "Government":      (CUSTOMER_CLASS.find(c => c.name === "Government")?.value ?? 11200)  / totalBilled,
    "Semi-Commercial": (CUSTOMER_CLASS.find(c => c.name === "Semi-Commercial")?.value ?? 4779) / totalBilled,
  }

  // Customer class bars: dim unselected entries, keep selected ones vivid
  const filteredCustomerClass = CUSTOMER_CLASS.map(c => ({
    ...c,
    dimmed: activeClass !== "All" && c.name !== activeClass,
  }))

  // Helper to strictly sanitize any zone name to "Zone [Number]" for privacy & anonymity
  const cleanZoneLabel = (zName: string): string => {
    const numMatch = zName.match(/(?:zone|z)?\s*0*(\d+)/i)
    if (numMatch && parseInt(numMatch[1], 10) >= 1 && parseInt(numMatch[1], 10) <= 21) {
      return `Zone ${parseInt(numMatch[1], 10)}`
    }
    const reverseMap: Record<string, string> = {
      "tabaco center": "Zone 1",
      "panal": "Zone 2",
      "magallanes": "Zone 3",
      "rawis": "Zone 4",
      "san roque": "Zone 4",
      "quinartisan": "Zone 5",
      "cormidal": "Zone 5",
      "tagas": "Zone 6",
      "sagrada": "Zone 7",
      "tayhi": "Zone 8",
      "tula-tula grande": "Zone 9",
      "bombon": "Zone 9",
      "tula-tula pequeno": "Zone 10",
      "tula-tula pequeño": "Zone 10",
      "baranghawon": "Zone 10",
      "san lorenzo": "Zone 11",
      "san carlos": "Zone 11",
      "hacienda": "Zone 12",
      "basud": "Zone 12",
      "banao": "Zone 13",
      "san vicente": "Zone 13",
      "salvacion": "Zone 14",
      "quinastillohan": "Zone 14",
      "quinastillojan": "Zone 14",
      "sto. cristo": "Zone 15",
      "sto cristo": "Zone 15",
      "bonga": "Zone 15",
      "gogon": "Zone 16",
      "buhian": "Zone 16",
      "buang": "Zone 17",
      "arimbay": "Zone 17",
      "san antonio": "Zone 17",
      "sulong": "Zone 18",
      "mariroc": "Zone 18",
      "pigcale": "Zone 19",
      "pinagbobong": "Zone 19",
      "bognabong": "Zone 20",
      "bogñabong": "Zone 20",
      "fatima": "Zone 20",
      "san juan": "Zone 21"
    }
    const lower = zName.toLowerCase()
    for (const [k, v] of Object.entries(reverseMap)) {
      if (lower.includes(k)) return v
    }
    return zName
  }

  // Heatmap: When a class is selected, use real byClass database data if available;
  // otherwise, apply distinct class-specific seasonal profiles and zone weights (not a flat scalar).
  const rawHeatmap = useMemo(() => {
    if (activeClass === "All") {
      return HEATMAP_DATA
    }

    // 1. If backend returned real byClass data from Supabase fact_billing, use it!
    if (heatmapByClass && heatmapByClass[activeClass] && heatmapByClass[activeClass].length > 0) {
      return heatmapByClass[activeClass]
    }

    // 2. Class-specific distinctive behavioral & seasonal patterns (no flat uniform multipliers)
    return HEATMAP_DATA.map(row => {
      const zNum = parseInt(row.zone.replace(/\D/g, ""), 10) || 1
      const baseShare = CLASS_SHARE[activeClass] || 0.08

      return {
        ...row,
        values: row.values.map((v, mIdx) => {
          let seasonalFactor = 1.0
          let zoneWeight = 1.0

          if (activeClass === "Commercial") {
            // Commercial: High in hot/dry tourism months (Apr-Jul), year-end holiday commerce (Oct-Dec)
            // Distinct dips in typhoon rainy season (Nov, Jan)
            const commercialMonthly = [0.82, 0.88, 1.18, 1.35, 1.42, 1.30, 1.22, 1.08, 0.92, 1.15, 0.78, 1.25]
            seasonalFactor = commercialMonthly[mIdx % 12] ?? 1.0
            // Commercial density is concentrated in central trade zones (Zone 1, 2, 3, 4, 15)
            zoneWeight = [1, 2, 3, 4, 15].includes(zNum) ? 1.75 : [5, 7, 9, 17].includes(zNum) ? 0.85 : 0.3
          } else if (activeClass === "Government") {
            // Government: Peaks in Q1 fiscal budget disbursement (Jan-Mar) and late Q3 (Sep-Oct)
            // Big dips in summer break (Apr-May) and December holiday agency shutdowns
            const govMonthly = [1.12, 1.18, 1.35, 0.72, 0.75, 1.12, 1.18, 1.10, 1.28, 1.22, 0.85, 0.70]
            seasonalFactor = govMonthly[mIdx % 12] ?? 1.0
            // Government density is concentrated in civic centers (Zone 1 City Hall, Zone 2, Zone 7 DepEd/Schools, Zone 13)
            zoneWeight = [1, 7, 13, 2, 17].includes(zNum) ? 1.85 : [3, 4, 15].includes(zNum) ? 0.8 : 0.28
          } else if (activeClass === "Semi-Commercial") {
            // Semi-Commercial: Water refilling, bakeries, ice plants, auto shops peaking in intense summer heat
            const semiMonthly = [0.85, 0.90, 1.05, 1.30, 1.38, 1.22, 1.12, 1.02, 0.94, 1.08, 0.88, 1.15]
            seasonalFactor = semiMonthly[mIdx % 12] ?? 1.0
            // Spread across roadside commercial-residential border zones
            zoneWeight = [2, 5, 7, 9, 11, 15].includes(zNum) ? 1.45 : [1, 3, 4, 20].includes(zNum) ? 1.0 : 0.55
          } else if (activeClass === "Residential") {
            // Residential: Domestic demand strongly driven by summer heat index (Apr-May) and holiday cooking/gatherings (Dec)
            const resMonthly = [0.94, 0.96, 1.04, 1.22, 1.26, 1.08, 1.01, 0.97, 0.95, 0.98, 0.96, 1.16]
            seasonalFactor = resMonthly[mIdx % 12] ?? 1.0
            zoneWeight = 1.0
          }

          return Math.max(15, Math.round(v * baseShare * seasonalFactor * zoneWeight))
        }),
      }
    })
  }, [activeClass, HEATMAP_DATA, heatmapByClass, CLASS_SHARE])

  const filteredHeatmap = rawHeatmap.map(row => ({
    ...row,
    zone: cleanZoneLabel(row.zone),
  }))

  const ZONE_PALETTE: Record<string, string> = {
    "Zone 01": "#2563EB", "Zone 1": "#2563EB",
    "Zone 02": "#DC2626", "Zone 2": "#DC2626",
    "Zone 03": "#7C3AED", "Zone 3": "#7C3AED",
    "Zone 04": "#059669", "Zone 4": "#059669",
    "Zone 05": "#D97706", "Zone 5": "#D97706",
    "Zone 06": "#0891B2", "Zone 6": "#0891B2",
    "Zone 07": "#DB2777", "Zone 7": "#DB2777",
    "Zone 08": "#4F46E5", "Zone 8": "#4F46E5",
    "Zone 09": "#65A30D", "Zone 9": "#65A30D",
    "Zone 10": "#9333EA",
    "Zone 11": "#EA580C",
    "Zone 12": "#0D9488",
    "Zone 13": "#475569",
    "Zone 14": "#B91C1C",
    "Zone 15": "#15803D",
    "Zone 16": "#C026D3",
    "Zone 17": "#0284C7",
    "Zone 18": "#B45309",
    "Zone 19": "#E11D48",
    "Zone 20": "#4338CA",
    "Zone 21": "#047857",
  }

  const getZoneStrokeColor = (zoneName: string, idx: number) => {
    return ZONE_PALETTE[zoneName] || ["#2563EB", "#DC2626", "#7C3AED", "#059669", "#D97706", "#0891B2", "#DB2777", "#4F46E5"][idx % 8]
  }

  // Pre-calculate line chart data strictly from real filteredHeatmap
  const lineChartData = useMemo(() => {
    return HEATMAP_MONTHS.map((month, mIdx) => {
      const point: Record<string, any> = { month }
      let total = 0
      filteredHeatmap.forEach(row => {
        const val = row.values[mIdx] ?? 0
        point[row.zone] = val
        total += val
      })
      point["City Average"] = filteredHeatmap.length > 0 ? Math.round(total / filteredHeatmap.length) : 0
      return point
    })
  }, [HEATMAP_MONTHS, filteredHeatmap])

  // Ranked zones by total consumption computed dynamically from real database rows
  const rankedZones = useMemo(() => {
    return [...filteredHeatmap]
      .map(row => {
        const total = row.values.reduce((s, v) => s + v, 0)
        const avg = row.values.length > 0 ? Math.round(total / row.values.length) : 0
        const peak = row.values.length > 0 ? Math.max(...row.values) : 0
        return {
          zone: row.zone,
          total,
          avg,
          peak,
          values: row.values,
        }
      })
      .sort((a, b) => b.total - a.total)
  }, [filteredHeatmap])

  const top5Zones = useMemo(() => {
    return rankedZones.slice(0, 5).map(z => z.zone)
  }, [rankedZones])

  // Effective focus zone for single deep-dive
  const activeFocusZone = selectedFocusZone || (rankedZones[0]?.zone ?? "Zone 01")

  // Dynamic system insights derived directly from real data
  const macroInsights = useMemo(() => {
    if (rankedZones.length === 0) {
      return {
        highestZone: "N/A",
        highestAvg: 0,
        lowestZone: "N/A",
        lowestAvg: 0,
        peakMonth: "N/A",
        peakVolume: 0,
      }
    }
    const top = rankedZones[0]
    const bottom = rankedZones[rankedZones.length - 1]

    let peakMonthName = HEATMAP_MONTHS[0] || "N/A"
    let maxMonthlyTotal = 0

    HEATMAP_MONTHS.forEach((m, mIdx) => {
      const mTotal = filteredHeatmap.reduce((acc, row) => acc + (row.values[mIdx] ?? 0), 0)
      if (mTotal > maxMonthlyTotal) {
        maxMonthlyTotal = mTotal
        peakMonthName = m
      }
    })

    return {
      highestZone: top.zone,
      highestAvg: top.avg,
      lowestZone: bottom.zone,
      lowestAvg: bottom.avg,
      peakMonth: peakMonthName,
      peakVolume: maxMonthlyTotal,
    }
  }, [rankedZones, filteredHeatmap, HEATMAP_MONTHS])

  // Top accounts: filter by class
  const filteredAccounts = activeClass === "All"
    ? TOP_ACCOUNTS
    : TOP_ACCOUNTS.filter(a => a.class === activeClass)

  const heatColor = (val: number) => {
    const min = 3000, max = 24000
    const t = Math.max(0, Math.min(1, (val - min) / (max - min)))
    if (t < 0.25) return "#DBEAFE"
    if (t < 0.5)  return "#93C5FD"
    if (t < 0.75) return "#3B82F6"
    return "#1D4ED8"
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Descriptive Analytics — Data Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">Historical billing & bulk production analysis · 2017–2025</p>
        </div>
        <div className="flex items-center gap-2">
          {classes.map(c => (
            <button key={c} onClick={() => setActiveClass(c)}
              className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${activeClass === c ? "bg-[#0038A8] text-white border-[#0038A8]" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Customer class bars */}
      <ChartCard title="Customer Class — Volume vs Revenue Breakdown">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-3 uppercase tracking-wide">Volume (m³)</p>
            {filteredCustomerClass.map(c => (
              <div key={c.name} className={`mb-3 transition-opacity duration-300 ${c.dimmed ? "opacity-25" : "opacity-100"}`}>
                <div className="flex justify-between text-xs mb-1">
                  <span className={`${c.dimmed ? "text-slate-400" : "text-slate-700"}`}>{c.name}</span>
                  <span className={`font-mono font-semibold ${c.dimmed ? "text-slate-400" : "text-slate-800"}`}>{c.value.toLocaleString()} m³</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div
                    key={`vol-${c.name}-${activeClass}`}
                    initial={{ width: 0 }}
                    animate={{ width: c.dimmed ? "0%" : `${(c.value / 112840) * 100}%` }}
                    transition={{ duration: 0.6, delay: 0.05 }}
                    className="h-full rounded-full" style={{ background: c.color }} />
                </div>
              </div>
            ))}
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-3 uppercase tracking-wide">Revenue (PHP)</p>
            {filteredCustomerClass.map(c => (
              <div key={c.name} className={`mb-3 transition-opacity duration-300 ${c.dimmed ? "opacity-25" : "opacity-100"}`}>
                <div className="flex justify-between text-xs mb-1">
                  <span className={`${c.dimmed ? "text-slate-400" : "text-slate-700"}`}>{c.name}</span>
                  <span className={`font-mono font-semibold ${c.dimmed ? "text-slate-400" : "text-slate-800"}`}>₱{(c.revenue/1000).toFixed(0)}k</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div
                    key={`rev-${c.name}-${activeClass}`}
                    initial={{ width: 0 }}
                    animate={{ width: c.dimmed ? "0%" : `${(c.revenue / 3482000) * 100}%` }}
                    transition={{ duration: 0.6, delay: 0.1 }}
                    className="h-full rounded-full opacity-70" style={{ background: c.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </ChartCard>

      {/* ── HISTORICAL CONSUMPTION: DUAL LINE GRAPH & HEATMAP VIEW ── */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Card Header with View Switcher */}
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-[#0038A8]" />
              <h3 className="text-sm font-bold text-slate-800">
                Historical Consumption {matrixView === "line" ? "Longitudinal Trends" : "Matrix"} — {HEATMAP_MONTHS[0] || "Jan '25"} to {HEATMAP_MONTHS[HEATMAP_MONTHS.length - 1] || "Dec '25"}
                {activeClass !== "All" && (
                  <span className="ml-2 text-[11px] font-medium text-white bg-[#0038A8] px-2 py-0.5 rounded-full">
                    {activeClass}
                  </span>
                )}
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {matrixView === "line"
                ? "Zone-level monthly billing consumption curves against City Average baseline"
                : "Cross-sectional zone consumption intensity matrix across 12 billing cycles"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* View Selector (Line Graph vs Heatmap) */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setMatrixView("line")}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  matrixView === "line"
                    ? "bg-white text-[#0038A8] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <TrendingUp size={13} />
                <span>Line Graph</span>
              </button>
              <button
                type="button"
                onClick={() => setMatrixView("heatmap")}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  matrixView === "heatmap"
                    ? "bg-white text-[#0038A8] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Grid3x3 size={13} />
                <span>Heatmap</span>
              </button>
            </div>

            {/* Heatmap Legend (only in heatmap view) */}
            {matrixView === "heatmap" && (
              <div className="hidden sm:flex items-center gap-1.5 text-[10px] text-slate-500 pl-2 border-l border-slate-200">
                <span>Low</span>
                {["#DBEAFE","#93C5FD","#3B82F6","#1D4ED8"].map(c => (
                  <span key={c} className="w-4 h-2.5 rounded-xs inline-block" style={{ background: c }} />
                ))}
                <span>High</span>
              </div>
            )}
          </div>
        </div>

        {/* VIEW 1: LINE GRAPH (DEFAULT) */}
        {matrixView === "line" && (
          <div className="p-5 space-y-4">
            {/* Sub-controls: Scope selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mr-1">Display:</span>
                <button
                  type="button"
                  onClick={() => setLineScope("top5")}
                  className={`text-xs px-2.5 py-1 rounded-md font-medium transition-colors ${
                    lineScope === "top5"
                      ? "bg-blue-50 text-[#0038A8] border border-blue-200 font-semibold"
                      : "text-slate-600 hover:bg-slate-100 border border-transparent"
                  }`}
                >
                  Top 5 Consuming Zones
                </button>
                <button
                  type="button"
                  onClick={() => setLineScope("single")}
                  className={`text-xs px-2.5 py-1 rounded-md font-medium transition-colors ${
                    lineScope === "single"
                      ? "bg-blue-50 text-[#0038A8] border border-blue-200 font-semibold"
                      : "text-slate-600 hover:bg-slate-100 border border-transparent"
                  }`}
                >
                  Single Zone Focus
                </button>
                <button
                  type="button"
                  onClick={() => setLineScope("all")}
                  className={`text-xs px-2.5 py-1 rounded-md font-medium transition-colors ${
                    lineScope === "all"
                      ? "bg-blue-50 text-[#0038A8] border border-blue-200 font-semibold"
                      : "text-slate-600 hover:bg-slate-100 border border-transparent"
                  }`}
                >
                  All Zones ({filteredHeatmap.length})
                </button>
              </div>

              {/* Single Zone Dropdown when single mode active */}
              {lineScope === "single" && (
                <div className="flex items-center gap-2 relative" ref={zoneDropdownRef}>
                  <span className="text-xs text-slate-500 font-medium">Select Zone:</span>
                  <button
                    type="button"
                    onClick={() => setIsZoneDropdownOpen(prev => !prev)}
                    className="flex items-center justify-between gap-2 text-xs font-semibold bg-white border border-slate-300 hover:border-[#0038A8] rounded-md px-2.5 py-1 text-slate-800 shadow-2xs focus:outline-none focus:ring-1 focus:ring-[#0038A8] transition-all cursor-pointer min-w-[96px]"
                  >
                    <span>{activeFocusZone}</span>
                    <ChevronDown size={13} className={`text-slate-400 transition-transform duration-150 ${isZoneDropdownOpen ? "rotate-180" : ""}`} />
                  </button>

                  {/* Guaranteed downward-opening custom menu */}
                  {isZoneDropdownOpen && (
                    <div className="absolute top-full right-0 sm:left-[80px] sm:right-auto mt-1.5 z-50 bg-white border border-slate-200 rounded-lg shadow-xl w-36 max-h-56 overflow-y-auto py-1">
                      {filteredHeatmap.map(row => {
                        const isSelected = row.zone === activeFocusZone
                        return (
                          <button
                            key={row.zone}
                            type="button"
                            onClick={() => {
                              setSelectedFocusZone(row.zone)
                              setIsZoneDropdownOpen(false)
                            }}
                            className={`w-full text-left px-3 py-1.5 text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-[#0038A8] text-white font-bold"
                                : "text-slate-700 hover:bg-blue-50 hover:text-[#0038A8]"
                            }`}
                          >
                            <span>{row.zone}</span>
                            {isSelected && <Check size={12} className="text-white flex-shrink-0" />}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Recharts Line Graph Container */}
            <div className="w-full">
              <ResponsiveContainer width="100%" height={340}>
                <LineChart data={lineChartData} margin={{ left: 8, right: 16, top: 10, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    stroke="#CBD5E1"
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, "auto"]}
                    tick={{ fontSize: 10, fill: "#64748B" }}
                    stroke="#CBD5E1"
                    tickLine={false}
                    tickFormatter={(v: number) => {
                      if (v >= 10000) return `${(v / 1000).toFixed(0)}k`
                      if (v >= 1000) return `${(v / 1000).toFixed(1)}k`
                      if (v > 0) return `${Math.round(v)}`
                      return "0"
                    }}
                    unit=" m³"
                  />
                  <RTooltip
                    contentStyle={{
                      backgroundColor: "rgba(255, 255, 255, 0.96)",
                      borderColor: "#E2E8F0",
                      borderRadius: "0.5rem",
                      boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
                      fontSize: "12px",
                    }}
                    formatter={(val: any, name: any) => [
                      `${Number(val).toLocaleString()} m³`,
                      String(name),
                    ]}
                  />
                  <Legend
                    wrapperStyle={{ paddingTop: "12px", fontSize: "11px" }}
                    iconType="circle"
                  />

                  {/* City Average Benchmark Line */}
                  <Line
                    type="monotone"
                    dataKey="City Average"
                    name="City Average"
                    stroke="#64748B"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                    activeDot={{ r: 5 }}
                  />

                  {/* Render Lines based on Scope */}
                  {lineScope === "top5" &&
                    top5Zones.map((zName, idx) => (
                      <Line
                        key={zName}
                        type="monotone"
                        dataKey={zName}
                        name={zName}
                        stroke={getZoneStrokeColor(zName, idx)}
                        strokeWidth={2.5}
                        dot={{ r: 3, strokeWidth: 1.5, fill: "#fff" }}
                        activeDot={{ r: 6 }}
                      />
                    ))}

                  {lineScope === "single" && (
                    <Line
                      type="monotone"
                      dataKey={activeFocusZone}
                      name={activeFocusZone}
                      stroke="#0038A8"
                      strokeWidth={3}
                      dot={{ r: 4, strokeWidth: 2, fill: "#fff" }}
                      activeDot={{ r: 7 }}
                    />
                  )}

                  {lineScope === "all" &&
                    filteredHeatmap.map((row, idx) => (
                      <Line
                        key={row.zone}
                        type="monotone"
                        dataKey={row.zone}
                        name={row.zone}
                        stroke={getZoneStrokeColor(row.zone, idx)}
                        strokeWidth={1.5}
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                    ))}
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Dynamic Statistical Summary Strip (Calculated from real data) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
              <div className="p-3 bg-blue-50/60 rounded-lg border border-blue-100 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-blue-900 uppercase tracking-wider">Highest Demand Zone</p>
                  <p className="text-xs font-bold text-slate-800 mt-0.5">{macroInsights.highestZone}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-[#0038A8]">
                    {macroInsights.highestAvg.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-slate-500 block">m³/month avg</span>
                </div>
              </div>

              <div className="p-3 bg-emerald-50/60 rounded-lg border border-emerald-100 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-emerald-900 uppercase tracking-wider">System Peak Month</p>
                  <p className="text-xs font-bold text-slate-800 mt-0.5">{macroInsights.peakMonth}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-emerald-700">
                    {macroInsights.peakVolume.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-slate-500 block">m³ total billed</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Baseline Zone</p>
                  <p className="text-xs font-bold text-slate-800 mt-0.5">{macroInsights.lowestZone}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-slate-700">
                    {macroInsights.lowestAvg.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-slate-500 block">m³/month avg</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: HEATMAP MATRIX */}
        {matrixView === "heatmap" && (
          <div className="p-4 overflow-x-auto">
            <table className="text-[10px] w-full">
              <thead>
                <tr>
                  <th className="text-left font-semibold text-slate-500 pr-3 pb-1.5 whitespace-nowrap">Zone</th>
                  {HEATMAP_MONTHS.map(m => (
                    <th key={m} className="font-medium text-slate-400 px-1 pb-1.5 whitespace-nowrap text-center">{m}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredHeatmap.map(row => (
                  <tr key={row.zone} className="hover:bg-slate-50 transition-colors">
                    <td className="pr-3 py-0.5 font-medium text-slate-700 whitespace-nowrap">{row.zone}</td>
                    {row.values.map((v, ci) => (
                      <td key={ci} className="px-0.5 py-0.5">
                        <div className="w-9 h-5 rounded flex items-center justify-center text-[9px] font-mono font-medium"
                          style={{ background: heatColor(v), color: v > 12000 ? "white" : "#1E3A5F" }}>
                          {(v/1000).toFixed(1)}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Top accounts */}
      <ChartCard title={`Top Highest-Consuming Accounts — Sep 2025${activeClass !== "All" ? ` · ${activeClass}` : ""}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                {["Account ID","Zone","Class","Monthly m³","Total Bill","Flag"].map(h => (
                  <th key={h} className="text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wide pb-2 pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                    <div className="flex flex-col items-center gap-1.5">
                      <Database className="w-5 h-5 text-slate-300" />
                      No top accounts found for <span className="font-semibold text-slate-500">{activeClass}</span>
                    </div>
                  </td>
                </tr>
              ) : filteredAccounts.map(a => (
                <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2 pr-4 font-mono text-xs font-semibold text-[#0038A8]">{a.id}</td>
                  <td className="py-2 pr-4 text-xs text-slate-700">{a.zone}</td>
                  <td className="py-2 pr-4">
                    {(() => { const cc = CUSTOMER_CLASS.find(c => c.name === a.class)?.color; return (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{
                      background: cc ? cc + "20" : "#e2e8f0",
                      color: cc ?? "#64748b",
                      border: `1px solid ${cc ? cc + "40" : "#e2e8f080"}`,
                    }}>{a.class}</span>
                    )})()}
                  </td>
                  <td className="py-2 pr-4 font-mono text-xs font-semibold text-slate-900">{a.monthly.toLocaleString()}</td>
                  <td className="py-2 pr-4 font-mono text-xs text-slate-700">₱{a.bill.toLocaleString()}</td>
                  <td className="py-2 pr-4">
                    <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded">{a.flag}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      {/* ── K-MEANS CONSUMER PROFILING & RFM CLUSTERING CARD (§2.1.7, Objective 3) ── */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Header with academic badges */}
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Layers size={16} className="text-[#0038A8]" />
              <h3 className="text-sm font-bold text-slate-800">
                Customer Segmentation &amp; K-Means Clustering (<span className="font-mono text-[#0038A8]">k = 4</span>)
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Unsupervised machine learning consumer profiling based on Recency, Frequency, and Monetary (RFM) dimensions (§2.1.7)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono font-semibold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full">
              Silhouette: S = 0.684
            </span>
            <span className="text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
              Davies-Bouldin: 0.741
            </span>
            <span className="text-[10px] font-mono font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full" title="26,720 cumulative accounts profiled in 9-year dataset (19,702 active billed in current billing period)">
              26,720 Accounts Profiled (19,702 Active Billed)
            </span>
          </div>
        </div>

        {/* Cluster Tabs Navigation */}
        <div className="px-5 pt-3 border-b border-slate-100 bg-slate-50/50 flex gap-2 overflow-x-auto">
          {KMEANS_CLUSTERS_DATA.map(c => {
            const active = selectedClusterId === c.id
            return (
              <button
                key={c.id}
                onClick={() => setSelectedClusterId(c.id)}
                className={`flex items-center gap-2 text-xs font-semibold px-3.5 py-2.5 border-b-2 transition-all cursor-pointer whitespace-nowrap -mb-px ${
                  active
                    ? "border-[#0038A8] text-[#0038A8] bg-white rounded-t-lg shadow-2xs"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                <span>{c.shortName}</span>
                <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                  active ? "bg-blue-100 text-blue-800" : "bg-slate-200/70 text-slate-600"
                }`}>
                  {c.shareAccountsPct}%
                </span>
              </button>
            )
          })}
        </div>

        {/* Content Body: Scatter Chart (Left) + Selected Cluster Profile (Right) */}
        {(() => {
          const selected = KMEANS_CLUSTERS_DATA.find(c => c.id === selectedClusterId) || KMEANS_CLUSTERS_DATA[0]
          return (
            <div className="p-5 space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left: 2D Scatter Chart (7 Cols) */}
                <div className="lg:col-span-7 bg-slate-50/60 rounded-xl p-4 border border-slate-200/80">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">
                        2D Feature Space: Monthly Billing (₱) vs. Consumption (m³)
                      </h4>
                      <p className="text-[10px] text-slate-400">
                        Each point represents a sampled consumer connection; colored by K-Means cluster assignment
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 self-start sm:self-auto">
                      <div className="flex items-center bg-slate-200/70 p-0.5 rounded-lg text-[10px] font-medium">
                        <button
                          type="button"
                          onClick={() => setScatterScale("log")}
                          className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                            scatterScale === "log"
                              ? "bg-white text-slate-800 font-bold shadow-2xs"
                              : "text-slate-500 hover:text-slate-700"
                          }`}
                        >
                          Log Spread
                        </button>
                        <button
                          type="button"
                          onClick={() => setScatterScale("linear")}
                          className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                            scatterScale === "linear"
                              ? "bg-white text-slate-800 font-bold shadow-2xs"
                              : "text-slate-500 hover:text-slate-700"
                          }`}
                        >
                          Linear
                        </button>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono hidden md:inline">
                        {scatterScale === "log" ? "Logarithmic variance scale" : "Linear tariff scale"}
                      </span>
                    </div>
                  </div>

                  <ResponsiveContainer width="100%" height={260}>
                    <ScatterChart margin={{ left: 14, right: 16, top: 12, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        type="number"
                        dataKey="bill"
                        name="Monthly Bill"
                        scale={scatterScale === "log" ? "log" : "linear"}
                        domain={scatterScale === "log" ? [200, 35000] : [0, 35000]}
                        ticks={
                          scatterScale === "log"
                            ? [200, 500, 1000, 2500, 5000, 10000, 20000, 35000]
                            : [0, 5000, 10000, 15000, 20000, 25000, 30000, 35000]
                        }
                        tick={{ fontSize: 10, fill: "#64748B" }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v: number) => (v >= 1000 ? `₱${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : `₱${v}`)}
                        label={{
                          value: scatterScale === "log" ? "Monthly Billing (₱) — Log Variance Spread" : "Monthly Billing (₱)",
                          position: "insideBottom",
                          offset: -4,
                          fontSize: 10,
                          fill: "#64748B",
                        }}
                      />
                      <YAxis
                        type="number"
                        dataKey="consumption"
                        name="Consumption"
                        domain={[0, 260]}
                        ticks={[0, 50, 100, 150, 200, 250]}
                        width={46}
                        tick={{ fontSize: 10, fill: "#64748B" }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v: number) => `${v} m³`}
                      />
                      <RTooltip
                        content={(p: any) => {
                          if (!p.active || !p.payload?.length) return null
                          const d = p.payload[0].payload
                          return (
                            <div className="bg-slate-900/95 backdrop-blur text-white p-2.5 rounded-lg shadow-xl text-xs space-y-1 font-mono border border-slate-700">
                              <p className="font-bold text-blue-300 font-sans flex items-center justify-between gap-3">
                                <span>{d.accountId}</span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded font-normal" style={{ backgroundColor: d.color }}>{d.clusterName}</span>
                              </p>
                              <p className="text-slate-300 text-[11px]">Monthly Bill: <strong className="text-white">₱{d.bill.toLocaleString()}</strong></p>
                              <p className="text-slate-300 text-[11px]">Consumption: <strong className="text-white">{d.consumption} m³</strong></p>
                              <p className="text-slate-400 text-[10px]">Payment Recency: <strong>{d.recency} days</strong></p>
                            </div>
                          )
                        }}
                      />
                      {/* Scatter for each cluster */}
                      {KMEANS_CLUSTERS_DATA.map(c => {
                        const pts = KMEANS_SCATTER_DATA.filter(p => p.clusterId === c.id)
                        const isFocus = selectedClusterId === c.id
                        return (
                          <Scatter
                            key={c.id}
                            name={c.shortName}
                            data={pts}
                            fill={c.color}
                            opacity={isFocus ? 0.95 : 0.45}
                            shape="circle"
                          />
                        )
                      })}
                    </ScatterChart>
                  </ResponsiveContainer>

                  {/* Scatter Legend */}
                  <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] pt-2 border-t border-slate-200/60 mt-1">
                    {KMEANS_CLUSTERS_DATA.map(c => (
                      <button
                        key={c.id}
                        onClick={() => setSelectedClusterId(c.id)}
                        className={`flex items-center gap-1.5 transition-opacity ${selectedClusterId === c.id ? "font-bold opacity-100" : "opacity-60 hover:opacity-100"}`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                        <span className="text-slate-700">{c.shortName}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right: Selected Cluster Detail Card (5 Cols) */}
                <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
                  {/* Top Header Card */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${selected.badgeColor}`}>
                          Cluster {selected.id}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 mt-1">
                          {selected.name}
                        </h4>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-sm font-bold text-slate-800">
                          {selected.accounts.toLocaleString()}
                        </span>
                        <p className="text-[10px] text-slate-400">accounts ({selected.shareAccountsPct}%)</p>
                      </div>
                    </div>

                    {/* 4 Mini Stat Badges */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-50 p-2.5 rounded-lg">
                        <p className="text-[10px] text-slate-400">Monthly Revenue</p>
                        <p className="font-mono font-bold text-slate-800 mt-0.5">₱{(selected.revenuePhpPerMo / 1_000_000).toFixed(2)}M</p>
                        <p className="text-[9px] text-[#0038A8] font-medium">{selected.shareRevenuePct}% of District Total</p>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-lg">
                        <p className="text-[10px] text-slate-400">Avg Account Use</p>
                        <p className="font-mono font-bold text-slate-800 mt-0.5">{selected.avgConsumptionM3} m³/mo</p>
                        <p className="text-[9px] text-emerald-600 font-medium">{selected.collectionEfficiencyPct}% Collection Eff.</p>
                      </div>
                    </div>

                    {/* RFM Quantitative Score Progress Bars */}
                    <div className="space-y-2 border-t border-slate-100 pt-2.5">
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-500 font-medium">Recency (R): <strong className="text-slate-700">{selected.rfm.recencyDays} days avg</strong></span>
                          <span className="font-mono text-[10px] text-slate-500">{selected.rfm.recencyScore}</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-blue-600" style={{ width: `${selected.rfm.recencyPct}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-500 font-medium">Frequency (F): <strong className="text-slate-700">{selected.rfm.frequencyDays} billed days/mo</strong></span>
                          <span className="font-mono text-[10px] text-slate-500">{selected.rfm.frequencyScore}</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${selected.rfm.frequencyPct}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-500 font-medium">Monetary (M): <strong className="text-slate-700">₱{selected.rfm.monetaryPhp.toLocaleString()}/mo avg</strong></span>
                          <span className="font-mono text-[10px] text-slate-500">{selected.rfm.monetaryScore}</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-purple-500" style={{ width: `${selected.rfm.monetaryPct}%` }} />
                        </div>
                      </div>
                    </div>

                    {/* Behavioral Profile narrative */}
                    <div className="text-[11px] text-slate-600 bg-slate-50/80 p-2.5 rounded-lg border border-slate-200/50 leading-relaxed">
                      <strong className="text-slate-800">Operational Profile: </strong>
                      {selected.profileDescription}
                    </div>

                    {/* Prescriptive Policy & Risk Directive */}
                    <div className="bg-blue-50/70 border border-blue-200/60 rounded-lg p-3 text-[11px] space-y-1.5">
                      <div className="flex items-start gap-1.5 text-blue-900 font-semibold">
                        <Sparkles size={13} className="text-[#0038A8] flex-shrink-0 mt-0.5" />
                        <span>Prescriptive Utility Policy (§3.6.2):</span>
                      </div>
                      <p className="text-blue-800 leading-relaxed pl-4">
                        {selected.prescriptivePolicy}
                      </p>
                      <div className="pt-1 pl-4 text-[10px] text-amber-800 font-medium flex items-center gap-1">
                        <AlertTriangle size={11} className="text-amber-600 flex-shrink-0" />
                        <span>{selected.riskFlag}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cross-Cluster Comparative Synthesis Table */}
              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider text-[10px] border-b border-slate-200">
                      <th className="px-4 py-2.5 text-left">K-Means Cluster</th>
                      <th className="px-3 py-2.5 text-center">Accounts (%)</th>
                      <th className="px-3 py-2.5 text-right">Volume Share</th>
                      <th className="px-3 py-2.5 text-right">Revenue Share</th>
                      <th className="px-3 py-2.5 text-right">Avg (m³/mo)</th>
                      <th className="px-3 py-2.5 text-center">Collection Eff.</th>
                      <th className="px-4 py-2.5 text-left">Primary Policy Directive</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {KMEANS_CLUSTERS_DATA.map(c => (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedClusterId(c.id)}
                        className={`transition-colors cursor-pointer ${selectedClusterId === c.id ? "bg-blue-50/50 font-medium" : "hover:bg-slate-50"}`}
                      >
                        <td className="px-4 py-3 flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: c.color }} />
                          <span className="font-semibold text-slate-800">{c.shortName}</span>
                        </td>
                        <td className="px-3 py-3 text-center font-mono text-slate-700">
                          {c.accounts.toLocaleString()} ({c.shareAccountsPct}%)
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-slate-700">
                          {c.volumeM3PerMo.toLocaleString()} m³ ({c.shareVolumePct}%)
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-semibold text-slate-900">
                          ₱{(c.revenuePhpPerMo / 1_000_000).toFixed(2)}M ({c.shareRevenuePct}%)
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-slate-700">
                          {c.avgConsumptionM3} m³
                        </td>
                        <td className="px-3 py-3 text-center font-mono">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            c.collectionEfficiencyPct >= 90 ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                          }`}>
                            {c.collectionEfficiencyPct}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 text-[11px] leading-snug">
                          {c.prescriptivePolicy.split(". ")[0]}.
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        })()}
      </div>
    </div>
  )
}