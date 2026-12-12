import React, { useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { toast } from "sonner"
import {
  Bot, Sparkles, RefreshCw, AlertTriangle, TrendingUp, ShieldAlert,
  Cpu, Zap, Target, Send, MessageSquare, X
} from "lucide-react"
import { useDashboard, type AIRecommendation } from "../../context/DashboardContext"

interface AIAssistantCardProps {
  className?: string
  compact?: boolean
}

const QUICK_PROMPTS = [
  "Why is Zone 02 NRW at 26.8% and how do we fix it?",
  "How should we mitigate the Feb 2026 dry-season shortage?",
  "Explain how the LP pump schedule saves ₱65,370/month",
  "Which DMAs currently exceed the LWUA 20% NRW limit?",
]

export function AIAssistantCard({ className = "" }: AIAssistantCardProps) {
  const { aiRecommendations, aiProvider, aiLoading, refreshAiRecommendations } = useDashboard()

  const [question, setQuestion] = useState("")
  const [asking, setAsking] = useState(false)
  const [qaResult, setQaResult] = useState<{
    question: string
    answer: string
    provider: string
    model?: string
  } | null>(null)

  const handleAsk = async (customPrompt?: string) => {
    const q = (customPrompt ?? question).trim()
    if (!q || asking) return
    if (customPrompt) setQuestion(customPrompt)

    try {
      setAsking(true)
      const res = await fetch("/api/v1/intelligence/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      })
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`)
      }
      const json = await res.json()
      if (json.success && json.data?.answer) {
        setQaResult({
          question: q,
          answer: json.data.answer,
          provider: json.data.provider || aiProvider || "Google Gemini Flash",
          model: json.data.model,
        })
      } else {
        throw new Error(json.error || "Empty AI response")
      }
    } catch (err) {
      console.warn("[AIAssistantCard] Ask AI failed:", err)
      toast.error("AquaStat AI could not process that query right now.")
    } finally {
      setAsking(false)
    }
  }

  const getPriorityBadge = (priority: AIRecommendation["priorityLevel"]) => {
    switch (priority) {
      case "CRITICAL":
        return {
          bg: "bg-red-50 border-red-200 text-red-700",
          dot: "bg-red-500",
          label: "CRITICAL DIRECTIVE",
          icon: <ShieldAlert size={12} className="text-red-600" />,
        }
      case "WARNING":
        return {
          bg: "bg-amber-50 border-amber-200 text-amber-800",
          dot: "bg-amber-500",
          label: "SEASONAL WARNING",
          icon: <AlertTriangle size={12} className="text-amber-600" />,
        }
      case "OPTIMIZATION":
      default:
        return {
          bg: "bg-blue-50 border-blue-200 text-[#0038A8]",
          dot: "bg-[#0038A8]",
          label: "OPERATIONAL OPTIMIZATION",
          icon: <Zap size={12} className="text-[#0038A8]" />,
        }
    }
  }

  return (
    <div
      className={`bg-white rounded-xl border border-indigo-100/80 shadow-xs overflow-hidden relative ${className}`}
      style={{
        background: "linear-gradient(180deg, #FFFFFF 0%, #FAFBFD 100%)",
      }}
    >
      {/* Decorative top accent glow */}
      <div className="h-1 w-full bg-gradient-to-r from-[#0038A8] via-indigo-500 to-purple-500" />

      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 shadow-2xs">
            <Sparkles size={18} className="text-indigo-600 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
                AquaStat AI Executive Assistant
              </h2>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60 inline-flex items-center gap-1">
                <Cpu size={10} />
                {aiProvider || "Live Inference Engine"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Autonomous engineering directives &amp; interactive Q&amp;A grounded in live Supabase telemetry
            </p>
          </div>
        </div>

        <button
          onClick={() => refreshAiRecommendations(true)}
          disabled={aiLoading}
          className="inline-flex items-center self-start sm:self-auto gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer shadow-2xs whitespace-nowrap disabled:opacity-50"
          title="Query Google Gemini with live telemetry to generate updated operational directives"
        >
          <RefreshCw size={12} className={aiLoading ? "animate-spin text-indigo-600" : "text-indigo-600"} />
          <span>{aiLoading ? "Synthesizing Directives..." : "Regenerate Directives"}</span>
        </button>
      </div>

      {/* Body Content */}
      <div className="p-4 sm:p-5 space-y-4">
        <AnimatePresence mode="wait">
          {aiLoading ? (
            <motion.div
              key="loading-skeleton"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4 py-4"
            >
              <div className="flex items-center justify-center gap-3 p-4 bg-indigo-50/60 border border-indigo-100 rounded-xl text-center">
                <Bot size={20} className="text-indigo-600 animate-bounce" />
                <p className="text-xs sm:text-sm font-medium text-indigo-900">
                  AquaStat AI is analyzing current hydraulic patterns and billing records...
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {[1, 2, 3].map(i => (
                  <div key={i} className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 space-y-3 animate-pulse">
                    <div className="flex items-center justify-between">
                      <div className="h-4 w-20 bg-slate-200 rounded" />
                      <div className="h-4 w-12 bg-slate-200 rounded" />
                    </div>
                    <div className="h-4 w-3/4 bg-slate-200 rounded" />
                    <div className="space-y-1.5">
                      <div className="h-3 w-full bg-slate-200 rounded" />
                      <div className="h-3 w-5/6 bg-slate-200 rounded" />
                    </div>
                    <div className="h-6 w-full bg-slate-200 rounded mt-2" />
                  </div>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="loaded-recommendations"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-3.5"
            >
              {(aiRecommendations || []).map((rec, idx) => {
                const badge = getPriorityBadge(rec.priorityLevel)
                return (
                  <div
                    key={rec.id || idx}
                    className="p-4 rounded-xl border border-slate-200/80 bg-white hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between space-y-3 group"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-[10px] font-bold tracking-wide uppercase px-2 py-0.5 rounded-md border flex items-center gap-1 ${badge.bg}`}>
                          {badge.icon}
                          {badge.label}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-slate-400">
                          {rec.id}
                        </span>
                      </div>

                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#0038A8] transition-colors leading-snug">
                        {rec.title}
                      </h3>

                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                        {rec.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      {rec.targetAsset && (
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Target size={11} className="text-slate-400 shrink-0" />
                          <span className="truncate">Target: <strong className="text-slate-700">{rec.targetAsset}</strong></span>
                        </div>
                      )}
                      {rec.estimatedImpact && (
                        <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium bg-emerald-50/60 px-2 py-1 rounded-md border border-emerald-100">
                          <TrendingUp size={11} className="text-emerald-600 shrink-0" />
                          <span className="truncate">{rec.estimatedImpact}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Interactive Ask AquaStat AI Bar */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
              <MessageSquare size={12} className="text-indigo-600" />
              Ask AquaStat AI Engineer (Live Telemetry Q&amp;A)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((qp, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={asking}
                  onClick={() => handleAsk(qp)}
                  className="text-[10px] font-medium px-2 py-1 rounded-md bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={e => {
              e.preventDefault()
              handleAsk()
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="Ask anything about TCWD zones, NRW losses, dry-season shortages, or pump schedules..."
              className="flex-1 text-xs text-slate-800 bg-slate-50/80 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-all"
            />
            <button
              type="submit"
              disabled={asking || !question.trim()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#002a80] px-3.5 py-2 rounded-lg transition-colors cursor-pointer disabled:opacity-50 shrink-0 shadow-2xs"
            >
              {asking ? (
                <>
                  <RefreshCw size={12} className="animate-spin" />
                  <span>Thinking...</span>
                </>
              ) : (
                <>
                  <Send size={12} />
                  <span>Ask AI</span>
                </>
              )}
            </button>
          </form>

          <AnimatePresence>
            {qaResult && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-100 text-xs text-slate-700 space-y-1.5 relative"
              >
                <div className="flex items-center justify-between gap-2 pr-6">
                  <span className="font-semibold text-indigo-900 flex items-center gap-1.5">
                    <Bot size={13} className="text-indigo-600 shrink-0" />
                    <span>Q: {qaResult.question}</span>
                  </span>
                  <span className="text-[10px] font-mono text-indigo-600 shrink-0">
                    {qaResult.provider}
                  </span>
                </div>
                <p className="leading-relaxed text-slate-700 whitespace-pre-line">
                  {qaResult.answer}
                </p>
                <button
                  type="button"
                  onClick={() => setQaResult(null)}
                  className="absolute top-2.5 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                  title="Dismiss AI response"
                >
                  <X size={13} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
