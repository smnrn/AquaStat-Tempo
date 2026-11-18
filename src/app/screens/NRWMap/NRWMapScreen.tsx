import React, { useState, useEffect, useRef, useMemo, type ReactNode } from "react"
import { motion, AnimatePresence } from "motion/react"
import { toast } from "sonner"
import {
  LayoutDashboard, BarChart3, TrendingUp, Droplets, CloudSun, Map,
  Grid3x3, Zap, Bell, Download, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Search, Menu,
  Hexagon, RefreshCw, Eye, EyeOff, AlertTriangle, Info, Clock, User, Lock,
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
  TOP_ACCOUNTS, ALLOC_DIRECTIVES
} from "../../constants/mockData"
import { CustomerClassDrilldownModal } from "../../components/modals/CustomerClassDrilldownModal"
import { ZONE_TELEMETRY } from "../../constants/telemetryData"
import { useWeatherData, calcDemandDelta } from "../../hooks/useWeatherData"

// ── IWA / LWUA STANDARD WATER BALANCE & DMA ACOUSTIC SCHEDULE DATA (§3.6.3) ──
const IWA_WATER_BALANCE_DATA = {
  systemInputVolumeM3: 269094,
  authorisedConsumptionM3: 197868,
  billedAuthorisedM3: 193748,
  billedMeteredM3: 190420,
  billedUnmeteredM3: 3328,
  unbilledAuthorisedM3: 4120,
  unbilledMeteredM3: 1480,
  unbilledUnmeteredM3: 2640,
  waterLossesM3: 71226,
  commercialLossesM3: 18480,
  customerMeterInaccuraciesM3: 9460,
  unauthorizedConsumptionM3: 6820,
  dataHandlingErrorsM3: 2200,
  physicalLossesM3: 52746,
  mainsLeakageM3: 28140,
  storageReservoirLeaksM3: 5120,
  serviceConnectionLeaksM3: 19486,
  revenueWaterM3: 193748,
  nonRevenueWaterM3: 75346,
  nrwPct: 28.0,
  lwuaBenchmarkPct: 20.0,
  monthlyRevenueLossPhp: 1420000
}

const DMA_ACOUSTIC_SWEEP_SCHEDULE = [
  {
    dmaId: "DMA-01",
    zone: "Zone 2",
    pipeType: "Cast Iron & Asbestos Cement",
    pipeAgeYears: 32,
    urgency: "CRITICAL",
    urgencyBadge: "bg-red-100 text-red-800 border-red-200",
    mnfRatio: "2.85x",
    equipment: "Digital Ground Correlator & Listening Rod",
    inspectionTeam: "Field Crew Alpha (Engr. Bando)",
    status: "IN PROGRESS",
    statusBadge: "bg-amber-100 text-amber-800",
    targetRecoveryM3: 2678,
    actionTaken: "Step-down PRV-02 deployed; 3 acoustic anomalies isolated along transmission main"
  },
  {
    dmaId: "DMA-02",
    zone: "Zone 1",
    pipeType: "Ductile Iron & Galvanized Iron",
    pipeAgeYears: 28,
    urgency: "CRITICAL",
    urgencyBadge: "bg-red-100 text-red-800 border-red-200",
    mnfRatio: "2.40x",
    equipment: "Acoustic Loggers (SoundSens)",
    inspectionTeam: "Field Crew Bravo (Tech. Salcedo)",
    status: "SCHEDULED",
    statusBadge: "bg-blue-100 text-blue-800",
    targetRecoveryM3: 2496,
    actionTaken: "Night acoustic logger deployment scheduled 00:00-04:00; commercial gate valve inspection"
  },
  {
    dmaId: "DMA-03",
    zone: "Zone 15",
    pipeType: "HDPE & Cast Iron",
    pipeAgeYears: 30,
    urgency: "HIGH",
    urgencyBadge: "bg-amber-100 text-amber-800 border-amber-200",
    mnfRatio: "2.10x",
    equipment: "Electro-acoustic Leak Detector",
    inspectionTeam: "Field Crew Alpha (Engr. Bando)",
    status: "SCHEDULED",
    statusBadge: "bg-blue-100 text-blue-800",
    targetRecoveryM3: 2132,
    actionTaken: "Minimum night flow pressure testing; secondary branch acoustic sweep"
  },
  {
    dmaId: "DMA-04",
    zone: "Zone 7",
    pipeType: "uPVC & Galvanized Iron",
    pipeAgeYears: 26,
    urgency: "MEDIUM",
    urgencyBadge: "bg-blue-100 text-blue-800 border-blue-200",
    mnfRatio: "1.75x",
    equipment: "Listening Stick & Pressure Gauge",
    inspectionTeam: "Field Crew Charlie (Tech. Borromeo)",
    status: "COMPLETED",
    statusBadge: "bg-emerald-100 text-emerald-800",
    targetRecoveryM3: 1716,
    actionTaken: "Repaired 2 service line saddle bursts; pressure restored to 18.5 psi nominal"
  },
  {
    dmaId: "DMA-05",
    zone: "Zone 3",
    pipeType: "HDPE High-Density Polyethylene",
    pipeAgeYears: 18,
    urgency: "LOW",
    urgencyBadge: "bg-emerald-100 text-emerald-800 border-emerald-200",
    mnfRatio: "1.25x",
    equipment: "Routine Telemetry Monitoring",
    inspectionTeam: "Central SCADA / AMR Telemetry",
    status: "MONITORING",
    statusBadge: "bg-slate-100 text-slate-700",
    targetRecoveryM3: 923,
    actionTaken: "Normal baseline hydraulic operation; no anomalous night flow detected"
  }
]

// ── SCREEN: NRW MAP ────────────────────────────────────────────────────────
export function NRWScreen() {
  const { zones: ZONES, kpi } = useDashboard()
  const [hoveredZone, setHoveredZone] = useState<number | null>(null)
  const [selectedNRWZone, setSelectedNRWZone] = useState<number | null>(null)
  const [mapView, setMapView] = useState<"honeycomb" | "grid">("honeycomb")
  const [pyramidOrder, setPyramidOrder] = useState<"risk" | "numeric">("risk")
  const sortedByNRW = useMemo(() => [...ZONES].sort((a, b) => b.nrw - a.nrw), [ZONES])

  const nrwColor = (nrw: number) => {
    if (nrw >= 20.0) return { bg: "#FEF2F2", border: "#FECACA", text: "#DC2626", fill: "#EF4444" }
    if (nrw >= 15.0) return { bg: "#FFFBEB", border: "#FDE68A", text: "#D97706", fill: "#F59E0B" }
    return                  { bg: "#F0FDF4", border: "#BBF7D0", text: "#16A34A", fill: "#10B981" }
  }

  // ── Honeycomb Hexagonal Cartogram Pyramid Layout (1+2+3+4+5+6 = 21 DMAs) ──
  // Mathematical Property: 21 is triangular number T_6 = (6*7)/2 = 21.
  // Dynamic Percentage-Based Ranking: The zone with the highest NRW% (Zone 2)
  // occupies the apex (row 0), cascading strictly by percentage down to the compliant base.
  const PYRAMID_TIERS = useMemo(() => {
    if (pyramidOrder === "risk") {
      // 6-row Risk Tier Pyramid arranged strictly by NRW percentage descending (1+2+3+4+5+6 = 21 zones)
      // Apex: Zone with highest NRW% (Zone 2 @ 26.8% / 27.0%)
      const sortedIds = sortedByNRW.map(z => z.id)
      return [
        { row: 0, label: "Peak Critical", zones: sortedIds.slice(0, 1) },                  // Apex: #1 Highest NRW (Zone 2)
        { row: 1, label: "Upper Critical", zones: sortedIds.slice(1, 3) },                 // #2 & #3 (Zone 1, Zone 15)
        { row: 2, label: "Critical/High Watch", zones: sortedIds.slice(3, 6) },            // #4-#6 (Zone 20, Zone 7, Zone 17)
        { row: 3, label: "Moderate Warning", zones: sortedIds.slice(6, 10) },              // #7-#10 (Zone 3, Zone 9, Zone 19, Zone 13)
        { row: 4, label: "Transition Watch", zones: sortedIds.slice(10, 15) },             // #11-#15 (Zone 5, Zone 11, Zone 4, Zone 16, Zone 21)
        { row: 5, label: "Healthy Compliant Base", zones: sortedIds.slice(15, 21) }        // #16-#21 Lowest NRW baseline
      ]
    } else {
      // Sequential Numeric Pyramid (Z01 at apex down to Z21 at base)
      const numericIds = [...ZONES].sort((a, b) => a.id - b.id).map(z => z.id)
      return [
        { row: 0, label: "Tier 1", zones: numericIds.slice(0, 1) },
        { row: 1, label: "Tier 2", zones: numericIds.slice(1, 3) },
        { row: 2, label: "Tier 3", zones: numericIds.slice(3, 6) },
        { row: 3, label: "Tier 4", zones: numericIds.slice(6, 10) },
        { row: 4, label: "Tier 5", zones: numericIds.slice(10, 15) },
        { row: 5, label: "Tier 6", zones: numericIds.slice(15, 21) }
      ]
    }
  }, [pyramidOrder, sortedByNRW, ZONES])

  const R_HEX = 41
  const W_HEX = Math.sqrt(3) * R_HEX  // ~71.01px
  const ROW_STEP = 1.5 * R_HEX         // 61.5px
  const SVG_WIDTH = 520
  const START_Y = 54
  const CENTER_X = SVG_WIDTH / 2      // 260px

  const hexNodes = useMemo(() => {
    const list: Array<{ zid: number; cx: number; cy: number; row: number }> = []
    PYRAMID_TIERS.forEach((tier) => {
      const k = tier.zones.length
      const startX = CENTER_X - ((k - 1) * W_HEX) / 2
      const cy = START_Y + tier.row * ROW_STEP
      tier.zones.forEach((zid, ci) => {
        const cx = startX + ci * W_HEX
        list.push({ zid, cx, cy, row: tier.row })
      })
    })
    return list
  }, [PYRAMID_TIERS, W_HEX, ROW_STEP, CENTER_X, START_Y])

  const hexLines = useMemo(() => {
    const lines: Array<{ id: string; x1: number; y1: number; x2: number; y2: number }> = []
    for (let i = 0; i < hexNodes.length; i++) {
      for (let j = i + 1; j < hexNodes.length; j++) {
        const dx = hexNodes[i].cx - hexNodes[j].cx
        const dy = hexNodes[i].cy - hexNodes[j].cy
        const dist = Math.sqrt(dx * dx + dy * dy)
        // Exact adjacent neighbor distance is W_HEX (~71px)
        if (dist < W_HEX + 4) {
          lines.push({
            id: `${hexNodes[i].zid}-${hexNodes[j].zid}`,
            x1: hexNodes[i].cx,
            y1: hexNodes[i].cy,
            x2: hexNodes[j].cx,
            y2: hexNodes[j].cy,
          })
        }
      }
    }
    return lines
  }, [hexNodes, W_HEX])

  const zoneIds = ZONES.map(z => z.id)
  const ZONE_GRID = [
    zoneIds.slice(0, 5),
    zoneIds.slice(5, 10),
    zoneIds.slice(10, 15),
    zoneIds.slice(15, 20),
    zoneIds.slice(20, 25),
  ].filter(r => r.length > 0)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">NRW Hotspot Map — Non-Revenue Water Analysis</h1>
          <p className="text-sm text-slate-500 mt-0.5">Tabaco City {ZONES.length}-Zone Grid · {kpi.latestMonth || "Dec 2025"} · LWUA Benchmark: ≤20%</p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          {[{ label: "Healthy <15.0%", color: "#10B981" }, { label: "Moderate 15.0–19.9%", color: "#F59E0B" }, { label: "Critical ≥20.0%", color: "#EF4444" }].map(l => (
            <span key={l.label} className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm" style={{ background: l.color }} />
              {l.label}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-5">
        {/* Zone Grid Map */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 relative">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-800">
                  {mapView === "honeycomb" ? "Zone Honeycomb Cartogram Pyramid — Tabaco City" : "Zone Choropleth Grid — Tabaco City"}
                </h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#0038A8] border border-blue-200">
                  {mapView === "honeycomb" ? "⬡ Hexagonal Risk Pyramid" : "⊞ Cartesian Matrix"}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {mapView === "honeycomb"
                  ? "Topological 6-tier hierarchical risk pyramid (1+2+3+4+5+6 = 21 DMAs). Peak Zone 02 (highest NRW%) cascades strictly down to compliant base"
                  : "Cartesian 5-column service zone matrix display"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              {/* Order Mode Toggle for Pyramid (Adviser Requested) */}
              {mapView === "honeycomb" && (
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 text-xs shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setPyramidOrder("risk")}
                    className={`px-2 py-1 rounded-md font-semibold text-[11px] flex items-center gap-1 transition-all cursor-pointer ${
                      pyramidOrder === "risk"
                        ? "bg-white text-red-700 shadow-xs border border-red-200"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                    title="Risk Severity Pyramid: Highest NRW% at apex (Zone 02), cascading strictly by percentage"
                  >
                    <span>🔺 Risk Pyramid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPyramidOrder("numeric")}
                    className={`px-2 py-1 rounded-md font-semibold text-[11px] flex items-center gap-1 transition-all cursor-pointer ${
                      pyramidOrder === "numeric"
                        ? "bg-white text-[#0038A8] shadow-xs border border-blue-200"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                    title="Sequential Order: Zone 1 at peak down to Zone 21 at base"
                  >
                    <span>🔢 Numeric Order</span>
                  </button>
                </div>
              )}

              {/* View Mode Toggle (Adviser Requested Honeycomb vs Grid) */}
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 text-xs shadow-2xs">
                <button
                  type="button"
                  onClick={() => setMapView("honeycomb")}
                  className={`px-2.5 py-1 rounded-md font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                    mapView === "honeycomb"
                      ? "bg-white text-[#0038A8] shadow-xs border border-slate-200/60"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                  title="Switch to Hexagonal Honeycomb Cartogram Pyramid"
                >
                  <Hexagon size={12} className={mapView === "honeycomb" ? "text-[#0038A8] fill-[#0038A8]/20" : "text-slate-400"} />
                  <span>Honeycomb</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMapView("grid")}
                  className={`px-2.5 py-1 rounded-md font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                    mapView === "grid"
                      ? "bg-white text-[#0038A8] shadow-xs border border-slate-200/60"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                  title="Switch to Standard Cartesian Grid"
                >
                  <Grid3x3 size={12} className={mapView === "grid" ? "text-[#0038A8]" : "text-slate-400"} />
                  <span>Grid</span>
                </button>
              </div>

              <span className="text-[10px] text-slate-400 font-mono hidden md:inline">
                Avg: {kpi.nrwPct.toFixed(1)}%
              </span>
            </div>
          </div>

          {/* Floating tooltip */}
          <AnimatePresence>
            {hoveredZone !== null && (() => {
              const z = ZONES.find(z => z.id === hoveredZone)!
              const c = nrwColor(z.nrw)
              const nrwLoss = Math.round(z.consumption * z.nrw / (100 - z.nrw))
              return (
                <motion.div
                  key={hoveredZone}
                  initial={{ opacity: 0, y: -4, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="absolute top-16 right-4 w-52 bg-white/95 backdrop-blur border border-slate-200 rounded-xl p-3.5 shadow-xl z-50 pointer-events-none"
                >
                  <div className="flex items-center gap-2 mb-2.5 pb-2 border-b border-slate-100">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: c.fill }} />
                    <p className="text-xs font-bold text-slate-900">{z.name}</p>
                  </div>
                  <div className="space-y-1.5 text-[11px]">
                    {[
                      { label: "NRW Rate",    val: `${z.nrw}%`,                           hi: z.nrw >= 20.0 },
                      { label: "Volume",      val: `${(z.consumption/1000).toFixed(1)}k m³`, hi: false },
                      { label: "NRW Loss",    val: `${(nrwLoss/1000).toFixed(1)}k m³`,    hi: true  },
                      { label: "Accounts",    val: z.accounts.toLocaleString(),            hi: false },
                      { label: "Population",  val: z.population.toLocaleString(),          hi: false },
                    ].map(r => (
                      <div key={r.label} className="flex items-center justify-between">
                        <span className="text-slate-500">{r.label}</span>
                        <span className={`font-mono font-semibold ${r.hi ? (z.nrw >= 20.0 ? "text-red-500" : "text-amber-500") : "text-slate-800"}`}>{r.val}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )
            })()}
          </AnimatePresence>

          {/* Map Display: Honeycomb Cartogram Pyramid vs Classic Grid */}
          {mapView === "honeycomb" ? (
            <div className="relative py-1 flex flex-col items-center justify-center">
              <svg
                viewBox="0 0 520 430"
                className="w-full h-auto max-w-[520px] select-none overflow-hidden"
              >
                <defs>
                  <filter id="hexHoverGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow dx="0" dy="4" stdDeviation="5" floodOpacity="0.16" />
                  </filter>
                  <filter id="hexActiveGlow" x="-40%" y="-40%" width="180%" height="180%">
                    <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#0038A8" floodOpacity="0.45" />
                  </filter>
                </defs>

                {/* Sub-network hydraulic pipeline connections */}
                <g className="pipeline-adjacency-lines opacity-35">
                  {hexLines.map(line => (
                    <line
                      key={line.id}
                      x1={line.x1}
                      y1={line.y1}
                      x2={line.x2}
                      y2={line.y2}
                      stroke="#94A3B8"
                      strokeWidth="1.6"
                      strokeDasharray="3 3"
                    />
                  ))}
                </g>

                {/* Honeycomb Cells */}
                {hexNodes.map(node => {
                  const z = ZONES.find(item => item.id === node.zid) || {
                    id: node.zid,
                    name: `Zone ${node.zid}`,
                    nrw: 15.0,
                    consumption: 0,
                    accounts: 0,
                    population: 0,
                    status: "normal" as const,
                    trend: []
                  }
                  const c = nrwColor(z.nrw)
                  const isSelected = selectedNRWZone === node.zid
                  const isHovered = hoveredZone === node.zid
                  const rCell = isSelected || isHovered ? 40.5 : 38.5
                  const hw = (Math.sqrt(3) * rCell / 2).toFixed(2)
                  const hh = (rCell / 2).toFixed(2)
                  const cx = node.cx
                  const cy = node.cy

                  const points = `${cx},${(cy - rCell).toFixed(1)} ${(cx + parseFloat(hw)).toFixed(1)},${(cy - parseFloat(hh)).toFixed(1)} ${(cx + parseFloat(hw)).toFixed(1)},${(cy + parseFloat(hh)).toFixed(1)} ${cx},${(cy + rCell).toFixed(1)} ${(cx - parseFloat(hw)).toFixed(1)},${(cy + parseFloat(hh)).toFixed(1)} ${(cx - parseFloat(hw)).toFixed(1)},${(cy - parseFloat(hh)).toFixed(1)}`

                  return (
                    <g
                      key={node.zid}
                      onClick={() => setSelectedNRWZone(prev => prev === node.zid ? null : node.zid)}
                      onMouseEnter={() => setHoveredZone(node.zid)}
                      onMouseLeave={() => setHoveredZone(null)}
                      className="cursor-pointer transition-all duration-150"
                      filter={isSelected ? "url(#hexActiveGlow)" : isHovered ? "url(#hexHoverGlow)" : undefined}
                    >
                      {/* Hexagon Body */}
                      <polygon
                        points={points}
                        fill={isSelected ? "#EFF6FF" : isHovered ? "#F8FAFC" : c.bg}
                        stroke={isSelected ? "#0038A8" : isHovered ? c.fill : c.border}
                        strokeWidth={isSelected ? 3.5 : isHovered ? 2.6 : 1.8}
                        strokeLinejoin="round"
                        className="transition-colors duration-150"
                      />

                      {/* Zone ID label */}
                      <text
                        x={cx}
                        y={cy - 11}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="bold"
                        fill={isSelected ? "#0038A8" : "#475569"}
                        className="pointer-events-none select-none font-sans"
                      >
                        Z{String(node.zid).padStart(2, "0")}
                      </text>

                      {/* NRW Value */}
                      <text
                        x={cx}
                        y={cy + 7}
                        textAnchor="middle"
                        fontSize="14.5"
                        fontWeight="bold"
                        fill={c.text}
                        className="pointer-events-none select-none font-mono tracking-tight"
                      >
                        {z.nrw}%
                      </text>

                      {/* Sub-label DMA */}
                      <text
                        x={cx}
                        y={cy + 21}
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="600"
                        fill="#94A3B8"
                        className="pointer-events-none select-none font-mono"
                      >
                        DMA {String(node.zid).padStart(2, "0")}
                      </text>

                      {/* Critical Pulsing Beacon for NRW >= 20% (Pure SVG animation, strictly localized) */}
                      {z.nrw >= 20.0 && (
                        <g className="pointer-events-none">
                          <circle
                            cx={cx + 19}
                            cy={cy - 15}
                            r="4"
                            fill="#EF4444"
                            opacity="0.75"
                          >
                            <animate attributeName="r" values="3.5;7.5;3.5" dur="2s" repeatCount="indefinite" />
                            <animate attributeName="opacity" values="0.8;0.1;0.8" dur="2s" repeatCount="indefinite" />
                          </circle>
                          <circle
                            cx={cx + 19}
                            cy={cy - 15}
                            r="3.2"
                            fill="#EF4444"
                            stroke="#FFFFFF"
                            strokeWidth="1.2"
                          />
                        </g>
                      )}
                    </g>
                  )
                })}
              </svg>

              <div className="mt-3 flex flex-col sm:flex-row items-center justify-between w-full text-[11px] text-slate-400 border-t border-slate-100 pt-2 px-1 gap-1">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500/80"></span>
                  Topological Network ({hexLines.length} Adjacency Vectors)
                </span>
                <span className="font-medium text-slate-500">
                  {pyramidOrder === "risk"
                    ? "🔺 Risk Apex: Peak Zone 02 crowned at upper peak · Ranked strictly by NRW %"
                    : "🔢 Sequential Order: Zone 1 at peak down to Zone 21 at base"}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {ZONE_GRID.map((row, ri) => (
                <div key={ri} className="grid grid-cols-5 gap-2">
                  {row.map(zid => {
                    const z = ZONES.find(z => z.id === zid)!
                    const c = nrwColor(z.nrw)
                    return (
                      <motion.div key={zid}
                        whileHover={{ scale: 1.04, zIndex: 10 }}
                        onHoverStart={() => setHoveredZone(zid)}
                        onHoverEnd={() => setHoveredZone(null)}
                        onClick={() => setSelectedNRWZone(prev => prev === zid ? null : zid)}
                        className="relative cursor-pointer rounded-xl p-3 border-2 transition-all"
                        style={{
                          background: c.bg,
                          borderColor: selectedNRWZone === zid ? c.fill : hoveredZone === zid ? c.fill : c.border,
                          boxShadow: selectedNRWZone === zid ? `0 0 0 2px ${c.fill}33` : undefined,
                        }}
                      >
                        <p className="text-[10px] font-bold text-slate-600">Z{String(zid).padStart(2,"0")}</p>
                        <p className="text-lg font-bold font-mono mt-0.5" style={{ color: c.text }}>{z.nrw}%</p>
                        <p className="text-[9px] text-slate-400 font-mono mt-0.5">{z.name}</p>
                        {z.nrw >= 20.0 && (
                          <motion.span animate={{ scale: [1, 1.04, 1] }} transition={{ duration: 2, repeat: Infinity }}
                            className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500" />
                        )}
                      </motion.div>
                    )
                  })}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Zone Rankings */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-800">Zone NRW Ranking</h3>
          </div>
          <div className="divide-y divide-slate-100 max-h-[440px] overflow-y-auto">
            {sortedByNRW.map((z, i) => {
              const c = nrwColor(z.nrw)
              const isSelected = selectedNRWZone === z.id
              return (
                <div
                  key={z.id}
                  onClick={() => setSelectedNRWZone(prev => prev === z.id ? null : z.id)}
                  className={`px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                    isSelected ? "bg-blue-50/70 ring-1 ring-[#0038A8]/30" : ""
                  }`}
                >
                  <span className="text-xs font-bold text-slate-400 w-5 flex-shrink-0">#{i+1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-xs font-semibold text-slate-800">{z.name}</p>
                      <span className="font-mono text-xs font-bold" style={{ color: c.text }}>{z.nrw}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${Math.min((z.nrw / 35) * 100, 100)}%`, background: c.fill }} />
                    </div>
                  </div>
                  <MiniSparkline data={z.trend} color={c.fill} />
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Discrepancy Chart */}
      <ChartCard title="Total Production vs. Billed Consumption by Service Zone">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={ZONES.map(z => ({
            zone: `Z${z.id}`,
            production: Math.round(z.consumption / (1 - z.nrw / 100)),
            billed: z.consumption,
          }))} margin={{ left: 4, right: 8, top: 4, bottom: 4 }}>
            <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
            <XAxis key="xaxis" dataKey="zone" tick={{ fontSize: 9, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
            <YAxis key="yaxis" tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
            <RTooltip key="tooltip" content={(p: any) => <ChartTip {...p} fmt={v => `${v.toLocaleString()} m³`} />} />
            <Legend key="legend" wrapperStyle={{ fontSize: 11 }} />
            <Bar key="bar-production" dataKey="production" name="Production m³" fill="#0038A8" radius={[3, 3, 0, 0]} maxBarSize={22} opacity={0.8} />
            <Bar key="bar-billed" dataKey="billed"     name="Billed m³"     fill="#10B981" radius={[3, 3, 0, 0]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* ── IWA / LWUA STANDARD INTERNATIONAL WATER BALANCE AUDIT (§3.6.3) ── */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Scale size={16} className="text-[#0038A8]" />
              <h3 className="text-sm font-bold text-slate-800">
                International Water Association (IWA) &amp; LWUA Standard Water Balance Audit
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Standardized physical vs. apparent water loss accounting framework for Tabaco City Water District (§1.3.1, §3.6.3)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono font-semibold bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-full">
              Current NRW: {IWA_WATER_BALANCE_DATA.nrwPct.toFixed(1)}% (LWUA Benchmark: ≤{IWA_WATER_BALANCE_DATA.lwuaBenchmarkPct.toFixed(1)}%)
            </span>
            <span className="text-[10px] font-mono font-semibold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
              Monthly Value Lost: ₱{(IWA_WATER_BALANCE_DATA.monthlyRevenueLossPhp / 1_000_000).toFixed(2)}M
            </span>
          </div>
        </div>

        {/* IWA Multi-Level Hierarchy Visual Diagram */}
        <div className="p-5 overflow-x-auto bg-slate-50/40">
          <div className="min-w-[760px] space-y-3">
            {/* Level 1: System Input Volume */}
            <div className="bg-[#0038A8] text-white p-3 rounded-xl flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2">
                <Droplets size={16} className="text-blue-200" />
                <span className="text-xs font-bold uppercase tracking-wider">System Input Volume (SIV)</span>
              </div>
              <div className="text-right font-mono">
                <span className="text-sm font-bold">{IWA_WATER_BALANCE_DATA.systemInputVolumeM3.toLocaleString()} m³</span>
                <span className="text-[10px] text-blue-200 ml-2">(100.0%)</span>
              </div>
            </div>

            {/* Level 2: Authorised Consumption vs Water Losses */}
            <div className="grid grid-cols-12 gap-3">
              {/* Authorised Consumption (Col 1-7) */}
              <div className="col-span-7 bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between border-b border-emerald-200/80 pb-2">
                  <span className="text-xs font-bold text-emerald-900">Authorised Consumption</span>
                  <span className="font-mono text-xs font-bold text-emerald-800">
                    {IWA_WATER_BALANCE_DATA.authorisedConsumptionM3.toLocaleString()} m³ (73.5%)
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {/* Billed Authorised Consumption (Revenue Water) */}
                  <div className="bg-white p-2.5 rounded-lg border border-emerald-200/80 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between text-emerald-900 font-bold">
                      <span>Billed Authorised</span>
                      <span className="font-mono">{IWA_WATER_BALANCE_DATA.billedAuthorisedM3.toLocaleString()} m³</span>
                    </div>
                    <span className="inline-block text-[9px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded">
                      Revenue Water (₱5.18M/mo)
                    </span>
                    <div className="text-[10px] text-slate-500 pt-1 space-y-0.5 border-t border-slate-100">
                      <div className="flex justify-between">
                        <span>• Billed Metered:</span>
                        <span className="font-mono">{IWA_WATER_BALANCE_DATA.billedMeteredM3.toLocaleString()} m³</span>
                      </div>
                      <div className="flex justify-between">
                        <span>• Billed Unmetered:</span>
                        <span className="font-mono">{IWA_WATER_BALANCE_DATA.billedUnmeteredM3.toLocaleString()} m³</span>
                      </div>
                    </div>
                  </div>

                  {/* Unbilled Authorised Consumption */}
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200/80 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between text-slate-800 font-bold">
                      <span>Unbilled Authorised</span>
                      <span className="font-mono text-slate-700">{IWA_WATER_BALANCE_DATA.unbilledAuthorisedM3.toLocaleString()} m³</span>
                    </div>
                    <span className="inline-block text-[9px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded">
                      Part of Non-Revenue Water
                    </span>
                    <div className="text-[10px] text-slate-500 pt-1 space-y-0.5 border-t border-slate-100">
                      <div className="flex justify-between">
                        <span>• Unbilled Metered (Offices):</span>
                        <span className="font-mono">{IWA_WATER_BALANCE_DATA.unbilledMeteredM3.toLocaleString()} m³</span>
                      </div>
                      <div className="flex justify-between">
                        <span>• Firefighting &amp; Flushing:</span>
                        <span className="font-mono">{IWA_WATER_BALANCE_DATA.unbilledUnmeteredM3.toLocaleString()} m³</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Water Losses (Col 8-12) */}
              <div className="col-span-5 bg-red-50 border border-red-200 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between border-b border-red-200/80 pb-2">
                  <span className="text-xs font-bold text-red-900">Water Losses (NRW Core)</span>
                  <span className="font-mono text-xs font-bold text-red-700">
                    {IWA_WATER_BALANCE_DATA.waterLossesM3.toLocaleString()} m³ (26.5%)
                  </span>
                </div>

                <div className="space-y-2 text-[11px]">
                  {/* Commercial / Apparent Losses */}
                  <div className="bg-white p-2.5 rounded-lg border border-amber-200 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between text-amber-900 font-bold">
                      <span>Apparent / Commercial Losses</span>
                      <span className="font-mono">{IWA_WATER_BALANCE_DATA.commercialLossesM3.toLocaleString()} m³</span>
                    </div>
                    <div className="text-[10px] text-slate-500 pt-1 space-y-0.5 border-t border-slate-100">
                      <div className="flex justify-between">
                        <span>• Meter Under-registration:</span>
                        <span className="font-mono font-medium text-amber-700">{IWA_WATER_BALANCE_DATA.customerMeterInaccuraciesM3.toLocaleString()} m³</span>
                      </div>
                      <div className="flex justify-between">
                        <span>• Unauthorized Taps / Bypasses:</span>
                        <span className="font-mono font-medium text-amber-700">{IWA_WATER_BALANCE_DATA.unauthorizedConsumptionM3.toLocaleString()} m³</span>
                      </div>
                      <div className="flex justify-between">
                        <span>• Data Handling Clerical Errors:</span>
                        <span className="font-mono text-slate-600">{IWA_WATER_BALANCE_DATA.dataHandlingErrorsM3.toLocaleString()} m³</span>
                      </div>
                    </div>
                  </div>

                  {/* Real / Physical Losses */}
                  <div className="bg-white p-2.5 rounded-lg border border-red-200 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between text-red-900 font-bold">
                      <span>Real / Physical Losses</span>
                      <span className="font-mono">{IWA_WATER_BALANCE_DATA.physicalLossesM3.toLocaleString()} m³</span>
                    </div>
                    <div className="text-[10px] text-slate-500 pt-1 space-y-0.5 border-t border-slate-100">
                      <div className="flex justify-between">
                        <span>• Mains Transmission Bursts:</span>
                        <span className="font-mono font-medium text-red-700">{IWA_WATER_BALANCE_DATA.mainsLeakageM3.toLocaleString()} m³</span>
                      </div>
                      <div className="flex justify-between">
                        <span>• Service Connection Weeps:</span>
                        <span className="font-mono font-medium text-red-700">{IWA_WATER_BALANCE_DATA.serviceConnectionLeaksM3.toLocaleString()} m³</span>
                      </div>
                      <div className="flex justify-between">
                        <span>• Reservoir Overflows:</span>
                        <span className="font-mono text-slate-600">{IWA_WATER_BALANCE_DATA.storageReservoirLeaksM3.toLocaleString()} m³</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Reconciliation Footer Bar */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
              <div className="bg-emerald-100/70 border border-emerald-300/80 rounded-lg p-2.5 flex items-center justify-between">
                <span className="font-bold text-emerald-950">Billed Revenue Water:</span>
                <span className="font-mono font-bold text-emerald-900">{IWA_WATER_BALANCE_DATA.revenueWaterM3.toLocaleString()} m³ (72.0%)</span>
              </div>
              <div className="bg-red-100/70 border border-red-300/80 rounded-lg p-2.5 flex items-center justify-between">
                <span className="font-bold text-red-950">Total Non-Revenue Water (NRW):</span>
                <span className="font-mono font-bold text-red-900">{IWA_WATER_BALANCE_DATA.nonRevenueWaterM3.toLocaleString()} m³ (28.0% of SIV)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── DISTRICT METERED AREA (DMA) ACOUSTIC LEAK DETECTION SCHEDULE ── */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-[#0038A8]" />
              <h3 className="text-sm font-bold text-slate-800">
                District Metered Area (DMA) Acoustic Leak Sweep Schedule
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Active acoustic listening, ground correlators, and night minimum night flow (MNF) deployment plan
            </p>
          </div>
          <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
            Active DMAs: 5 Sectors Monitored
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider text-[10px] border-b border-slate-200">
                <th className="px-4 py-2.5 text-left">Sector / DMA</th>
                <th className="px-4 py-2.5 text-left">Service Zone</th>
                <th className="px-3 py-2.5 text-left">Pipe Material &amp; Age</th>
                <th className="px-3 py-2.5 text-center">MNF Ratio</th>
                <th className="px-3 py-2.5 text-center">Urgency</th>
                <th className="px-3 py-2.5 text-center">Status</th>
                <th className="px-3 py-2.5 text-right">Target Recovery</th>
                <th className="px-4 py-2.5 text-left">Field Action Taken</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {DMA_ACOUSTIC_SWEEP_SCHEDULE.map(dma => (
                <tr key={dma.dmaId} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-[#0038A8] whitespace-nowrap">
                    {dma.dmaId}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-800 whitespace-nowrap">
                    {dma.zone}
                  </td>
                  <td className="px-3 py-3 text-slate-600">
                    <div>{dma.pipeType}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{dma.pipeAgeYears} yrs in service</div>
                  </td>
                  <td className="px-3 py-3 text-center font-mono font-bold text-slate-700">
                    {dma.mnfRatio}
                  </td>
                  <td className="px-3 py-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${dma.urgencyBadge}`}>
                      {dma.urgency}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${dma.statusBadge}`}>
                      {dma.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right font-mono font-bold text-emerald-600 whitespace-nowrap">
                    +{dma.targetRecoveryM3.toLocaleString()} m³/mo
                  </td>
                  <td className="px-4 py-3 text-slate-600 text-[11px] leading-relaxed">
                    <div>{dma.actionTaken}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 italic">
                      Equip: {dma.equipment} · {dma.inspectionTeam}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Zone Detail Slide-Over Drawer */}
      <AnimatePresence>
        {selectedNRWZone !== null && (() => {
          const z = ZONES.find(z => z.id === selectedNRWZone)
          if (!z) return null
          const c = nrwColor(z.nrw)
          const nrwLoss = Math.round(z.consumption * z.nrw / (100 - z.nrw))
          const tel = ZONE_TELEMETRY.find(t => t.zoneId === z.id)
          return (
            <motion.div
              key={selectedNRWZone}
              initial={{ x: 340, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 340, opacity: 0 }}
              transition={{ type: "spring", stiffness: 280, damping: 28 }}
              className="fixed right-0 bottom-0 w-84 bg-white border-l border-slate-200 shadow-2xl z-40 overflow-y-auto"
              style={{ top: "3.5rem" }}
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <div>
                  <p className="text-sm font-bold text-slate-900">{z.name}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    DMA {String(z.id).padStart(2, "0")} · {z.accounts.toLocaleString()} active connections · Pop. {z.population.toLocaleString()}
                  </p>
                </div>
                <button onClick={() => setSelectedNRWZone(null)}
                  className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 w-7 h-7 rounded-lg flex items-center justify-center text-base transition-colors cursor-pointer">
                  ×
                </button>
              </div>
              <div className="p-5 space-y-5">
                <div className="rounded-xl p-4 text-center border" style={{ background: c.bg, borderColor: c.border }}>
                  <p className="text-4xl font-bold font-mono leading-none" style={{ color: c.text }}>{z.nrw}%</p>
                  <p className="text-[11px] mt-1.5 mb-2 font-medium" style={{ color: c.text }}>NRW Rate · LWUA Target ≤20.0%</p>
                  <StatusBadge status={z.status} nrw={z.nrw} />
                </div>
                <div className="space-y-2">
                  {[
                    { label: "Active Connections", value: `${z.accounts.toLocaleString()} accounts`, hi: false },
                    { label: "Service Population", value: `${z.population.toLocaleString()} residents`, hi: false },
                    {
                      label: "Live RTU Telemetry",
                      value: `${tel?.status === "LIVE" ? "Live RTU" : tel?.status === "IMPUTED" ? "Kalman Imputed" : "Offline Fallback"} (${tel?.confidence ?? 95}%)`,
                      hi: tel?.status === "OFFLINE"
                    },
                    { label: "Billed Volume",  value: `${z.consumption.toLocaleString()} m³`, hi: false },
                    { label: "NRW Loss Vol.",   value: `${nrwLoss.toLocaleString()} m³`,       hi: z.nrw >= 20.0 },
                    { label: "Est. Revenue Loss", value: `₱${Math.round(nrwLoss * 24).toLocaleString()}/mo`, hi: z.nrw >= 20.0 },
                  ].map(r => (
                    <div key={r.label} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                      <span className="text-xs text-slate-500">{r.label}</span>
                      <span className={`font-mono text-xs font-bold ${r.hi ? "text-red-500" : "text-slate-800"}`}>{r.value}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">6-Month Consumption Trend</p>
                  <ResponsiveContainer width="100%" height={140}>
                    <AreaChart data={z.trend.map((v, i) => ({ month: ["Apr","May","Jun","Jul","Aug","Sep"][i], v }))}>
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
          )
        })()}
      </AnimatePresence>
    </div>
  )
}