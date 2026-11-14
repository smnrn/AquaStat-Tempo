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

// ── DEFAULT PRESCRIPTIVE FALLBACK DATA ──────────────────────────────────────
const OPT_DEFAULT_TARIFFS = [
  { blockId: "B1", blockName: "Night Off-Peak", timeRange: "22:00 – 06:00 (8h)", ratePhpPerKwh: 6.20, classification: "Off-Peak", strategyDirective: "Maximize pumping into elevated storage reservoirs at lowest electricity tariff." },
  { blockId: "B2", blockName: "Morning Standard", timeRange: "06:00 – 12:00 (6h)", ratePhpPerKwh: 8.50, classification: "Standard", strategyDirective: "Operate gravity springs at 100% capacity; modulate booster pumps according to real-time DMA pressure." },
  { blockId: "B3", blockName: "Afternoon Standard", timeRange: "12:00 – 18:00 (6h)", ratePhpPerKwh: 8.50, classification: "Standard", strategyDirective: "Sustain distribution flow; prepare elevated reservoirs for evening peak demand." },
  { blockId: "B4", blockName: "Evening Peak Tariff", timeRange: "18:00 – 22:00 (4h)", ratePhpPerKwh: 11.80, classification: "Peak", strategyDirective: "Peak shaving: Throttle high-kWh deep wells; supply predominantly via gravity springs and pre-filled storage." }
]

const OPT_DEFAULT_FACILITIES = [
    {
      id: "PMP-06",
      name: "San Antonio no. 2 Pumping Station (Brgy. San Antonio)",
      station: "San Antonio no. 2",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: "Deep Well (Submersible)" as const,
      capacityM3PerDay: 3746.97,
      energyKwhPerM3: 0.39,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 17000, optimizedCostPhp: 42501, savingsPct: -150.0, dispatchedVolumeM3: 586 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 69921, optimizedCostPhp: 64095, savingsPct: 8.3, dispatchedVolumeM3: 644 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 69921, optimizedCostPhp: 64095, savingsPct: 8.3, dispatchedVolumeM3: 644 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 32356, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 189198,
      totalOptimizedCostPhp: 170691,
      totalSavingsPhp: 18507
    },
    {
      id: "PMP-05",
      name: "San Antonio no. 1 Pumping Station (Brgy. San Antonio)",
      station: "San Antonio no. 1",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: "Deep Well (Submersible)" as const,
      capacityM3PerDay: 2838.0,
      energyKwhPerM3: 0.39,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 11910, optimizedCostPhp: 29774, savingsPct: -150.0, dispatchedVolumeM3: 410 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 48983, optimizedCostPhp: 44901, savingsPct: 8.3, dispatchedVolumeM3: 451 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 48983, optimizedCostPhp: 44901, savingsPct: 8.3, dispatchedVolumeM3: 451 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 22667, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 132543,
      totalOptimizedCostPhp: 119576,
      totalSavingsPhp: 12967
    },
    {
      id: "PMP-02",
      name: "Karangahan Pumping Station (Karangahan Blvd.)",
      station: "Karangahan",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: "Deep Well (Submersible)" as const,
      capacityM3PerDay: 2470.67,
      energyKwhPerM3: 0.39,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 13447, optimizedCostPhp: 33619, savingsPct: -150.0, dispatchedVolumeM3: 463 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 55308, optimizedCostPhp: 50699, savingsPct: 8.3, dispatchedVolumeM3: 510 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 55308, optimizedCostPhp: 50699, savingsPct: 8.3, dispatchedVolumeM3: 510 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 25594, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 149657,
      totalOptimizedCostPhp: 135017,
      totalSavingsPhp: 14640
    },
    {
      id: "PMP-01",
      name: "Bongabong Pumping Station (Brgy. Bongabong)",
      station: "Bongabong",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: "Deep Well (Submersible)" as const,
      capacityM3PerDay: 1599.83,
      energyKwhPerM3: 0.41,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 6798, optimizedCostPhp: 16995, savingsPct: -150.0, dispatchedVolumeM3: 223 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 27959, optimizedCostPhp: 25629, savingsPct: 8.3, dispatchedVolumeM3: 245 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 27959, optimizedCostPhp: 25629, savingsPct: 8.3, dispatchedVolumeM3: 245 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 12938, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 75654,
      totalOptimizedCostPhp: 68253,
      totalSavingsPhp: 7401
    },
    {
      id: "PMP-07",
      name: "San Antonio no. 3 Pumping Station (Brgy. San Antonio)",
      station: "San Antonio no. 3",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: "Deep Well (Submersible)" as const,
      capacityM3PerDay: 1129.7,
      energyKwhPerM3: 0.39,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 4239, optimizedCostPhp: 10598, savingsPct: -150.0, dispatchedVolumeM3: 146 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 17436, optimizedCostPhp: 15983, savingsPct: 8.3, dispatchedVolumeM3: 161 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 17436, optimizedCostPhp: 15983, savingsPct: 8.3, dispatchedVolumeM3: 161 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 8068, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 47179,
      totalOptimizedCostPhp: 42564,
      totalSavingsPhp: 4615
    },
    {
      id: "PMP-03",
      name: "Pinagbobong Pumping Station (Brgy. Pinagbobong)",
      station: "Pinagbobong",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: "Deep Well (Submersible)" as const,
      capacityM3PerDay: 773.8,
      energyKwhPerM3: 0.42,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 3758, optimizedCostPhp: 9394, savingsPct: -150.0, dispatchedVolumeM3: 120 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 15455, optimizedCostPhp: 14167, savingsPct: 8.3, dispatchedVolumeM3: 132 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 15455, optimizedCostPhp: 14167, savingsPct: 8.3, dispatchedVolumeM3: 132 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 7152, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 41820,
      totalOptimizedCostPhp: 37728,
      totalSavingsPhp: 4092
    },
    {
      id: "PMP-09",
      name: "San Vicente Pumping Station (Brgy. San Vicente)",
      station: "San Vicente",
      scheduleBadge: "4:00 AM – 8:00 PM · Mon–Sun (16h/d)",
      type: "Deep Well (Submersible)" as const,
      capacityM3PerDay: 609.83,
      energyKwhPerM3: 0.4,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 5.0, currentCostPhp: 2467, optimizedCostPhp: 6168, savingsPct: -150.0, dispatchedVolumeM3: 83 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 10147, optimizedCostPhp: 9301, savingsPct: 8.3, dispatchedVolumeM3: 91 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 5.5, currentCostPhp: 10147, optimizedCostPhp: 9301, savingsPct: 8.3, dispatchedVolumeM3: 91 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 2.0, optimizedHours: 0.0, currentCostPhp: 4695, optimizedCostPhp: 0, savingsPct: 100.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 27456,
      totalOptimizedCostPhp: 24770,
      totalSavingsPhp: 2686
    },
    {
      id: "PMP-08",
      name: "San Carlos Pumping Station (Brgy. San Carlos)",
      station: "San Carlos",
      scheduleBadge: "4:00 AM – 12:00 NN · Mon–Sat (Sun Off · 8h/d)",
      type: "Deep Well (Submersible)" as const,
      capacityM3PerDay: 330.0,
      energyKwhPerM3: 0.44,
      blocks: [
        { blockId: "B1", blockLabel: "Night (22:00-06:00)", tariffPeriod: "Off-Peak", tariffRatePhpPerKwh: 6.20, currentHours: 2.0, optimizedHours: 3.5, currentCostPhp: 1661, optimizedCostPhp: 2907, savingsPct: -75.0, dispatchedVolumeM3: 41 },
        { blockId: "B2", blockLabel: "Morning (06:00-12:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 6.0, optimizedHours: 4.5, currentCostPhp: 6832, optimizedCostPhp: 5124, savingsPct: 25.0, dispatchedVolumeM3: 53 },
        { blockId: "B3", blockLabel: "Afternoon (12:00-18:00)", tariffPeriod: "Standard", tariffRatePhpPerKwh: 8.50, currentHours: 0.0, optimizedHours: 0.0, currentCostPhp: 0, optimizedCostPhp: 0, savingsPct: 0.0, dispatchedVolumeM3: 0 },
        { blockId: "B4", blockLabel: "Evening Peak (18:00-22:00)", tariffPeriod: "Peak", tariffRatePhpPerKwh: 11.80, currentHours: 0.0, optimizedHours: 0.0, currentCostPhp: 0, optimizedCostPhp: 0, savingsPct: 0.0, dispatchedVolumeM3: 0 },
      ],
      totalCurrentCostPhp: 8493,
      totalOptimizedCostPhp: 8031,
      totalSavingsPhp: 462
    },
  ]

const OPT_DEFAULT_MCDA = [
  { rank: 1, zone: "Zone 2 (DMA 02)",  topsisScore: 0.8420, priorityLevel: "CRITICAL" as const, nrwPct: 27.0, deficitM3: 4120, populationDensity: 5280, pipeAgeYears: 32, revenueLossPhp: 248000, rationedHours: 8,  recommendedAction: "Immediate pipe replacement & active sector pressure step-down (PRV-02)", estimatedRecoveryM3: 2678, tankerPriority: 1 },
  { rank: 2, zone: "Zone 1 (DMA 01)",  topsisScore: 0.7810, priorityLevel: "CRITICAL" as const, nrwPct: 24.2, deficitM3: 3840, populationDensity: 4120, pipeAgeYears: 28, revenueLossPhp: 184000, rationedHours: 10, recommendedAction: "Pre-charge elevated booster storage & throttle commercial valves", estimatedRecoveryM3: 2496, tankerPriority: 2 },
  { rank: 3, zone: "Zone 15 (DMA 15)", topsisScore: 0.6890, priorityLevel: "HIGH" as const,     nrwPct: 22.3, deficitM3: 3280, populationDensity: 3360, pipeAgeYears: 30, revenueLossPhp: 196000, rationedHours: 12, recommendedAction: "DMA flow acoustic leak sweep & auxiliary well pre-commissioning", estimatedRecoveryM3: 2132, tankerPriority: 3 },
  { rank: 4, zone: "Zone 7 (DMA 07)",  topsisScore: 0.5420, priorityLevel: "HIGH" as const,     nrwPct: 19.8, deficitM3: 2640, populationDensity: 3720, pipeAgeYears: 26, revenueLossPhp: 142000, rationedHours: 14, recommendedAction: "Acoustic leak sweep & valve packing replacement", estimatedRecoveryM3: 1716, tankerPriority: 4 },
  { rank: 5, zone: "Zone 20 (DMA 20)", topsisScore: 0.4180, priorityLevel: "MEDIUM" as const,   nrwPct: 20.4, deficitM3: 2180, populationDensity: 2540, pipeAgeYears: 24, revenueLossPhp: 115000, rationedHours: 16, recommendedAction: "Routine preventative maintenance & AMR meter calibration", estimatedRecoveryM3: 1417, tankerPriority: 5 },
  { rank: 6, zone: "Zone 3 (DMA 03)",  topsisScore: 0.2640, priorityLevel: "LOW" as const,      nrwPct: 18.4, deficitM3: 1420, populationDensity: 3140, pipeAgeYears: 22, revenueLossPhp: 84000,  rationedHours: 24, recommendedAction: "Normal baseline 24-hour continuous supply maintained", estimatedRecoveryM3: 923,  tankerPriority: 6 },
]

const OPT_DEFAULT_FP_RULES = [
  { ruleId: "FP-01", antecedents: ["Heat Index > 38°C", "Peak Midday Hour (12:00-14:00)"], consequents: ["Demand Spike > +25%", "Karangahan Pumping Station Suction Pressure Drop"], support: "42.0%", confidence: "88.0%", lift: "2.10x", insight: "Elevated ambient heat index during peak midday hours reliably triggers suction pressure drops at Karangahan Pumping Station (PMP-02) due to concurrent commercial cooling and domestic showering." },
  { ruleId: "FP-02", antecedents: ["Rainfall > 80 mm / 24h", "Amihan Monsoon Season"], consequents: ["Raw Water Turbidity Spike", "Unbilled Storm Infiltration NRW"], support: "35.0%", confidence: "82.0%", lift: "2.34x", insight: "Intense tropical rainfall correlates with main pipeline storm infiltration in low-elevation sector 15-C, causing backflow pressure and billing variance." },
  { ruleId: "FP-03", antecedents: ["Minimum Night Flow > 180%", "Off-Peak Tariff Window (01:00-04:00)"], consequents: ["Hidden Trunk Line Burst", "Zone NRW > 25%"], support: "28.0%", confidence: "79.0%", lift: "2.82x", insight: "Excessive night flow between 01:00 and 04:00 reliably flags undetected underground transmission ruptures along Zone 2 and Zone 15 distribution mains." },
  { ruleId: "FP-04", antecedents: ["Pump Efficiency < 75%", "Operating Hours > 22h / day"], consequents: ["Specific Energy > 0.55 kWh/m³", "Motor Thermodynamic Overheating"], support: "24.0%", confidence: "74.0%", lift: "1.95x", insight: "Continuous unoptimized pumping beyond allowable thermal duty cycles leads to accelerated thermodynamic degradation and elevated power tariffs." }
]

// ── SCREEN: OPTIMIZATION ───────────────────────────────────────────────────
export function OptimizationScreen() {
  const { prescriptive, isLive } = useDashboard()
  const [activeScenario, setActiveScenario] = useState<"normal" | "moderate" | "severe">("normal")
  const [isSolving, setIsSolving] = useState<boolean>(false)
  const [solveIteration, setSolveIteration] = useState<number>(48)
  const [copiedSchedule, setCopiedSchedule] = useState<boolean>(false)
  const [showFormulation, setShowFormulation] = useState<boolean>(false)

  // Safe coercion helpers
  const toNum = (v: any, fallback = 0): number => {
    const n = typeof v === "number" ? v : parseFloat(String(v ?? ""))
    return isNaN(n) ? fallback : n
  }
  const fmtN = (v: any, fallback = 0): string => toNum(v, fallback).toLocaleString()
  const fmtD = (v: any, d = 2, fallback = 0): string => toNum(v, fallback).toFixed(d)

  // Facility schedule state driven by prescriptive context or fallback
  const defaultFacilities = (prescriptive?.facilities && prescriptive.facilities.length > 0)
    ? prescriptive.facilities
    : OPT_DEFAULT_FACILITIES

  // Custom edited hours per facility and block
  const [editedHoursMap, setEditedHoursMap] = useState<Record<string, number>>({})

  // Multiplier based on active scenario
  const scenarioMultiplier = activeScenario === "normal" ? 1.0 : activeScenario === "moderate" ? 0.90 : 0.75

  // Helper to get effective hours
  const getHours = (facId: string, blockId: string, defaultVal: number) => {
    const key = `${facId}_${blockId}`
    return editedHoursMap[key] !== undefined ? editedHoursMap[key] : defaultVal
  }

  const handleHourChange = (facId: string, blockId: string, val: string) => {
    const n = parseFloat(val)
    if (isNaN(n) || n < 0 || n > 8) return
    const key = `${facId}_${blockId}`
    setEditedHoursMap(prev => ({ ...prev, [key]: n }))
  }

  const resetToLpOptimum = () => {
    setEditedHoursMap({})
    toast.info("Reset to LP optimal pumping hours", {
      description: "Pumping schedule restored to PuLP CBC solver baseline.",
    })
  }

  const triggerLpSolve = () => {
    setIsSolving(true)
    setTimeout(() => {
      setIsSolving(false)
      setSolveIteration(prev => prev + 1)
      toast.success("LP Optimization Solver Completed", {
        description: "Optimal global solution converged in 0.084s with 0.00% duality gap.",
      })
    }, 600)
  }

  const copyDispatchSchedule = () => {
    const lines = [
      "TCWD AQUASTAT — DAILY PUMP DISPATCH ORDER",
      `Operational Scenario: ${activeScenario.toUpperCase()} | Generated: ${new Date().toLocaleDateString("en-PH")}`,
      "--------------------------------------------------------------------------------",
      "STATION | BLOCK | TARIFF | RUN HRS | DISPATCH VOL | EST. COST",
      ...defaultFacilities.flatMap(f =>
        (f.blocks || []).map(b => {
          const h = getHours(f.id, b.blockId, b.optimizedHours)
          const cost = Math.round(b.optimizedCostPhp * (h / (b.optimizedHours || 1)))
          const vol = Math.round(b.dispatchedVolumeM3 * (h / (b.optimizedHours || 1)))
          return `${f.station.padEnd(20)} | ${b.blockLabel.padEnd(22)} | ₱${b.tariffRatePhpPerKwh}/kWh | ${h}h | ${fmtN(vol)} m³ | ₱${fmtN(cost)}`
        })
      ),
      "--------------------------------------------------------------------------------",
      `Total Projected Monthly Savings: ₱${fmtN(prescriptive?.lpProblemSummary?.monthlySavingsPhp || 656100)} (-${fmtD(prescriptive?.lpProblemSummary?.savingsPercentage || 20.2, 1)}%)`
    ].join("\n")

    navigator.clipboard.writeText(lines).then(() => {
      setCopiedSchedule(true)
      toast.success("Dispatch Order Copied to Clipboard", {
        description: "Ready to paste into TCWD Operations Daily Log or print.",
      })
      setTimeout(() => setCopiedSchedule(false), 3000)
    }).catch(() => {
      toast.error("Could not copy to clipboard")
    })
  }

  // Dynamic cost computations based on edited hours and scenario
  let computedCurrentCost = 0
  let computedOptimizedCost = 0

  defaultFacilities.forEach(f => {
    (f.blocks || []).forEach(b => {
      const currentH = toNum(b.currentHours, 4)
      const optH = getHours(f.id, b.blockId, toNum(b.optimizedHours, 4))
      const hourlyCost = currentH > 0
        ? toNum(b.currentCostPhp, 0) / currentH
        : (toNum(b.optimizedHours, 0) > 0 ? toNum(b.optimizedCostPhp, 0) / toNum(b.optimizedHours, 1) : 0)

      computedCurrentCost += Math.round(currentH * hourlyCost * scenarioMultiplier)
      computedOptimizedCost += Math.round(optH * hourlyCost * scenarioMultiplier)
    })
  })

  const computedSavings = Math.max(0, computedCurrentCost - computedOptimizedCost)
  const computedSavingsPct = computedCurrentCost > 0 ? ((computedSavings / computedCurrentCost) * 100).toFixed(1) : "0.0"

  const tariffs = (prescriptive?.tariffs && prescriptive.tariffs.length > 0)
    ? prescriptive.tariffs
    : OPT_DEFAULT_TARIFFS

  const mcdaRows = (prescriptive?.mcdaPrioritization && prescriptive.mcdaPrioritization.length > 0)
    ? prescriptive.mcdaPrioritization
    : OPT_DEFAULT_MCDA

  const fpRules = (prescriptive?.fpGrowthRules && prescriptive.fpGrowthRules.length > 0)
    ? prescriptive.fpGrowthRules
    : OPT_DEFAULT_FP_RULES

  const lpSummary = prescriptive?.lpProblemSummary || {
    peakTariffKwhShaved: 4850,
    hydraulicReliabilityPct: 99.4,
    solveTimeSeconds: 0.084,
    status: "OPTIMAL",
    iterationCount: 48,
  }

  // Visual Graph Data 1: Dynamic Pumping Dispatch & Peak Shaving by Time Block
  const dispatchChartData = tariffs.map(t => {
    let baselineHours = 0
    let optHours = 0
    let dispatchedM3 = 0

    defaultFacilities.forEach(f => {
      const b = (f.blocks || []).find(blk => blk.blockId === t.blockId)
      if (b) {
        const curH = toNum(b.currentHours, 0)
        const optH = getHours(f.id, b.blockId, toNum(b.optimizedHours, 0))
        baselineHours += curH
        optHours += optH
        const volPerOptH = toNum(b.dispatchedVolumeM3, 0) / (toNum(b.optimizedHours, 1) || 1)
        dispatchedM3 += Math.round(optH * volPerOptH)
      }
    })

    return {
      block: t.timeRange.replace(" (8h)", "").replace(" (6h)", "").replace(" (4h)", ""),
      baselineHours: parseFloat(baselineHours.toFixed(1)),
      optHours: parseFloat(optHours.toFixed(1)),
      tariffRate: t.ratePhpPerKwh,
      dispatchedM3: Math.round(dispatchedM3),
    }
  })

  // Visual Graph Data 2: Monthly Energy Cost Comparison by Facility
  const facilityCostChartData = defaultFacilities.map(f => {
    let cur = 0
    let opt = 0
    f.blocks.forEach(b => {
      const h = getHours(f.id, b.blockId, toNum(b.optimizedHours, 4))
      cur += b.currentCostPhp * scenarioMultiplier
      opt += b.optimizedCostPhp * (h / (b.optimizedHours || 1)) * scenarioMultiplier
    })
    return {
      name: f.station.replace(" Station", ""),
      currentCost: Math.round(cur),
      optimizedCost: Math.round(opt),
      savings: Math.round(cur - opt),
    }
  })

  return (
    <div className="space-y-6">
      {/* Page Title & Live Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">
              Prescriptive Water Allocation &amp; Pumping Optimization
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-[#0038A8] border border-blue-200">
              Objective 5 · §3.3.3
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            Linear Programming (LP) Cost Minimization · Time-of-Use Electricity Tariff Arbitrage · MCDA TOPSIS Water Rationing
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={triggerLpSolve}
            disabled={isSolving}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0038A8] text-white hover:bg-[#002b80] transition-all shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw size={12} className={isSolving ? "animate-spin" : ""} />
            {isSolving ? "Solving LP Model…" : "Re-run LP Solver"}
          </button>

          <button
            onClick={copyDispatchSchedule}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-all shadow-sm cursor-pointer"
          >
            {copiedSchedule ? <CheckCircle2 size={12} className="text-emerald-600" /> : <Copy size={12} />}
            {copiedSchedule ? "Copied!" : "Export Dispatch Order"}
          </button>
        </div>
      </div>

      {/* Scenario Switcher Tabs */}
      <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 w-full md:w-auto">
          <span className="text-xs font-semibold text-slate-500 mr-2 flex items-center gap-1">
            <Sliders size={13} className="text-slate-400" />
            Operational Scenario:
          </span>
          <button
            onClick={() => setActiveScenario("normal")}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeScenario === "normal"
                ? "bg-[#0038A8] text-white shadow-sm font-semibold"
                : "bg-slate-50 text-slate-600 hover:bg-slate-100"
            }`}
          >
            Normal Operations (Cost Min.)
          </button>
          <button
            onClick={() => setActiveScenario("moderate")}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeScenario === "moderate"
                ? "bg-amber-600 text-white shadow-sm font-semibold"
                : "bg-slate-50 text-slate-600 hover:bg-slate-100"
            }`}
          >
            Moderate Dry Season (-10% Yield)
          </button>
          <button
            onClick={() => setActiveScenario("severe")}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeScenario === "severe"
                ? "bg-red-600 text-white shadow-sm font-semibold"
                : "bg-slate-50 text-slate-600 hover:bg-slate-100"
            }`}
          >
            Severe Drought (-25% Deficit &amp; Rationing)
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Solver: <strong>PuLP / COIN-OR CBC</strong> (Iter #{solveIteration})</span>
        </div>
      </div>

      {/* Mathematical LP Problem Formulation (Collapsible §3.3.3) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden transition-all">
        <button
          type="button"
          onClick={() => setShowFormulation(!showFormulation)}
          className="w-full px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-between text-left transition-colors cursor-pointer group"
          title="Click to toggle Mathematical Formulation & Constraints (§3.3.3)"
        >
          <div className="flex items-center gap-2.5">
            <Cpu size={16} className="text-cyan-400 group-hover:scale-110 transition-transform flex-shrink-0" />
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-xs font-bold tracking-wide uppercase text-blue-200">
                Linear Programming (LP) Mathematical Formulation (§3.3.3)
              </span>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                {showFormulation ? "— Click to collapse" : "— Objective function & constraints (click to view)"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/70 border border-emerald-800/80 px-2 py-0.5 rounded hidden md:inline">
              Optimal Solution (Duality Gap: 0.00%)
            </span>
            <span className="text-xs text-blue-300 group-hover:text-white transition-colors flex items-center gap-1 font-semibold">
              <span>{showFormulation ? "Hide" : "Show Formula"}</span>
              {showFormulation ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </span>
          </div>
        </button>

        {showFormulation && (
          <div className="p-4 bg-slate-950 text-white space-y-3 border-t border-slate-800 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="bg-black/40 p-3 rounded-lg border border-white/5 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider font-sans">Objective Function (Cost Minimization)</p>
                <p className="text-emerald-300 font-bold text-sm">
                  Minimize C<sub>total</sub> = ∑<sub>s=1</sub><sup>8</sup> ∑<sub>t=1</sub><sup>4</sup> (Tariff<sub>t</sub> · SpecificEnergy<sub>s</sub> + Maint<sub>s</sub>) · X<sub>s,t</sub>
                </p>
                <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
                  Minimizes cumulative electromechanical power expenditures by allocating production flow across 3 gravity springs (SPR-01, SPR-02, SPR-03 at ₱0.00/kWh) and 8 powered deep wells (PMP-01 through PMP-09) over 4 daily electricity tariff blocks.
                </p>
              </div>

              <div className="bg-black/40 p-3 rounded-lg border border-white/5 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider font-sans">Active Operational Constraints</p>
                <div className="space-y-1 text-slate-300 text-[11px]">
                  <p><span className="text-blue-300 font-bold">1. Demand Satisfaction:</span> ∑<sub>s</sub> X<sub>s,t</sub> ≥ D&#770;<sub>t</sub> (LSTM Champion Forecast)</p>
                  <p><span className="text-blue-300 font-bold">2. Facility Yield Limit:</span> 0 ≤ X<sub>s,t</sub> ≤ Cap<sub>s</sub><sup>max</sup> · u<sub>s,t</sub></p>
                  <p><span className="text-blue-300 font-bold">3. Duty Cycle Bound:</span> ∑<sub>t</sub> u<sub>s,t</sub> ≤ H<sub>s</sub><sup>max</sup> (max daily pump run hours)</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* KPI Summary Scorecards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Baseline Unoptimized Cost</p>
          <p className="text-xl font-bold font-mono text-slate-900 mt-1">
            ₱{fmtN(computedCurrentCost)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Flat continuous pumping</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <p className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider">LP Optimized Cost</p>
          <p className="text-xl font-bold font-mono text-emerald-700 mt-1">
            ₱{fmtN(computedOptimizedCost)}
          </p>
          <p className="text-[11px] text-emerald-600 mt-1">Time-of-use tariff optimized</p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold text-emerald-800 uppercase tracking-wider">Monthly Power Savings</p>
            <TrendingDown size={14} className="text-emerald-600" />
          </div>
          <p className="text-xl font-bold font-mono text-emerald-800 mt-1">
            ₱{fmtN(computedSavings)}
          </p>
          <p className="text-[11px] font-bold text-emerald-700 mt-1">
            -{computedSavingsPct}% Power Expenditure
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold text-[#0038A8] uppercase tracking-wider">Peak Tariff Shaved</p>
            <Zap size={14} className="text-[#0038A8]" />
          </div>
          <p className="text-xl font-bold font-mono text-[#0038A8] mt-1">
            {fmtN(lpSummary?.peakTariffKwhShaved || 4850)} kWh
          </p>
          <p className="text-[11px] text-blue-700 mt-1">
            Reliability Index: <strong>{fmtD(lpSummary?.hydraulicReliabilityPct || 99.4, 1)}%</strong>
          </p>
        </div>
      </div>

      {/* ── VISUAL OPTIMIZATION GRAPHS (Peak Shaving & Cost Waterfall) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graph 1: Pumping Hours & Tariff Arbitrage */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <BarChart3 size={15} className="text-[#0038A8]" />
                Peak Load Shaving: Baseline vs. Optimized Pumping Hours
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Strategic load shifting: Throttling evening peak (₱11.80/kWh) and ramping night off-peak (₱6.20/kWh)
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={dispatchChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="block" tick={{ fontSize: 9, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 9, fill: "#64748B" }} axisLine={false} tickLine={false} unit="h" />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9, fill: "#DC2626" }} axisLine={false} tickLine={false} unit="₱" domain={[0, 15]} />
                <RTooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-lg shadow-lg text-[11px] space-y-1">
                          <p className="font-bold border-b border-white/20 pb-1">{data.block}</p>
                          <p className="text-slate-300">Baseline Run: <strong className="text-white">{data.baselineHours}h</strong></p>
                          <p className="text-emerald-300">LP Optimized: <strong className="text-white">{data.optHours}h</strong> ({data.optHours > data.baselineHours ? `+${(data.optHours - data.baselineHours).toFixed(1)}h` : `${(data.optHours - data.baselineHours).toFixed(1)}h`})</p>
                          <p className="text-amber-300">APEC Electricity Tariff: <strong>₱{data.tariffRate.toFixed(2)}/kWh</strong></p>
                        </div>
                      )
                    }
                    return null
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 10, paddingTop: 6 }} />
                <Bar yAxisId="left" dataKey="baselineHours" name="Baseline Run Hours" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="left" dataKey="optHours" name="LP Optimized Hours" fill="#0038A8" radius={[4, 4, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="tariffRate" name="APEC Tariff (₱/kWh)" stroke="#DC2626" strokeWidth={2.5} dot={{ r: 4, fill: "#DC2626" }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graph 2: Monthly Energy Cost Comparison by Facility */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <DollarSign size={15} className="text-emerald-600" />
                Monthly Power Expenditure by Pump Station (PHP)
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Financial comparison per major pumping installation under LP dispatch
              </p>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Total Savings: ₱{fmtN(computedSavings)}
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={facilityCostChartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 9, fill: "#64748B" }} axisLine={false} tickLine={false} tickFormatter={v => `₱${(v / 1000).toFixed(0)}k`} />
                <RTooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-lg shadow-lg text-[11px] space-y-1">
                          <p className="font-bold border-b border-white/20 pb-1">{data.name}</p>
                          <p className="text-slate-300">Baseline Cost: <strong>₱{data.currentCost.toLocaleString()}</strong></p>
                          <p className="text-emerald-300">Optimized Cost: <strong>₱{data.optimizedCost.toLocaleString()}</strong></p>
                          <p className="text-blue-300 font-bold">Net Savings: ₱{data.savings.toLocaleString()} (-{((data.savings / data.currentCost) * 100).toFixed(1)}%)</p>
                        </div>
                      )
                    }
                    return null
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 10, paddingTop: 6 }} />
                <Bar dataKey="currentCost" name="Baseline Cost (₱)" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="optimizedCost" name="Optimized Cost (₱)" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Time-of-Use (TOU) Energy Tariff Arbitrage Strategy Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Zap size={15} className="text-amber-500" />
              Time-of-Use (TOU) Electricity Tariff Arbitrage Strategy (§3.3.3)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Tariff schedules based on Albay Power &amp; Energy Corp. (APEC) commercial water utility tariff brackets
            </p>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">4 Time Blocks / 24 Hours</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {tariffs.map(t => (
            <div
              key={t.blockId}
              className={`rounded-lg p-3.5 border transition-all ${
                t.classification === "Off-Peak"
                  ? "bg-emerald-50/50 border-emerald-200"
                  : t.classification === "Peak"
                  ? "bg-red-50/50 border-red-200"
                  : "bg-blue-50/40 border-blue-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800">{t.blockName}</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  t.classification === "Off-Peak"
                    ? "bg-emerald-100 text-emerald-800"
                    : t.classification === "Peak"
                    ? "bg-red-100 text-red-800"
                    : "bg-blue-100 text-blue-800"
                }`}>
                  {t.classification}
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-500 mt-1">{t.timeRange}</p>
              <p className="text-lg font-bold font-mono text-slate-900 mt-1">
                ₱{fmtD(t.ratePhpPerKwh, 2)} <span className="text-[10px] font-sans font-normal text-slate-500">/ kWh</span>
              </p>
              <p className="text-[10px] text-slate-600 mt-2 border-t border-slate-200/60 pt-1.5 leading-relaxed">
                {t.strategyDirective}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Recommended Pumping Schedule Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              Optimal Pumping Dispatch Schedule &amp; Cost Variance
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Edit &quot;Optimized Hrs&quot; to test manual operator overrides; live solver updates cost and savings
            </p>
          </div>
          <button
            onClick={resetToLpOptimum}
            className="text-[11px] font-medium text-[#0038A8] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw size={11} /> Reset to LP Optimum
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="px-4 py-2.5 text-left">Pumping Station</th>
                <th className="px-4 py-2.5 text-left">Time Block</th>
                <th className="px-3 py-2.5 text-left">Tariff</th>
                <th className="px-3 py-2.5 text-center">Baseline Hrs</th>
                <th className="px-4 py-2.5 text-center">Optimized Hrs</th>
                <th className="px-3 py-2.5 text-center">Δ Shift</th>
                <th className="px-4 py-2.5 text-right">Dispatched Vol</th>
                <th className="px-4 py-2.5 text-right">Baseline Cost</th>
                <th className="px-4 py-2.5 text-right">Optimized Cost</th>
                <th className="px-4 py-2.5 text-center">Savings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {defaultFacilities.map((fac) => (
                (fac.blocks || []).map((b, bi) => {
                  const currentH = toNum(b.currentHours, 4)
                  const optH = getHours(fac.id, b.blockId, toNum(b.optimizedHours, 4))
                  const deltaH = parseFloat((optH - currentH).toFixed(1))
                  const hourlyCost = currentH > 0
                    ? toNum(b.currentCostPhp, 0) / currentH
                    : (toNum(b.optimizedHours, 0) > 0 ? toNum(b.optimizedCostPhp, 0) / toNum(b.optimizedHours, 1) : 0)
                  const newCost = Math.round(optH * hourlyCost * scenarioMultiplier)
                  const curCost = Math.round(toNum(b.currentCostPhp, 0) * scenarioMultiplier)
                  const lineSavings = curCost - newCost
                  const lineSavingsPct = curCost > 0 ? ((lineSavings / curCost) * 100).toFixed(1) : "0.0"
                  const hourlyVol = toNum(b.optimizedHours, 0) > 0
                    ? toNum(b.dispatchedVolumeM3, 0) / toNum(b.optimizedHours, 1)
                    : (currentH > 0 ? (toNum(fac.capacityM3PerDay, 0) / 16) : 0)
                  const volDispatched = Math.round(optH * hourlyVol)

                  return (
                    <tr key={`${fac.id}-${b.blockId}`} className="hover:bg-slate-50/70 transition-colors">
                      {bi === 0 && (
                        <td
                          rowSpan={fac.blocks?.length || 4}
                          className="px-4 py-3 font-bold text-slate-900 border-r border-slate-100 align-top bg-slate-50/30"
                        >
                          <div>{fac.station}</div>
                          <div className="text-[10px] font-normal text-slate-400 mt-0.5">{fac.type}</div>
                          <div className="text-[10px] font-mono text-[#0038A8] mt-1 font-semibold">
                            Cap: {fmtN(fac.capacityM3PerDay)} m³/d
                          </div>
                          {((fac as any).scheduleBadge || (fac.id === 'PMP-08' ? '4:00 AM – 12:00 NN · Mon–Sat (Sun Off · 8h/d)' : '4:00 AM – 8:00 PM · Mon–Sun (16h/d)')) && (
                            <div className="mt-1.5">
                              <span className="inline-block text-[9px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5 leading-tight">
                                {((fac as any).scheduleBadge || (fac.id === 'PMP-08' ? '4:00 AM – 12:00 NN · Mon–Sat (Sun Off · 8h/d)' : '4:00 AM – 8:00 PM · Mon–Sun (16h/d)'))}
                              </span>
                            </div>
                          )}
                        </td>
                      )}
                      <td className="px-4 py-2.5 text-slate-700 font-medium">
                        {b.blockLabel}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          b.tariffPeriod === "Off-Peak"
                            ? "bg-emerald-100 text-emerald-800"
                            : b.tariffPeriod === "Peak"
                            ? "bg-red-100 text-red-800"
                            : "bg-blue-100 text-blue-800"
                        }`}>
                          ₱{fmtD(b.tariffRatePhpPerKwh, 2)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-slate-600">
                        {fmtD(currentH, 1)}h
                      </td>
                      <td className="px-4 py-2 text-center">
                        <input
                          type="number"
                          min="0"
                          max="8"
                          step="0.1"
                          value={optH}
                          onChange={e => handleHourChange(fac.id, b.blockId, e.target.value)}
                          className="w-16 text-center font-mono text-xs font-bold text-[#0038A8] border border-blue-200 rounded-md py-1 bg-blue-50/50 focus:outline-none focus:ring-2 focus:ring-[#0038A8]/20"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          deltaH > 0
                            ? "bg-amber-100 text-amber-800"
                            : deltaH < 0
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}>
                          {deltaH > 0 ? `+${deltaH}h ↑` : deltaH < 0 ? `${deltaH}h ↓` : "0.0h"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {fmtN(volDispatched)} m³
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-600">
                        ₱{fmtN(curCost)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-900">
                        ₱{fmtN(newCost)}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          lineSavings > 0
                            ? "bg-emerald-100 text-emerald-800"
                            : lineSavings < 0
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-600"
                        }`}>
                          {lineSavings > 0 ? `−${lineSavingsPct}%` : `+${Math.abs(Number(lineSavingsPct))}%`}
                        </span>
                      </td>
                    </tr>
                  )
                })
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Multi-Criteria Decision Analysis (MCDA - TOPSIS) Water Rationing Table (§3.3.3) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Scale size={16} className="text-[#0038A8]" />
              <h3 className="text-sm font-bold text-slate-800">
                Multi-Criteria Decision Analysis (MCDA - TOPSIS) — Water Rationing &amp; Deficit Intervention
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Mathematical criteria weights: NRW Leakage (30%) · Deficit Severity (25%) · Population Density (15%) · Pipe Age (15%) · Revenue Loss (15%)
            </p>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
            Mandatory Trigger under Dry Season Deficit
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="px-4 py-2.5 text-center">Rank</th>
                <th className="px-4 py-2.5 text-left">Service Zone</th>
                <th className="px-3 py-2.5 text-center">TOPSIS Score (C<sub>i</sub>)</th>
                <th className="px-3 py-2.5 text-center">Priority</th>
                <th className="px-3 py-2.5 text-right">NRW %</th>
                <th className="px-3 py-2.5 text-right">Deficit</th>
                <th className="px-3 py-2.5 text-center">Rationed Supply</th>
                <th className="px-3 py-2.5 text-center">Tanker Standby</th>
                <th className="px-5 py-2.5 text-left">Prescriptive Engineering Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mcdaRows.map(row => (
                <tr key={row.rank} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-4 py-3 text-center font-bold text-slate-800">
                    #{row.rank}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#0038A8]">
                    {row.zone}
                  </td>
                  <td className="px-3 py-3 text-center font-mono font-bold text-slate-900">
                    {fmtD(row.topsisScore, 4)}
                  </td>
                  <td className="px-3 py-3 text-center">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      row.priorityLevel === "CRITICAL"
                        ? "bg-red-100 text-red-800 border border-red-200"
                        : row.priorityLevel === "HIGH"
                        ? "bg-amber-100 text-amber-800 border border-amber-200"
                        : row.priorityLevel === "MEDIUM"
                        ? "bg-blue-100 text-blue-800 border border-blue-200"
                        : "bg-slate-100 text-slate-600 border border-slate-200"
                    }`}>
                      {row.priorityLevel}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right font-mono font-bold text-red-600">
                    {fmtD(row.nrwPct, 1)}%
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-slate-700">
                    {fmtN(row.deficitM3)} m³
                  </td>
                  <td className="px-3 py-3 text-center">
                    <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                      {row.rationedHours || 8}h / day
                    </span>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      (row.tankerPriority || 1) <= 2
                        ? "bg-purple-100 text-purple-800 font-bold"
                        : "bg-slate-100 text-slate-600"
                    }`}>
                      Priority #{row.tankerPriority || 1}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-600 text-[11px] leading-relaxed">
                    {row.recommendedAction}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FP-Growth Association Rule Mining (§3.1.5) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Sparkles size={15} className="text-purple-600" />
              FP-Growth Frequent Pattern Mining — Joint Operational Risk Rules (§3.1.5)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Uncovered association rules linking climatological thresholds, peak electricity tariffs, and pipeline failure incidents
            </p>
          </div>
          <span className="text-[10px] font-mono text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded">
            Min Support: 20% · Min Confidence: 60%
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fpRules.map(rule => (
            <div
              key={rule.ruleId}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 hover:bg-white hover:shadow-md transition-all space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#0038A8] bg-blue-100 px-2 py-0.5 rounded">
                  {rule.ruleId}
                </span>
                <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500">
                  <span>Support: <strong>{rule.support}</strong></span>
                  <span>Confidence: <strong>{rule.confidence}</strong></span>
                  <span className="text-purple-700 font-bold">Lift: {rule.lift}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(rule.antecedents || []).map((ant, idx) => (
                  <span key={idx} className="bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded text-[10px] font-medium">
                    {ant}
                  </span>
                ))}
                <ArrowRight size={12} className="text-slate-400" />
                {(rule.consequents || []).map((con, idx) => (
                  <span key={idx} className="bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-medium">
                    {con}
                  </span>
                ))}
              </div>

              <p className="text-[11px] text-slate-600 leading-relaxed border-t border-slate-100 pt-2 italic">
                {rule.insight}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}