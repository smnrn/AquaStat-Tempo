import React, { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { motion, AnimatePresence } from "motion/react"
import { toast } from "sonner"
import {
  Search, RefreshCw, Radio, X, Sparkles, Sliders, Bot, Map as MapIcon
} from "lucide-react"
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer
} from "recharts"
import { useDashboard } from "../../context/DashboardContext"
import {
  ChartTip, StatusBadge, MiniSparkline, nrwColor
} from "../../components/common/CommonUI"
import { TelemetryDiagnosticModal } from "../../components/modals/TelemetryDiagnosticModal"
import { ZONE_TELEMETRY, TELEMETRY_SUMMARY } from "../../constants/telemetryData"
import { InteractiveDistributionMap } from "../../components/map/InteractiveDistributionMap"
import { ZONE_SUBDIVISION_BY_ID } from "../../constants/distributionMapData"

const TRAILING_6_MONTHS = ["Jul '25", "Aug '25", "Sep '25", "Oct '25", "Nov '25", "Dec '25"]

export function ZonesScreen({
  initialZoneId,
  onClearInitialZone,
}: {
  initialZoneId?: number | null
  onClearInitialZone?: () => void
}) {
  const { zones: ZONES, kpi, prescriptive } = useDashboard()
  const [selectedZone, setSelectedZone] = useState<(typeof ZONES)[0] | null>(null)
  const [filterQuery, setFilterQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "critical" | "elevated" | "optimal">("all")
  const [isTelemetryModalOpen, setIsTelemetryModalOpen] = useState(false)
  const [showDistributionMap, setShowDistributionMap] = useState(true)

  // Per-zone FAVAD PRV pressure step-down simulation (% nocturnal pressure reduction)
  const [prvReductionPct, setPrvReductionPct] = useState<number>(20)

  // Per-zone live Gemini AI diagnostic cache
  const [zoneAiLoading, setZoneAiLoading] = useState(false)
  const [zoneAiInsights, setZoneAiInsights] = useState<Record<number, { answer: string; provider: string }>>({})

  useEffect(() => {
    if (initialZoneId) {
      const found = ZONES.find(z => z.id === initialZoneId)
      if (found) {
        setSelectedZone(found)
        onClearInitialZone?.()
      }
    }
  }, [initialZoneId, ZONES, onClearInitialZone])

  const avgTariff =
    kpi.totalRevenue && kpi.totalConsumption ? kpi.totalRevenue / kpi.totalConsumption : 33.18

  const filteredZones = ZONES.filter(z => {
    if (statusFilter === "critical" && z.nrw < 20.0) return false
    if (statusFilter === "elevated" && (z.nrw < 15.0 || z.nrw >= 20.0)) return false
    if (statusFilter === "optimal" && z.nrw >= 15.0) return false

    if (filterQuery.trim() === "") return true
    const q = filterQuery.toLowerCase()
    const sub = ZONE_SUBDIVISION_BY_ID[z.id]
    return (
      z.name.toLowerCase().includes(q) ||
      `zone ${z.id}`.toLowerCase().includes(q) ||
      `dma ${String(z.id).padStart(2, "0")}`.toLowerCase().includes(q) ||
      `z${z.id}`.toLowerCase().includes(q) ||
      (sub?.barangays.toLowerCase().includes(q) ?? false) ||
      (sub?.sectorLabel.toLowerCase().includes(q) ?? false)
    )
  })

  const runZoneAiDiagnosis = async (z: (typeof ZONES)[0], nrwLossM3: number) => {
    if (zoneAiLoading) return
    const padId = String(z.id).padStart(2, "0")
    const mcdaRow = prescriptive?.mcdaPrioritization?.find(
      m => m.zone.toLowerCase() === z.name.toLowerCase()
    )
    const prompt = `Diagnose ${z.name} (DMA ${padId}): monthly billed volume is ${z.consumption.toLocaleString()} m³ across ${z.accounts.toLocaleString()} accounts, NRW is ${z.nrw}% (estimated physical loss ${nrwLossM3.toLocaleString()} m³/mo, ₱${Math.round(nrwLossM3 * avgTariff).toLocaleString()}/mo revenue loss)${mcdaRow ? `, TOPSIS score ${mcdaRow.topsisScore} (Rank #${mcdaRow.rank}, pipe age ${mcdaRow.pipeAgeYears} yrs)` : ""}. Give root cause and 2 specific engineering interventions.`

    try {
      setZoneAiLoading(true)
      const res = await fetch("/api/v1/intelligence/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: prompt }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      if (json.success && json.data?.answer) {
        setZoneAiInsights(prev => ({
          ...prev,
          [z.id]: {
            answer: json.data.answer,
            provider: json.data.provider || "Google Gemini Flash",
          },
        }))
      } else {
        throw new Error("Empty diagnosis")
      }
    } catch {
      toast.error("Could not fetch Gemini DMA diagnosis right now.")
    } finally {
      setZoneAiLoading(false)
    }
  }

  const critCount = ZONES.filter(z => z.nrw >= 20.0).length
  const elevCount = ZONES.filter(z => z.nrw >= 15.0 && z.nrw < 20.0).length
  const optCount = ZONES.filter(z => z.nrw < 15.0).length

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Service Zone Analysis</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Granular consumption profiling · {ZONES.length} service zones · {kpi.latestMonth || "Dec 2025"}
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
          <button
            type="button"
            onClick={() => setShowDistributionMap(v => !v)}
            className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors cursor-pointer shadow-2xs whitespace-nowrap ${
              showDistributionMap
                ? "bg-[#0038A8] text-white border-[#0038A8]"
                : "bg-white text-slate-700 hover:bg-slate-50 border-slate-200"
            }`}
            title="Show or hide the interactive subdivided TCWD As-Built Distribution Map"
          >
            <MapIcon size={13} />
            <span>{showDistributionMap ? "Hide Distribution Map" : "Show Distribution Map"}</span>
          </button>
          <button
            onClick={() => setIsTelemetryModalOpen(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
            title="View hardware telemetry diagnostics, packet drop rates, and sensor gap timeline"
          >
            <Radio size={13} className="text-emerald-600 animate-pulse" />
            <span>Telemetry ({TELEMETRY_SUMMARY.overallConfidence}%)</span>
          </button>
          <div className="relative max-w-xs w-full sm:w-60">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filterQuery}
              onChange={e => setFilterQuery(e.target.value)}
              placeholder="Search zone or barangay..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#0038A8] focus:ring-2 focus:ring-[#0038A8]/10 transition-all shadow-2xs"
            />
          </div>
        </div>
      </div>

      {/* Interactive Subdivided TCWD Distribution Map */}
      {showDistributionMap && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Interactive TCWD Distribution Network — 21 Subdivided DMA Portions
                </h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#0038A8] border border-blue-200">
                  As-Built GIS Overlay
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any subdivided portion on the map (e.g., Z01 Quinale, Z02 Panal, Z21 San Antonio) to open its full operational details, FAVAD PRV simulator, and AI diagnostics.
              </p>
            </div>
          </div>
          <InteractiveDistributionMap
            zones={ZONES}
            selectedZoneId={selectedZone?.id ?? null}
            onSelectZone={zid => {
              if (zid === null) {
                setSelectedZone(null)
              } else {
                const found = ZONES.find(item => item.id === zid) || null
                setSelectedZone(found)
              }
            }}
            avgTariffPhp={avgTariff}
          />
        </div>
      )}

      {/* Quick Intelligence Filter Pills */}
      <div className="flex items-center gap-2 flex-wrap">
        {[
          { id: "all", label: `All DMAs (${ZONES.length})` },
          { id: "critical", label: `Critical ≥20% (${critCount})` },
          { id: "elevated", label: `Elevated 15–20% (${elevCount})` },
          { id: "optimal", label: `Optimal <15% (${optCount})` },
        ].map(tab => {
          const active = statusFilter === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                active
                  ? "bg-[#0038A8] text-white border-[#0038A8] shadow-2xs"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {filteredZones.map(z => {
          const telemetry = ZONE_TELEMETRY.find(t => t.zoneId === z.id)
          return (
            <motion.div
              key={z.id}
              whileHover={{ y: -3, boxShadow: "0 8px 20px -4px rgba(0,0,0,0.10)" }}
              transition={{ duration: 0.18 }}
              onClick={() => setSelectedZone(prev => (prev?.id === z.id ? null : z))}
              className={`bg-white rounded-xl border p-4 cursor-pointer transition-all ${
                selectedZone?.id === z.id
                  ? "border-[#0038A8] ring-2 ring-[#0038A8]/20 shadow-md"
                  : "border-slate-200 shadow-sm hover:border-[#0038A8]/30"
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="min-w-0 pr-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                    DMA {String(z.id).padStart(2, "0")}
                  </span>
                  <p className="text-sm font-bold text-slate-900 mt-0.5 leading-tight">{z.name}</p>
                  {ZONE_SUBDIVISION_BY_ID[z.id] && (
                    <p className="text-[10px] font-medium text-[#0038A8] truncate mt-0.5">
                      {ZONE_SUBDIVISION_BY_ID[z.id].barangays}
                    </p>
                  )}
                </div>
                <StatusBadge status={z.status} nrw={z.nrw} />
              </div>
              <p className="text-lg font-bold font-mono text-slate-900">
                {(z.consumption / 1000).toFixed(1)}k{" "}
                <span className="text-xs font-normal text-slate-400">m³</span>
              </p>
              <div className="mt-2 flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-slate-500">{z.accounts.toLocaleString()} accounts</p>
                  <p className="text-[10px] text-slate-400">
                    NRW:{" "}
                    <span
                      className={
                        z.nrw >= 20.0
                          ? "text-red-500 font-semibold"
                          : z.nrw >= 15.0
                            ? "text-amber-500"
                            : "text-emerald-500"
                      }
                    >
                      {z.nrw}%
                    </span>
                  </p>
                </div>
                <MiniSparkline
                  data={z.trend}
                  color={z.nrw >= 20.0 ? "#EF4444" : z.nrw >= 15.0 ? "#F59E0B" : "#10B981"}
                />
              </div>
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                <span className="flex items-center gap-1 text-slate-500 font-mono">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      telemetry?.status === "LIVE"
                        ? "bg-emerald-500"
                        : telemetry?.status === "IMPUTED"
                          ? "bg-amber-400 animate-pulse"
                          : "bg-red-500"
                    }`}
                  />
                  {telemetry?.status === "LIVE"
                    ? "Live RTU"
                    : telemetry?.status === "IMPUTED"
                      ? "Kalman Imputed"
                      : "Offline Fallback"}
                </span>
                <span className="font-mono text-slate-400">{telemetry?.confidence}%</span>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Zone Detail Slide-Over Drawer — rendered via portal to escape overflow-hidden ancestors */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {selectedZone &&
              (() => {
                const z = selectedZone
                const c = nrwColor(z.nrw)
                const nrwLoss = Math.round((z.consumption * z.nrw) / Math.max(1, 100 - z.nrw))
                const producedVol = z.consumption + nrwLoss
                const tel = ZONE_TELEMETRY.find(t => t.zoneId === z.id)
                const mcdaRow = prescriptive?.mcdaPrioritization?.find(
                  m => m.zone.toLowerCase() === z.name.toLowerCase()
                )

                // FAVAD hydraulic leakage pressure-exponent model (N1 = 1.15 for mixed AC/PVC mains)
                // Effective daily leakage reduction from nocturnal + off-peak PRV modulation (~65% physical leakage share)
                const favadFactor = 1 - Math.pow(1 - prvReductionPct / 100, 1.15)
                const recoveredM3 = Math.round(nrwLoss * 0.68 * favadFactor)
                const newLossM3 = Math.max(0, nrwLoss - recoveredM3)
                const simulatedNrwPct =
                  producedVol > 0 ? Number(((newLossM3 / (z.consumption + newLossM3)) * 100).toFixed(1)) : z.nrw
                const monthlyPesoSaved = Math.round(recoveredM3 * avgTariff)

                const trendArr = z.trend ?? []
                const trendMomentumPct =
                  trendArr.length >= 2 && trendArr[0] > 0
                    ? Number((((trendArr[trendArr.length - 1] - trendArr[0]) / trendArr[0]) * 100).toFixed(1))
                    : 0

                const aiInsight = zoneAiInsights[z.id]

                return (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setSelectedZone(null)}
                      className="fixed inset-0 bg-slate-900/15 backdrop-blur-[1px] z-40 transition-opacity"
                    />
                    <motion.div
                      key={z.id}
                      initial={{ x: 400, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: 400, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 28 }}
                      className="fixed right-0 bottom-0 w-full sm:w-[410px] bg-white border-l border-slate-200 shadow-2xl z-50 overflow-y-auto flex flex-col"
                      style={{ top: "3.5rem" }}
                    >
                      {/* Header */}
                      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur z-10">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                              DMA {String(z.id).padStart(2, "0")}
                            </span>
                            <StatusBadge status={z.status} nrw={z.nrw} />
                            {mcdaRow && (
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                                TOPSIS #{mcdaRow.rank} ({mcdaRow.topsisScore.toFixed(3)})
                              </span>
                            )}
                          </div>
                          <h2 className="text-base font-bold text-slate-900 mt-0.5">
                            {z.name}
                            {ZONE_SUBDIVISION_BY_ID[z.id] ? ` — ${ZONE_SUBDIVISION_BY_ID[z.id].barangays}` : ""}
                          </h2>
                          <p className="text-[11px] text-slate-500">
                            {ZONE_SUBDIVISION_BY_ID[z.id]
                              ? `${ZONE_SUBDIVISION_BY_ID[z.id].pipeSpec} · ${ZONE_SUBDIVISION_BY_ID[z.id].elevationM}m ASL`
                              : "Operational Drill-Down & Prescriptive PRV Simulator"}
                          </p>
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
                        <div
                          className="rounded-xl p-4 text-center border"
                          style={{ background: c.bg, borderColor: c.border }}
                        >
                          <p className="text-4xl font-bold font-mono leading-none" style={{ color: c.text }}>
                            {z.nrw}%
                          </p>
                          <p className="text-[11px] mt-1.5 font-medium" style={{ color: c.text }}>
                            NRW Rate · LWUA Target ≤20.0%
                          </p>
                        </div>

                        {/* Live Gemini AI DMA Root-Cause Diagnostic */}
                        <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                              <Sparkles size={13} className="text-indigo-600" />
                              AI DMA Root-Cause Diagnostic
                            </span>
                            <button
                              type="button"
                              disabled={zoneAiLoading}
                              onClick={() => void runZoneAiDiagnosis(z, nrwLoss)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-white bg-[#0038A8] hover:bg-[#002a80] px-2.5 py-1 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {zoneAiLoading ? (
                                <>
                                  <RefreshCw size={11} className="animate-spin" />
                                  <span>Diagnosing…</span>
                                </>
                              ) : (
                                <>
                                  <Bot size={11} />
                                  <span>{aiInsight ? "Re-run AI" : "Run Gemini AI"}</span>
                                </>
                              )}
                            </button>
                          </div>

                          {aiInsight ? (
                            <div className="text-xs text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-indigo-100 space-y-1">
                              <div className="text-[10px] font-mono text-indigo-600 font-semibold">
                                {aiInsight.provider}
                              </div>
                              <p className="whitespace-pre-line">{aiInsight.answer}</p>
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-500 leading-snug">
                              Click <strong>Run Gemini AI</strong> to synthesize a live hydraulic root-cause diagnosis and field dispatch plan for {z.name}.
                            </p>
                          )}
                        </div>

                        {/* FAVAD Nocturnal PRV Pressure Step-Down Simulator */}
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                              <Sliders size={13} className="text-[#0038A8]" />
                              FAVAD PRV Pressure Simulator
                            </span>
                            <span className="text-[11px] font-mono font-bold text-[#0038A8] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                              -{prvReductionPct}% Night Pressure
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={35}
                            step={5}
                            value={prvReductionPct}
                            onChange={e => setPrvReductionPct(Number(e.target.value))}
                            className="w-full accent-[#0038A8] cursor-pointer"
                          />
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                              <p className="text-[10px] text-slate-400">Post-PRV NRW</p>
                              <p
                                className={`text-xs font-mono font-bold mt-0.5 ${
                                  simulatedNrwPct <= 20.0 ? "text-emerald-600" : "text-amber-600"
                                }`}
                              >
                                {simulatedNrwPct}%
                              </p>
                            </div>
                            <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                              <p className="text-[10px] text-slate-400">Water Saved</p>
                              <p className="text-xs font-mono font-bold text-[#0038A8] mt-0.5">
                                +{recoveredM3.toLocaleString()} m³
                              </p>
                            </div>
                            <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                              <p className="text-[10px] text-slate-400">Rev. Recovered</p>
                              <p className="text-xs font-mono font-bold text-emerald-600 mt-0.5">
                                ₱{monthlyPesoSaved.toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Demographics & Active Connections */}
                        <div className="space-y-2">
                          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                            Zone Demographics &amp; Water Balance
                          </h3>
                          {[
                            { label: "Active Connections", value: `${z.accounts.toLocaleString()} accounts`, hi: false },
                            { label: "Service Population", value: `${z.population.toLocaleString()} residents`, hi: false },
                            { label: "Monthly Billed Volume", value: `${z.consumption.toLocaleString()} m³`, hi: false },
                            { label: "Est. Physical Water Loss", value: `${nrwLoss.toLocaleString()} m³`, hi: z.nrw >= 20.0 },
                            {
                              label: "Est. Commercial Revenue Loss",
                              value: `₱${Math.round(nrwLoss * avgTariff).toLocaleString()}/mo`,
                              hi: z.nrw >= 20.0,
                            },
                            {
                              label: "6-Month Demand Momentum",
                              value: `${trendMomentumPct >= 0 ? "+" : ""}${trendMomentumPct}%`,
                              hi: false,
                            },
                          ].map(r => (
                            <div key={r.label} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                              <span className="text-xs text-slate-500">{r.label}</span>
                              <span className={`font-mono text-xs font-bold ${r.hi ? "text-red-500" : "text-slate-800"}`}>
                                {r.value}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Live RTU Telemetry Section */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between mb-1">
                            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                              Live RTU Telemetry
                            </h3>
                            <span className="text-[10px] font-mono font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              {tel?.confidence ?? 95}% Confidence
                            </span>
                          </div>
                          {[
                            {
                              label: "Telemetry Mode",
                              value: `${
                                tel?.status === "LIVE"
                                  ? "Live RTU"
                                  : tel?.status === "IMPUTED"
                                    ? "Kalman Imputed"
                                    : "Offline Fallback"
                              } (${tel?.confidence ?? 95}%)`,
                              hi: tel?.status === "OFFLINE",
                            },
                            { label: "RTU Device Model", value: tel?.deviceModel ?? "SCADA-RTU-800", hi: false },
                            { label: "Transmission Protocol", value: tel?.protocol ?? "Modbus TCP over IPsec", hi: false },
                            { label: "Telemetry Latency", value: tel?.latency ?? "320 ms", hi: false },
                            { label: "Signal Strength (RSSI)", value: tel?.rssi ?? "-68 dBm", hi: false },
                            { label: "RTU Battery Status", value: tel?.batteryStatus ?? "98% (Float)", hi: false },
                          ].map(t => (
                            <div key={t.label} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                              <span className="text-xs text-slate-500">{t.label}</span>
                              <span className={`font-mono text-xs font-semibold ${t.hi ? "text-red-500" : "text-slate-700"}`}>
                                {t.value}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* 6-Month Trend */}
                        <div>
                          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
                            Trailing 6-Month Consumption Trend
                          </p>
                          <ResponsiveContainer width="100%" height={150}>
                            <AreaChart
                              data={(z.trend ?? []).map((v, i) => ({
                                month: TRAILING_6_MONTHS[i % TRAILING_6_MONTHS.length],
                                v,
                              }))}
                            >
                              <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                              <XAxis
                                key="xaxis"
                                dataKey="month"
                                tick={{ fontSize: 9, fill: "#94A3B8" }}
                                axisLine={false}
                                tickLine={false}
                              />
                              <YAxis
                                key="yaxis"
                                tick={{ fontSize: 9, fill: "#94A3B8" }}
                                axisLine={false}
                                tickLine={false}
                                tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
                                width={28}
                              />
                              <RTooltip
                                key="tooltip"
                                content={(p: any) => <ChartTip {...p} fmt={v => `${v.toLocaleString()} m³`} />}
                              />
                              <Area
                                key="area-trend"
                                type="monotone"
                                dataKey="v"
                                name="Consumption m³"
                                stroke={c.fill}
                                strokeWidth={2}
                                fill={c.fill}
                                fillOpacity={0.12}
                                dot={{ fill: c.fill, r: 3, strokeWidth: 0 }}
                                activeDot={{ r: 4, fill: c.fill }}
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </motion.div>
                  </>
                )
              })()}
          </AnimatePresence>,
          document.body
        )}

      {/* Hardware Telemetry Diagnostics Modal */}
      <TelemetryDiagnosticModal
        isOpen={isTelemetryModalOpen}
        onClose={() => setIsTelemetryModalOpen(false)}
      />
    </div>
  )
}
