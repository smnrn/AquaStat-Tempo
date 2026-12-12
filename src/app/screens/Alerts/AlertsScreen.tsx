import React, { useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { toast } from "sonner"
import {
  Search, RefreshCw, AlertTriangle, Info, Clock, CheckCircle2, AlertCircle,
  Filter, MapPin, CheckCheck, Cpu, X, Sparkles, Bot
} from "lucide-react"
import { useDashboard } from "../../context/DashboardContext"
import { SeverityBadge } from "../../components/common/CommonUI"
import { ALERTS_DATA } from "../../constants/mockData"

export function AlertsScreen() {
  const { alerts, isLive } = useDashboard()
  const [activeTab, setActiveTab] = useState("all")
  const [dismissed, setDismissed] = useState<Set<number>>(new Set())
  const [filterOpen, setFilterOpen] = useState(false)
  const [severityFilter, setSeverityFilter] = useState<"all" | "critical" | "warning" | "info">("all")
  const [searchQuery, setSearchQuery] = useState("")

  // Per-alert Gemini AI Root-Cause & Remediation Playbook state
  const [analyzingId, setAnalyzingId] = useState<number | null>(null)
  const [playbooks, setPlaybooks] = useState<Record<number, { answer: string; provider: string }>>({})

  const effectiveAlerts = alerts && alerts.length > 0 ? alerts : ALERTS_DATA

  const tabs = [
    { id: "all", label: "All Alerts", count: effectiveAlerts.filter(a => !dismissed.has(a.id)).length },
    { id: "shortage", label: "Critical Shortages", count: effectiveAlerts.filter(a => a.category === "shortage" && !dismissed.has(a.id)).length },
    { id: "nrw", label: "NRW Outliers", count: effectiveAlerts.filter(a => a.category === "nrw" && !dismissed.has(a.id)).length },
    { id: "pump", label: "Pump Maintenance", count: effectiveAlerts.filter(a => a.category === "pump" && !dismissed.has(a.id)).length },
    { id: "info", label: "Info", count: effectiveAlerts.filter(a => a.category === "info" && !dismissed.has(a.id)).length },
  ]

  const filtered = effectiveAlerts.filter(a => {
    if (dismissed.has(a.id)) return false
    if (activeTab !== "all" && a.category !== activeTab) return false
    if (severityFilter !== "all" && a.severity !== severityFilter) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const match =
        a.title.toLowerCase().includes(q) ||
        a.detail.toLowerCase().includes(q) ||
        a.zone.toLowerCase().includes(q) ||
        a.algorithm.toLowerCase().includes(q)
      if (!match) return false
    }
    return true
  })

  const handleAnalyzeAlert = async (a: (typeof effectiveAlerts)[0]) => {
    if (analyzingId !== null) return
    const prompt = `Provide a concise engineering root-cause analysis and 3-step SCADA/field remediation playbook for this TCWD alert: "${a.title}" in ${a.zone} (detected by ${a.algorithm}). Telemetry detail: ${a.detail}`

    try {
      setAnalyzingId(a.id)
      const res = await fetch("/api/v1/intelligence/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: prompt }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      if (json.success && json.data?.answer) {
        setPlaybooks(prev => ({
          ...prev,
          [a.id]: {
            answer: json.data.answer,
            provider: json.data.provider || "Google Gemini Flash",
          },
        }))
      } else {
        throw new Error("Empty playbook")
      }
    } catch {
      toast.error("Could not generate AI Remediation Playbook right now.")
    } finally {
      setAnalyzingId(null)
    }
  }

  const severityBorderColor = { critical: "#D32F2F", warning: "#F59E0B", info: "#0038A8" } as const
  const SevIcon = ({ s }: { s: "critical" | "warning" | "info" }) => {
    if (s === "critical") return <AlertCircle size={14} className="text-red-500 flex-shrink-0 mt-0.5" />
    if (s === "warning") return <AlertTriangle size={14} className="text-amber-500 flex-shrink-0 mt-0.5" />
    return <Info size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Alerts &amp; Operational Notifications</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Centralized monitoring &amp; escalation hub · ML-flagged anomalies &amp; AI triage playbooks
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {dismissed.size > 0 && (
            <button
              type="button"
              onClick={() => setDismissed(new Set())}
              className="text-xs font-medium text-[#0038A8] hover:underline cursor-pointer"
            >
              Restore {dismissed.size} archived
            </button>
          )}
          <span className="text-[10px] font-mono font-semibold bg-blue-50 text-[#0038A8] border border-blue-200 px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {isLive ? "Live Supabase Data" : "Telemetry Fleet"}
          </span>
          <button
            type="button"
            onClick={() => setFilterOpen(prev => !prev)}
            className={`flex items-center gap-1.5 text-xs font-medium border rounded-lg px-3 py-2 transition-colors cursor-pointer ${filterOpen || severityFilter !== "all" || searchQuery.trim()
                ? "border-[#0038A8] bg-blue-50/60 text-[#0038A8]"
                : "text-slate-600 border-slate-200 bg-white hover:bg-slate-50"
              }`}
          >
            <Filter size={12} /> Filter
          </button>
        </div>
      </div>

      {/* Expandable Filter & Search Toolbar */}
      <AnimatePresence>
        {filterOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white rounded-xl border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden"
          >
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-semibold text-slate-500 mr-1">Severity:</span>
              {(["all", "critical", "warning", "info"] as const).map(sev => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverityFilter(sev)}
                  className={`text-[11px] font-semibold capitalize px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${severityFilter === sev
                      ? "bg-[#0038A8] text-white border-[#0038A8]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                >
                  {sev}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search zone, pump, or ML model..."
                className="w-full pl-8 pr-7 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0038A8]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-0 overflow-x-auto">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex items-center gap-1.5 text-xs font-medium px-3 py-2 border-b-2 transition-all -mb-px whitespace-nowrap cursor-pointer ${activeTab === t.id
                ? "border-[#0038A8] text-[#0038A8]"
                : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
          >
            {t.label}
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${activeTab === t.id ? "bg-[#0038A8] text-white" : "bg-slate-100 text-slate-500"
                }`}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Alert cards */}
      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {filtered.map(a => {
            const playbook = playbooks[a.id]
            const isAnalyzing = analyzingId === a.id
            return (
              <motion.div
                key={a.id}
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
                        <div className="flex items-center gap-4 text-[10px] text-slate-400 flex-wrap">
                          <span className="flex items-center gap-1">
                            <MapPin size={9} />
                            {a.zone}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock size={9} />
                            {a.timestamp}
                          </span>
                          <span className="flex items-center gap-1">
                            <Cpu size={9} />
                            {a.algorithm}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Inline Gemini AI Remediation Playbook */}
                    <AnimatePresence>
                      {playbook && (
                        <motion.div
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="mt-3.5 p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-100 text-xs text-slate-700 space-y-1.5 relative"
                        >
                          <div className="flex items-center justify-between gap-2 pr-6">
                            <span className="font-bold text-indigo-950 flex items-center gap-1.5">
                              <Bot size={13} className="text-indigo-600 shrink-0" />
                              <span>AI Root-Cause &amp; Remediation Playbook</span>
                            </span>
                            <span className="text-[10px] font-mono text-indigo-600 shrink-0">
                              {playbook.provider}
                            </span>
                          </div>
                          <p className="leading-relaxed whitespace-pre-line">{playbook.answer}</p>
                          <button
                            type="button"
                            onClick={() =>
                              setPlaybooks(prev => {
                                const next = { ...prev }
                                delete next[a.id]
                                return next
                              })
                            }
                            className="absolute top-2.5 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                            title="Close playbook"
                          >
                            <X size={13} />
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-slate-100">
                      <button
                        onClick={() => {
                          toast.success("Operational Adjustment Approved", {
                            description: `Supervisory dispatch setpoint adjusted for ${a.zone}. Telemetry logged to SCADA audit.`,
                          })
                        }}
                        className="text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#002D80] px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                      >
                        <CheckCheck size={12} /> Approve Adjustment
                      </button>
                      <button
                        onClick={() => {
                          toast.info("Inspection Dispatched", {
                            description: `Work order dispatched to field maintenance & acoustic leak detection team for ${a.zone}.`,
                          })
                        }}
                        className="text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                      >
                        <MapPin size={12} /> Dispatch Inspection
                      </button>
                      <button
                        type="button"
                        disabled={analyzingId !== null}
                        onClick={() => void handleAnalyzeAlert(a)}
                        className="text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50"
                      >
                        {isAnalyzing ? (
                          <>
                            <RefreshCw size={12} className="animate-spin" />
                            <span>Analyzing…</span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={12} />
                            <span>{playbook ? "Regenerate Playbook" : "AI Root-Cause & Playbook"}</span>
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => {
                          setDismissed(prev => new Set([...prev, a.id]))
                          toast.success("Alert Acknowledged & Archived", {
                            description: `Alert "${a.title}" archived for this session.`,
                          })
                        }}
                        className="text-xs text-slate-400 hover:text-slate-600 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors ml-auto cursor-pointer"
                      >
                        Dismiss / Log
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
        {filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-12 text-slate-400"
          >
            <CheckCircle2 size={32} className="text-emerald-400 mb-3" />
            <p className="text-sm font-medium text-slate-600">No matching alerts</p>
            <p className="text-xs text-slate-400 mt-1">All alerts in this filter view are resolved or filtered out</p>
          </motion.div>
        )}
      </div>
    </div>
  )
}
