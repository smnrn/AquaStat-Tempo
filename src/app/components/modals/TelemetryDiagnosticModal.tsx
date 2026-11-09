import React, { useState, useMemo } from "react"
import { motion, AnimatePresence } from "motion/react"
import {
  Wifi, WifiOff, Activity, ShieldCheck, AlertTriangle, RefreshCw,
  X, CheckCircle2, Clock, Zap, Cpu, Server, BatteryCharging,
  ArrowUpRight, Download, Filter, Search, Info, Radio
} from "lucide-react"
import {
  ZONE_TELEMETRY,
  TELEMETRY_SUMMARY,
  type ZoneTelemetry,
  type TelemetryStatus
} from "../../constants/telemetryData"
import { toast } from "sonner"

interface TelemetryDiagnosticModalProps {
  isOpen: boolean
  onClose: () => void
}

export function TelemetryDiagnosticModal({ isOpen, onClose }: TelemetryDiagnosticModalProps) {
  const [filterStatus, setFilterStatus] = useState<string>("ALL")
  const [searchQuery, setSearchQuery] = useState<string>("")
  const [isPinging, setIsPinging] = useState(false)
  const [selectedZone, setSelectedZone] = useState<ZoneTelemetry | null>(null)

  const filteredZones = useMemo(() => {
    return ZONE_TELEMETRY.filter(z => {
      const matchesStatus =
        filterStatus === "ALL" ? true : z.status === filterStatus
      const matchesSearch =
        z.zoneName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        z.deviceModel.toLowerCase().includes(searchQuery.toLowerCase()) ||
        z.protocol.toLowerCase().includes(searchQuery.toLowerCase())
      return matchesStatus && matchesSearch
    })
  }, [filterStatus, searchQuery])

  if (!isOpen) return null

  const handlePingSensors = () => {
    setIsPinging(true)
    setTimeout(() => {
      setIsPinging(false)
      toast.success("Telemetry Handshake Broadcast Complete", {
        description: "20/21 field gateways responded within SLA (avg round-trip: 1,420 ms). Zone 20 queued for manual optical retry."
      })
    }, 1100)
  }

  const handleExportCsv = () => {
    const lines: string[] = []
    lines.push(`"TABACO CITY WATER DISTRICT - AQUASTAT DSS TELEMETRY HEALTH AUDIT"`)
    lines.push(`"Generated At","${new Date().toLocaleString("en-PH")}"`)
    lines.push(`"System Confidence","${TELEMETRY_SUMMARY.overallConfidence}%"`)
    lines.push(`"Live Nodes","${TELEMETRY_SUMMARY.liveNodes} / ${ZONE_TELEMETRY.length}"`)
    lines.push(`"Imputed Nodes","${TELEMETRY_SUMMARY.imputedNodes}"`)
    lines.push(`"Offline Nodes","${TELEMETRY_SUMMARY.offlineNodes}"`)
    lines.push("")
    lines.push(`"Zone ID","Zone Name","Device Hardware","Protocol","Status","Confidence %","Latency","RSSI","Battery","Imputation Method","Operator Advisory"`)

    ZONE_TELEMETRY.forEach(z => {
      lines.push(`"${z.zoneId}","${z.zoneName}","${z.deviceModel}","${z.protocol}","${z.status}","${z.confidence}%","${z.latency}","${z.rssi}","${z.batteryStatus}","${z.imputationStrategy}","${z.notes.replace(/"/g, '""')}"`)
    })

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `TCWD_Telemetry_Audit_${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success("Telemetry Audit Log Downloaded", {
      description: "Full 21-zone sensor latency and packet compliance report exported as CSV."
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl my-auto overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Top Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400 flex-shrink-0">
              <Radio size={19} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-white tracking-tight">
                  Data Telemetry Confidence &amp; Sensor Gap Diagnostics
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                  Overall Health: {TELEMETRY_SUMMARY.overallConfidence}%
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Tabaco City Water District · Sensor Telemetry Reliability, Packet Completeness &amp; Graceful Degradation Protocol (§3.4)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1 bg-slate-50/50">
          {/* Top KPI Metrics Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Telemetry Confidence
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-emerald-600 font-mono tracking-tight">
                  {TELEMETRY_SUMMARY.overallConfidence}%
                </span>
                <span className="text-[10px] text-emerald-600 font-semibold flex items-center">
                  <ShieldCheck size={11} className="mr-0.5" /> High Trust
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Heartbeat: {TELEMETRY_SUMMARY.lastHeartbeat}
              </p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Hardware Sensor Fleet
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-800 font-mono tracking-tight">
                  {TELEMETRY_SUMMARY.liveNodes}
                  <span className="text-sm font-semibold text-slate-400">/{ZONE_TELEMETRY.length}</span>
                </span>
                <span className="text-[10px] text-blue-600 font-semibold">
                  Live Stream
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {TELEMETRY_SUMMARY.imputedNodes} Imputed · {TELEMETRY_SUMMARY.offlineNodes} Fallback
              </p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Packet Transmission
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-800 font-mono tracking-tight">
                  {TELEMETRY_SUMMARY.packetSuccessRate}%
                </span>
                <span className="text-[10px] text-emerald-600 font-semibold">
                  28,416 / 29,520
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Drop Rate: {(100 - TELEMETRY_SUMMARY.packetSuccessRate).toFixed(1)}% (Cellular jitter)
              </p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Imputation Rate
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-amber-600 font-mono tracking-tight">
                  {TELEMETRY_SUMMARY.imputationRate}%
                </span>
                <span className="text-[10px] text-amber-600 font-semibold">
                  Kalman Filter
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Automated seasonal smoothing
              </p>
            </div>
          </div>

          {/* Graceful Degradation Strategy Banner (§3.4 Architecture) */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2 mb-2.5">
              <Info size={14} className="text-[#0038A8]" />
              TCWD SCADA Telemetry Resilience &amp; Graceful Degradation Protocol (§3.4)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/60">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800 mb-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Level 1: Live SCADA Stream (&ge;95%)
                </div>
                <p className="text-emerald-900/80 leading-relaxed text-[11px]">
                  Uninterrupted cellular 4G MQTT-SN / LoRa telemetry. Direct live inputs into SARIMA and LSTM neural network inference engines with 0% data lag.
                </p>
              </div>

              <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/60">
                <div className="flex items-center gap-1.5 font-bold text-amber-800 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  Level 2: Kalman Imputation (75–94%)
                </div>
                <p className="text-amber-900/80 leading-relaxed text-[11px]">
                  Occasional packet loss (rain fade or cellular congestion). Missing 1–4 hour data points are automatically interpolated using 7-day diurnal consumption curves.
                </p>
              </div>

              <div className="p-3 rounded-lg border border-red-200 bg-red-50/60">
                <div className="flex items-center gap-1.5 font-bold text-red-800 mb-1">
                  <span className="w-2 h-2 rounded-full bg-red-500"></span>
                  Level 3: Baseline Fallback (&lt;75%)
                </div>
                <p className="text-red-900/80 leading-relaxed text-[11px]">
                  Hardware outage or persistent power brownout (&gt;8h). System prevents false shortage alarms by falling back to verified 30-day historical profiles and dispatches a work order.
                </p>
              </div>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Filter Status:</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs shadow-2xs">
                {(["ALL", "LIVE", "IMPUTED", "OFFLINE"] as const).map(s => {
                  const count = s === "ALL"
                    ? ZONE_TELEMETRY.length
                    : s === "LIVE"
                    ? ZONE_TELEMETRY.filter(z => z.status === "LIVE").length
                    : s === "IMPUTED"
                    ? ZONE_TELEMETRY.filter(z => z.status === "IMPUTED").length
                    : ZONE_TELEMETRY.filter(z => z.status === "OFFLINE").length

                  const label = s === "ALL"
                    ? `All (${count})`
                    : s === "LIVE"
                    ? `Live (${count})`
                    : s === "IMPUTED"
                    ? `Imputed (${count})`
                    : `Offline (${count})`

                  return (
                    <button
                      key={s}
                      onClick={() => setFilterStatus(s)}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                        filterStatus === s
                          ? "bg-[#0038A8] text-white shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search zone, sensor, protocol..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0038A8] transition-colors"
              />
            </div>
          </div>

          {/* 21 Service Zones Sensor Health Ledger */}
          <div className="space-y-2.5">
            {filteredZones.map(zone => {
              const isLive = zone.status === "LIVE"
              const isImputed = zone.status === "IMPUTED"
              const isOffline = zone.status === "OFFLINE"

              return (
                <div
                  key={zone.zoneId}
                  className={`bg-white rounded-xl border p-4 transition-all shadow-2xs ${
                    isLive
                      ? "border-slate-200 hover:border-emerald-300"
                      : isImputed
                      ? "border-amber-200 bg-amber-50/20 hover:border-amber-400"
                      : "border-red-200 bg-red-50/20 hover:border-red-400"
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    {/* Zone Info */}
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-xs ${
                          isLive
                            ? "bg-emerald-100 text-emerald-800"
                            : isImputed
                            ? "bg-amber-100 text-amber-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        Z{zone.zoneId}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-slate-800 truncate">
                            {zone.zoneName}
                          </h4>
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                              isLive
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : isImputed
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-red-50 text-red-700 border border-red-200"
                            }`}
                          >
                            {zone.status === "LIVE"
                              ? "Live RTU"
                              : zone.status === "IMPUTED"
                              ? "Kalman Imputed"
                              : "Offline Fallback"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {zone.deviceModel} · <span className="font-mono text-slate-600">{zone.protocol}</span>
                        </p>
                      </div>
                    </div>

                    {/* Sensor Vital Stats */}
                    <div className="flex items-center gap-3 sm:gap-6 flex-wrap md:flex-nowrap flex-shrink-0 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Confidence</span>
                        <span
                          className={`font-mono font-bold ${
                            zone.confidence >= 95
                              ? "text-emerald-600"
                              : zone.confidence >= 80
                              ? "text-amber-600"
                              : "text-red-600"
                          }`}
                        >
                          {zone.confidence}%
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Latency / Ping</span>
                        <span className="font-mono font-medium text-slate-700">{zone.latency}</span>
                      </div>

                      <div className="hidden sm:block">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Signal RSSI</span>
                        <span className="font-mono text-slate-600 text-[11px]">{zone.rssi}</span>
                      </div>

                      <div className="hidden sm:block">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Power / Batt</span>
                        <span className="text-slate-600 text-[11px] truncate max-w-[130px] block">{zone.batteryStatus}</span>
                      </div>
                    </div>
                  </div>

                  {/* 24-Hour Telemetry Sensor Gap Timeline Bar */}
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1.5">
                      <span className="font-semibold uppercase tracking-wider text-slate-500">
                        24-Hour Telemetry Packet Stream (Past 24h &rarr; Now)
                      </span>
                      <span className="font-mono">Strategy: {zone.imputationStrategy}</span>
                    </div>

                    {/* Timeline segments: 24 hourly blocks */}
                    <div className="flex items-center gap-1 h-3 w-full bg-slate-100 p-0.5 rounded-sm">
                      {zone.gapTimeline.map((segment, idx) => (
                        <div
                          key={idx}
                          title={`Hour -${24 - idx}h: ${segment === "live" ? "Live packet received (100%)" : segment === "imputed" ? "Missing packet imputed via Kalman Filter" : "Sensor Offline - Historical baseline fallback"}`}
                          className={`h-full flex-1 rounded-xs transition-opacity hover:opacity-80 cursor-pointer ${
                            segment === "live"
                              ? "bg-emerald-500"
                              : segment === "imputed"
                              ? "bg-amber-400 animate-pulse"
                              : "bg-red-500"
                          }`}
                        />
                      ))}
                    </div>

                    {/* Operational Advisory Notes */}
                    <p className="text-[11px] text-slate-500 mt-2 bg-slate-50 p-2 rounded-lg border border-slate-100 leading-relaxed">
                      <strong className="text-slate-700">Engineering Advisory:</strong> {zone.notes}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span>Gateway Poll Interval: <strong>Every 60s</strong></span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={handleExportCsv}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
            >
              <Download size={13} />
              <span>Export Telemetry Log (CSV)</span>
            </button>

            <button
              onClick={handlePingSensors}
              disabled={isPinging}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#002a80] px-4 py-2 rounded-xl transition-all disabled:opacity-50 cursor-pointer shadow-xs"
            >
              <RefreshCw size={13} className={isPinging ? "animate-spin" : ""} />
              <span>{isPinging ? "Pinging Gateways…" : "Ping All Gateways"}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

