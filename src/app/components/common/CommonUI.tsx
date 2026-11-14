import React, { useState, useEffect, type ReactNode } from "react"
import { motion } from "motion/react"
import { ArrowUpRight, ArrowDownRight } from "lucide-react"
import { ResponsiveContainer, LineChart, Line } from "recharts"
import type { ZoneStatus } from "@/app/types"

export function useCountUp(target: string, duration = 1100): string {
  const [val, setVal] = useState("0")
  useEffect(() => {
    if (!target) { setVal("0"); return }
    const clean = target.replaceAll(",", "")
    const parts = /^(₱?)(\d+(?:\.\d*)?)([kMm]?)(.*)$/.exec(clean)
    if (!parts) { setVal(target); return }
    const [, prefix, num, suffix, rest] = parts
    const end = Number.parseFloat(num)
    if (Number.isNaN(end)) { setVal(target); return }
    const isFloat = target.includes(".")
    const decimals = isFloat ? (target.split(".")[1]?.replace(/\D/g, "").length ?? 1) : 0
    const t0 = performance.now()
    let raf: number
    const step = (ts: number) => {
      const p = Math.min((ts - t0) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3)
      const cur = end * eased
      const suffixPart = suffix ? suffix + rest : rest
      const formatted = isFloat
        ? `${prefix}${cur.toFixed(decimals)}${suffix}${rest}`
        : `${prefix}${Math.round(cur).toLocaleString()}${suffixPart}`
      setVal(formatted)
      if (p < 1) raf = requestAnimationFrame(step)
      else setVal(target)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return val
}

export function StatusBadge({ status, nrw }: Readonly<{ status?: ZoneStatus; nrw?: number }>) {
  let effectiveStatus: ZoneStatus = status ?? "normal"
  if (nrw !== undefined) {
    if (nrw >= 20.0) effectiveStatus = "critical"
    else if (nrw >= 15.0) effectiveStatus = "warning"
    else effectiveStatus = "normal"
  }
  const map = {
    critical: "bg-red-50 text-red-600 border-red-200",
    warning:  "bg-amber-50 text-amber-600 border-amber-200",
    normal:   "bg-emerald-50 text-emerald-600 border-emerald-200",
  }
  let label = "NORMAL"
  if (effectiveStatus === "critical") label = "CRITICAL"
  else if (effectiveStatus === "warning") label = "WARNING"

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide border ${map[effectiveStatus]}`}>
      {label}
    </span>
  )
}

export function nrwColor(nrw: number) {
  if (nrw >= 20.0) return { bg: "#FEF2F2", border: "#FECACA", text: "#DC2626", fill: "#EF4444", status: "critical" as const }
  if (nrw >= 15.0) return { bg: "#FFFBEB", border: "#FDE68A", text: "#D97706", fill: "#F59E0B", status: "warning" as const }
  return                  { bg: "#F0FDF4", border: "#BBF7D0", text: "#16A34A", fill: "#10B981", status: "normal" as const }
}

export function SeverityBadge({ severity }: Readonly<{ severity: "critical" | "warning" | "info" }>) {
  const map = {
    critical: { bg: "bg-red-50",    text: "text-red-600",    border: "border-red-200",    bar: "bg-[#D32F2F]" },
    warning:  { bg: "bg-amber-50",  text: "text-amber-600",  border: "border-amber-200",  bar: "bg-[#F59E0B]" },
    info:     { bg: "bg-blue-50",   text: "text-blue-600",   border: "border-blue-200",   bar: "bg-[#0038A8]" },
  }
  return <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${map[severity].bg} ${map[severity].text}`}>{severity}</span>
}

export function KPICard({ title, value, unit, change, changeLabel, color = "#0038A8", sparkData }: Readonly<{
  title: string; value: string; unit?: string; change?: number; changeLabel?: string
  color?: string; sparkData?: number[];
}>) {
  const positive = (change ?? 0) >= 0
  const animated = useCountUp(value)
  const lastIdx = (sparkData?.length ?? 0) - 1
  return (
    <motion.div
      whileHover={{ y: -2, boxShadow: "0 8px 16px -4px rgba(0,0,0,0.08)" }}
      transition={{ duration: 0.18 }}
      className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm cursor-default"
    >
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">{title}</p>
      <div className="flex items-end justify-between gap-2">
        <div>
          <motion.span
            className="text-3xl font-bold text-slate-900 font-mono tabular-nums"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {animated}
          </motion.span>
          {unit && <span className="text-sm text-slate-500 ml-1">{unit}</span>}
          {change !== undefined && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
              className={`flex items-center gap-1 mt-1.5 text-xs font-semibold ${positive ? "text-emerald-600" : "text-red-500"}`}
            >
              {positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
              <span>{positive ? "+" : ""}{change}%</span>
              {changeLabel && <span className="text-slate-400 font-normal">{changeLabel}</span>}
            </motion.div>
          )}
        </div>
        {sparkData && (
          <div className="w-24 h-12 opacity-90 overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sparkData.map((v, i) => ({ v, i }))} margin={{ top: 4, bottom: 4, left: 2, right: 4 }}>
                <Line
                  type="monotone"
                  dataKey="v"
                  stroke={color}
                  strokeWidth={2.5}
                  isAnimationActive={true}
                  animationDuration={1500}
                  animationEasing="ease-in-out"
                  dot={(props: any) => {
                    const k = `spk-${props.index}`
                    if (props.index !== lastIdx) return <g key={k} />
                    return (
                      <g key={k}>
                        <circle cx={props.cx} cy={props.cy} r={7} fill={color} opacity={0.25} className="animate-pulse" />
                        <circle cx={props.cx} cy={props.cy} r={3.5} fill={color} stroke="white" strokeWidth={1.5} />
                      </g>
                    )
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </motion.div>
  )
}

export function ChartCard({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-xl border border-slate-200 shadow-sm ${className}`}>
      <div className="px-5 py-4 border-b border-slate-100">
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      </div>
      <div className="p-4">{children}</div>
    </div>
  )
}

export function ChartTip({ active, payload, label, fmt }: {
  active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string
  fmt?: (v: number, name: string) => string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-3 shadow-xl text-xs min-w-[140px]">
      {label && <p className="font-semibold text-slate-600 mb-2 pb-1 border-b border-slate-100">{label}</p>}
      {payload.map((item, i) => (
        <div key={i} className="flex items-center justify-between gap-3 py-0.5">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: item.color }} />
            <span className="text-slate-500">{item.name}</span>
          </div>
          <span className="font-mono font-semibold text-slate-800">
            {fmt ? fmt(item.value, item.name) : (typeof item.value === 'number' ? item.value.toLocaleString() : (item.value ?? '-'))}
          </span>
        </div>
      ))}
    </div>
  )
}

export function NRWGauge({ value = 28, target = 20, max = 40 }: { value: number; target: number; max: number }) {
  const cx = 110, cy = 104, r = 74, sw = 13

  const toPoint = (pct: number) => {
    const angle = Math.PI * (1 - pct)
    return { x: cx + r * Math.cos(angle), y: cy - r * Math.sin(angle) }
  }

  const arc = (a: number, b: number) => {
    const s = toPoint(a), e = toPoint(b)
    return `M ${s.x.toFixed(1)} ${s.y.toFixed(1)} A ${r} ${r} 0 0 1 ${e.x.toFixed(1)} ${e.y.toFixed(1)}`
  }

  const pv = Math.min(value / max, 1)
  const pt = target / max
  const pw = 25 / max
  const color = value > 25 ? "#EF4444" : value > 20 ? "#F59E0B" : "#10B981"
  const tp = toPoint(pt)

  return (
    <svg viewBox="0 0 220 128" className="w-full max-w-[240px] mx-auto">
      <path d={arc(0, 1)} fill="none" stroke="#E2E8F0" strokeWidth={sw} strokeLinecap="round" />
      <path d={arc(0, pt)}  fill="none" stroke="#10B981" strokeWidth={sw} strokeLinecap="round" opacity={0.28} />
      <path d={arc(pt, pw)} fill="none" stroke="#F59E0B" strokeWidth={sw} strokeLinecap="round" opacity={0.32} />
      <path d={arc(pw, 1)}  fill="none" stroke="#EF4444" strokeWidth={sw} strokeLinecap="round" opacity={0.28} />
      <path d={arc(0, pv)} fill="none" stroke={color} strokeWidth={sw - 3} strokeLinecap="round" />
      <line x1={tp.x} y1={tp.y - 9} x2={tp.x} y2={tp.y - 17} stroke="#0038A8" strokeWidth="1.5" />
      <text x={tp.x} y={tp.y - 20} textAnchor="middle" fontSize="9" fill="#0038A8" fontWeight="700">LWUA {target}%</text>
      <circle cx={tp.x} cy={tp.y} r={5} fill="white" stroke="#0038A8" strokeWidth="2" />
      <text x={cx} y={cy - 8} textAnchor="middle" fontSize="26" fontWeight="700" fill="#0F172A" fontFamily="JetBrains Mono, monospace">{value}%</text>
      <text x={cx} y={cy + 9} textAnchor="middle" fontSize="10" fill="#64748B">System NRW Rate</text>
      <text x={cx - r - 4} y={cy + 20} textAnchor="end"   fontSize="9" fill="#94A3B8">0%</text>
      <text x={cx + r + 4} y={cy + 20} textAnchor="start" fontSize="9" fill="#94A3B8">{max}%</text>
    </svg>
  )
}

export function MiniSparkline({ data, color = "#0038A8" }: { data: number[]; color?: string }) {
  return (
    <div className="w-16 h-8">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data.map((v, i) => ({ v, i }))}>
          <Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} dot={false} activeDot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

