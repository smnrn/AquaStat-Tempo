import React, { useState, useEffect, useRef, useMemo } from "react"
import { motion, AnimatePresence } from "motion/react"
import { Search, Database, ArrowRight, Sparkles, Bot, RefreshCw, X } from "lucide-react"
import { toast } from "sonner"
import type { ScreenId } from "../../types"
import { SCREEN_LABELS, SEARCH_REGISTRY, type SearchItem } from "../../constants/navigation"
import { useDashboard } from "../../context/DashboardContext"
import { ZONE_SUBDIVISION_BY_ID } from "../../constants/distributionMapData"

export function SearchPaletteModal({
  isOpen,
  onClose,
  onSelectScreen,
}: {
  isOpen: boolean
  onClose: () => void
  onSelectScreen: (s: ScreenId, zoneId?: number) => void
}) {
  const { zones, alerts, kpi } = useDashboard()
  const [query, setQuery] = useState("")
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [aiAsking, setAiAsking] = useState(false)
  const [aiReply, setAiReply] = useState<{ question: string; answer: string; provider: string } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setQuery("")
      setSelectedIndex(0)
      setAiReply(null)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  // Merge static navigation modules with live Supabase telemetry for all 21 DMAs & active alerts
  const dynamicRegistry = useMemo<SearchItem[]>(() => {
    const nonZoneStatic = SEARCH_REGISTRY.filter(item => !item.zoneId)
    const liveZoneItems: SearchItem[] = (zones || []).map(z => {
      const padId = String(z.id).padStart(2, "0")
      const sub = ZONE_SUBDIVISION_BY_ID[z.id]
      const statusLabel = z.nrw >= 20 ? `CRITICAL · ${z.nrw}% NRW` : z.nrw >= 16 ? `ELEVATED · ${z.nrw}% NRW` : `OPTIMAL · ${z.nrw}% NRW`
      return {
        id: `live-zone-${z.id}`,
        title: sub ? `${z.name} (DMA ${padId}) — ${sub.barangays}` : `${z.name} (DMA ${padId})`,
        subtitle: `${z.consumption.toLocaleString()} m³/mo billed · ${z.accounts.toLocaleString()} accounts`,
        category: "Live DMA Telemetry",
        screen: "zones" as ScreenId,
        zoneId: z.id,
        badge: statusLabel,
      }
    })
    const liveAlertItems: SearchItem[] = (alerts || []).slice(0, 5).map(a => ({
      id: `live-alert-${a.id}`,
      title: a.title,
      subtitle: `${a.zone} · ${a.algorithm}`,
      category: "Active ML Alert",
      screen: "alerts" as ScreenId,
      badge: a.severity.toUpperCase(),
    }))
    return [...nonZoneStatic, ...liveZoneItems, ...liveAlertItems]
  }, [zones, alerts])

  if (!isOpen) return null

  const trimmed = query.trim().toLowerCase()
  const filtered =
    trimmed === ""
      ? dynamicRegistry.slice(0, 10)
      : dynamicRegistry.filter(
          item =>
            item.title.toLowerCase().includes(trimmed) ||
            item.subtitle.toLowerCase().includes(trimmed) ||
            item.category.toLowerCase().includes(trimmed) ||
            (item.badge && item.badge.toLowerCase().includes(trimmed))
        )

  const handleSelect = (item: SearchItem) => {
    onSelectScreen(item.screen, item.zoneId)
    onClose()
    toast.info(`Navigated to ${SCREEN_LABELS[item.screen]}`, {
      description: item.title,
    })
  }

  const handleAskCopilot = async (customQ?: string) => {
    const q = (customQ ?? query).trim()
    if (!q || aiAsking) return
    try {
      setAiAsking(true)
      const res = await fetch("/api/v1/intelligence/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      if (json.success && json.data?.answer) {
        setAiReply({
          question: q,
          answer: json.data.answer,
          provider: json.data.provider || "Google Gemini Flash",
        })
      } else {
        throw new Error("No answer returned")
      }
    } catch {
      toast.error("AquaStat AI Copilot could not answer right now.")
    } finally {
      setAiAsking(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIndex(prev => (filtered.length > 0 ? (prev + 1) % filtered.length : 0))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIndex(prev => (filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0))
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (e.shiftKey || (filtered.length === 0 && query.trim().length > 2)) {
        void handleAskCopilot()
      } else if (filtered[selectedIndex]) {
        handleSelect(filtered[selectedIndex])
      }
    }
  }

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-start justify-center pt-14 md:pt-20 px-4 transition-all"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: -12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -12 }}
        transition={{ duration: 0.15 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
      >
        {/* Search & AI Copilot Input Bar */}
        <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-50/50">
          <Search size={18} className="text-[#0038A8] flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => {
              setQuery(e.target.value)
              setSelectedIndex(0)
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search any of 21 DMAs, modules, or ask AquaStat AI a question…"
            className="w-full text-sm bg-transparent border-none focus:outline-none text-slate-800 placeholder-slate-400 font-medium"
          />
          {query.trim().length > 1 && (
            <button
              type="button"
              disabled={aiAsking}
              onClick={() => void handleAskCopilot()}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-lg cursor-pointer shrink-0 transition-colors disabled:opacity-50"
              title="Ask Google Gemini AI Copilot (Shift + Enter)"
            >
              {aiAsking ? <RefreshCw size={11} className="animate-spin" /> : <Sparkles size={11} />}
              <span>{aiAsking ? "Thinking…" : "Ask AI"}</span>
            </button>
          )}
          {query ? (
            <button
              onClick={() => {
                setQuery("")
                setSelectedIndex(0)
                setAiReply(null)
              }}
              className="text-xs text-slate-400 hover:text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded cursor-pointer shrink-0"
            >
              Clear
            </button>
          ) : (
            <kbd className="text-[10px] font-mono text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded shadow-2xs shrink-0">
              ESC
            </kbd>
          )}
        </div>

        {/* Inline Gemini AI Copilot Answer */}
        <AnimatePresence>
          {aiReply && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="border-b border-indigo-100 bg-indigo-50/50 px-4 py-3 text-xs text-slate-700 relative"
            >
              <div className="flex items-center justify-between gap-2 mb-1 pr-5">
                <span className="font-bold text-indigo-900 flex items-center gap-1.5">
                  <Bot size={13} className="text-indigo-600" />
                  <span>AquaStat AI Copilot</span>
                </span>
                <span className="text-[10px] font-mono text-indigo-600">{aiReply.provider}</span>
              </div>
              <p className="leading-relaxed text-slate-700 whitespace-pre-line">{aiReply.answer}</p>
              <button
                type="button"
                onClick={() => setAiReply(null)}
                className="absolute top-2.5 right-3 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={13} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick AI Suggestions when input is empty */}
        {!query && !aiReply && (
          <div className="px-3.5 py-2 bg-slate-50/70 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[10px] font-semibold text-indigo-600 flex items-center gap-1 shrink-0">
              <Sparkles size={10} /> Quick AI:
            </span>
            {[
              "Top 3 NRW hotspot zones?",
              "Feb 2026 dry-season plan?",
              `Summary of ${kpi.latestMonth || "Dec 2025"} KPIs?`,
            ].map((q, i) => (
              <button
                key={i}
                type="button"
                disabled={aiAsking}
                onClick={() => {
                  setQuery(q)
                  void handleAskCopilot(q)
                }}
                className="text-[10px] px-2 py-0.5 rounded-full bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2 divide-y divide-slate-50 space-y-0.5">
          {filtered.length === 0 ? (
            <div className="py-10 px-4 text-center text-slate-400 text-xs space-y-2.5">
              <Database className="w-7 h-7 mx-auto text-slate-300" />
              <div>
                <p className="font-semibold text-slate-600">No direct screen match for &ldquo;{query}&rdquo;</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Press <kbd className="font-mono bg-slate-100 border px-1 rounded">Enter</kbd> or click below to ask AquaStat AI Copilot
                </p>
              </div>
              <button
                type="button"
                disabled={aiAsking}
                onClick={() => void handleAskCopilot()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#002a80] px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                <Sparkles size={12} />
                <span>{aiAsking ? "Querying Gemini AI…" : `Ask AquaStat AI: "${query.slice(0, 42)}"`}</span>
              </button>
            </div>
          ) : (
            filtered.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => handleSelect(item)}
                onMouseEnter={() => setSelectedIndex(idx)}
                className={`p-3 rounded-xl transition-all cursor-pointer flex items-center justify-between gap-3 group border ${
                  selectedIndex === idx
                    ? "bg-blue-50/90 border-blue-200/80 shadow-2xs"
                    : "border-transparent hover:bg-slate-50"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-bold transition-colors truncate ${
                        selectedIndex === idx ? "text-[#0038A8]" : "text-slate-800 group-hover:text-[#0038A8]"
                      }`}
                    >
                      {item.title}
                    </span>
                    {item.badge && (
                      <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 group-hover:bg-blue-100 group-hover:text-blue-800 transition-colors flex-shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 group-hover:text-slate-600 mt-0.5 truncate">
                    {item.subtitle}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">{item.category}</span>
                  <ArrowRight
                    size={13}
                    className={`transition-all ${
                      selectedIndex === idx
                        ? "text-[#0038A8] translate-x-0.5"
                        : "text-slate-300 group-hover:text-[#0038A8]"
                    }`}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-3 flex-wrap">
            <span>
              <kbd className="font-mono bg-white border px-1 rounded shadow-2xs text-[10px] text-slate-600">↑↓</kbd>{" "}
              navigate
            </span>
            <span>
              <kbd className="font-mono bg-white border px-1 rounded shadow-2xs text-[10px] text-slate-600">Enter</kbd>{" "}
              open
            </span>
            <span>
              <kbd className="font-mono bg-white border px-1 rounded shadow-2xs text-[10px] text-slate-600">
                Shift+Enter
              </kbd>{" "}
              Ask AI
            </span>
          </div>
          <span className="font-mono text-slate-500">{filtered.length} entries</span>
        </div>
      </motion.div>
    </div>
  )
}
