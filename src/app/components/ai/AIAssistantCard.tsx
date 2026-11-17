import React from "react"
import { motion, AnimatePresence } from "motion/react"
import { Bot, Sparkles, RefreshCw, AlertTriangle, AlertCircle, TrendingUp, ShieldAlert, Cpu, ArrowRight, Zap, Target } from "lucide-react"
import { useDashboard, type AIRecommendation } from "../../context/DashboardContext"

interface AIAssistantCardProps {
  className?: string
  compact?: boolean
}

export function AIAssistantCard({ className = "", compact = false }: AIAssistantCardProps) {
  const { aiRecommendations, aiProvider, aiLoading, refreshAiRecommendations } = useDashboard()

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
              Autonomous engineering directives generated from real-time Supabase telemetry and MILP dispatch models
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
      <div className="p-4 sm:p-5">
        <AnimatePresence mode="wait">
          {aiLoading ? (
            <motion.div
              key="loading-skeleton"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4 py-4"
            >
              {/* Pulsing Status Banner */}
              <div className="flex items-center justify-center gap-3 p-4 bg-indigo-50/60 border border-indigo-100 rounded-xl text-center">
                <Bot size={20} className="text-indigo-600 animate-bounce" />
                <p className="text-xs sm:text-sm font-medium text-indigo-900">
                  AquaStat AI is analyzing current hydraulic patterns and billing records...
                </p>
              </div>

              {/* Skeleton Cards */}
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
                      {/* Priority and ID row */}
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-[10px] font-bold tracking-wide uppercase px-2 py-0.5 rounded-md border flex items-center gap-1 ${badge.bg}`}>
                          {badge.icon}
                          {badge.label}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-slate-400">
                          {rec.id}
                        </span>
                      </div>

                      {/* Title */}
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#0038A8] transition-colors leading-snug">
                        {rec.title}
                      </h3>

                      {/* Description */}
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                        {rec.description}
                      </p>
                    </div>

                    {/* Metadata Footer */}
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
      </div>
    </div>
  )
}

