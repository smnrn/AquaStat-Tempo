import React, { useState, useEffect } from "react"
import { motion } from "motion/react"
import {
  X, BarChart3, TrendingUp, Users, DollarSign, ArrowUpRight, Scale, CheckCircle2, ChevronRight, Download, Filter, HelpCircle
, Info , ArrowRight , Sparkles } from "lucide-react"
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip as RTooltip, Legend, CartesianGrid, PieChart, Pie, Cell
, ReferenceLine } from "recharts"
import { useDashboard } from "../../context/DashboardContext"
import type { ScreenId } from "../../types"
import { ChartTip } from "../../components/common/CommonUI"

export function CustomerClassDrilldownModal({
  isOpen,
  onClose,
  initialTab = "total",
  initialClass = "Residential",
  onNavigate,
}: {
  isOpen: boolean
  onClose: () => void
  initialTab?: "total" | "cross" | "compare"
  initialClass?: string
  onNavigate?: (screen: ScreenId) => void
}) {
  const [activeTab, setActiveTab] = useState<"total" | "cross" | "compare">(initialTab)
  const [classA, setClassA] = useState<string>(initialClass || "Residential")
  const [classB, setClassB] = useState<string>("Commercial")

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab)
      if (initialClass && initialClass !== "All") {
        setClassA(initialClass)
        setClassB(initialClass === "Residential" ? "Commercial" : "Residential")
      }
    }
  }, [isOpen, initialTab, initialClass])

  // Close on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    if (isOpen) window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const { customerClasses: CUSTOMER_CLASS, kpi } = useDashboard()
  if (!CUSTOMER_CLASS || CUSTOMER_CLASS.length === 0) return null
  const billedVolume = CUSTOMER_CLASS.reduce((s, c) => s + c.value, 0) || 1
  const nrwVolume = Math.round(billedVolume * (kpi.nrwPct / (100 - kpi.nrwPct || 1)))
  const totalProduction = billedVolume + nrwVolume
  const totalRevenue = CUSTOMER_CLASS.reduce((s, c) => s + c.revenue, 0)
  const totalAccounts = CUSTOMER_CLASS.reduce((s, c) => s + c.accounts, 0)

  // Chart data: Volume % vs Revenue % side-by-side
  const comparisonData = CUSTOMER_CLASS.map(c => {
    const volShare = Number(((c.value / billedVolume) * 100).toFixed(1))
    const revShare = Number(((c.revenue / totalRevenue) * 100).toFixed(1))
    const effectiveRate = Number((c.revenue / c.value).toFixed(2))
    const avgBill = Math.round(c.revenue / c.accounts)
    const avgVol = Number((c.value / c.accounts).toFixed(1))
    return {
      name: c.name,
      volume: c.value,
      revenue: c.revenue,
      accounts: c.accounts,
      volShare,
      revShare,
      effectiveRate,
      avgBill,
      avgVol,
      color: c.color,
    }
  })

  // Tariff chart data sorted highest to lowest rate
  const tariffData = [...comparisonData].sort((a, b) => b.effectiveRate - a.effectiveRate)

  // Head-to-head comparison objects
  const objA = comparisonData.find(c => c.name === classA) || comparisonData[0]
  const objB = comparisonData.find(c => c.name === classB) || comparisonData[1]

  const volRatio = (objA.volume / objB.volume).toFixed(1)
  const revRatio = (objA.revenue / objB.revenue).toFixed(1)
  const rateRatio = (objA.effectiveRate / objB.effectiveRate).toFixed(2)
  const billRatio = (objA.avgBill / objB.avgBill).toFixed(1)

  const objResidential = comparisonData.find(c => c.name === "Residential") || comparisonData[0]
  const nonResClasses = comparisonData.filter(c => c.name !== "Residential")
  const nonResVolShare = Number(nonResClasses.reduce((s, c) => s + c.volShare, 0).toFixed(1))
  const nonResRevShare = Number(nonResClasses.reduce((s, c) => s + c.revShare, 0).toFixed(1))
  const nonResRevenue = nonResClasses.reduce((s, c) => s + c.revenue, 0)
  const billedPctOfProduction = Number(((billedVolume / (totalProduction || 1)) * 100).toFixed(1))
  const avgTariffYield = Number((totalRevenue / (billedVolume || 1)).toFixed(2))
  const nrwFinancialLoss = (nrwVolume * avgTariffYield) / 1_000_000
  const commClass = comparisonData.find(c => c.name === "Commercial")
  const govClass = comparisonData.find(c => c.name === "Government")

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden my-auto"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between bg-slate-50/70">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-[#0038A8]/10 text-[#0038A8] px-2 py-0.5 rounded-full">
                <Sparkles size={11} /> Customer Class Drill Down & Cross-Comparison
              </span>
              <span className="text-[11px] text-slate-400 font-medium">TCWD Billing Analytics</span>
            </div>
            <h2 className="text-lg md:text-xl font-bold text-slate-900 leading-snug">
              Customer Class Volume vs. Revenue Analysis
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare total billed water with each customer class, and explore how revenue differs across customer classes.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors ml-4 flex-shrink-0"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Executive Summary Stat Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-6 py-3 bg-white border-b border-slate-100 text-xs">
          <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
            <span className="text-[10px] text-slate-400 block font-medium">Total Billed Water</span>
            <span className="font-mono font-bold text-slate-900 text-sm">{billedVolume.toLocaleString()} m³</span>
            <span className="text-[10px] text-blue-600 block">{billedPctOfProduction}% of {totalProduction.toLocaleString()} m³ produced</span>
          </div>
          <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
            <span className="text-[10px] text-slate-400 block font-medium">Total Water Revenue</span>
            <span className="font-mono font-bold text-emerald-600 text-sm">₱{(totalRevenue / 1_000_000).toFixed(3)} Million</span>
            <span className="text-[10px] text-slate-500 block">Across {totalAccounts.toLocaleString()} active meters</span>
          </div>
          <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
            <span className="text-[10px] text-slate-400 block font-medium">Average Tariff Yield</span>
            <span className="font-mono font-bold text-slate-900 text-sm">₱{avgTariffYield.toFixed(2)} / m³</span>
            <span className="text-[10px] text-slate-500 block">Blended district-wide rate</span>
          </div>
          <div className="bg-red-50 rounded-lg p-2.5 border border-red-100">
            <span className="text-[10px] text-red-500 block font-medium">NRW System Loss</span>
            <span className="font-mono font-bold text-red-600 text-sm">{nrwVolume.toLocaleString()} m³</span>
            <span className="text-[10px] text-red-400 block">{kpi.nrwPct.toFixed(1)}% loss · ₱{nrwFinancialLoss.toFixed(2)}M uncollected</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-6 pt-3 border-b border-slate-200 bg-slate-50/50 overflow-x-auto">
          <button
            onClick={() => setActiveTab("total")}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all whitespace-nowrap ${
              activeTab === "total"
                ? "border-[#0038A8] text-[#0038A8] bg-white shadow-xs"
                : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/60"
            }`}
          >
            1. Total Billed vs. Customer Class
          </button>
          <button
            onClick={() => setActiveTab("cross")}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all whitespace-nowrap ${
              activeTab === "cross"
                ? "border-[#0038A8] text-[#0038A8] bg-white shadow-xs"
                : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/60"
            }`}
          >
            2. Cross-Class Revenue & Tariff Dynamics
          </button>
          <button
            onClick={() => setActiveTab("compare")}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all whitespace-nowrap ${
              activeTab === "compare"
                ? "border-[#0038A8] text-[#0038A8] bg-white shadow-xs"
                : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/60"
            }`}
          >
            3. Head-to-Head Class Comparison
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800">
          {/* TAB 1: Total Billed vs. Customer Class */}
          {activeTab === "total" && (
            <div className="space-y-6">
              {/* Narrative Banner 1 */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50/60 rounded-xl p-4 border border-blue-200/70">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#0038A8] text-white flex items-center justify-center font-bold text-sm flex-shrink-0 mt-0.5">
                    1
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Narrative 1: How Total Billed Water is Divided Across Customer Classes
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Every month, TCWD produces <strong className="text-slate-800">{totalProduction.toLocaleString()} m³</strong> of treated water. After{" "}
                      <strong className="text-red-600">{nrwVolume.toLocaleString()} m³ ({kpi.nrwPct.toFixed(1)}%)</strong> is lost through physical leaks and unauthorized consumption (NRW), the remaining{" "}
                      <strong className="text-blue-700 font-bold">{billedVolume.toLocaleString()} m³ ({billedPctOfProduction}%)</strong> is delivered and billed to our <strong className="text-slate-800">{totalAccounts.toLocaleString()} customer accounts</strong>.
                    </p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      <strong className="text-slate-800">Key takeaway for everyone:</strong> Residential households consume more than{" "}
                      <strong className="text-blue-700">4 out of every 5 liters</strong> of all billed water in Tabaco City ({objResidential?.volShare || 86.7}%).
                    </p>
                  </div>
                </div>
              </div>

              {/* Visual Proportion Bar (100% of Billed Water) */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700">Total Billed Volume Share (100% = {billedVolume.toLocaleString()} m³)</span>
                  <span className="text-xs text-slate-400 font-mono">{totalAccounts.toLocaleString()} Accounts</span>
                </div>
                <div className="h-5 rounded-lg overflow-hidden flex bg-slate-100 shadow-inner">
                  {comparisonData.map(c => (
                    <div
                      key={c.name}
                      style={{ width: `${c.volShare}%`, backgroundColor: c.color }}
                      className="h-full relative group cursor-pointer transition-opacity hover:opacity-90 flex items-center justify-center text-[10px] text-white font-bold"
                      title={`${c.name}: ${c.volume.toLocaleString()} m³ (${c.volShare}%)`}
                    >
                      {c.volShare > 7 && `${c.volShare}%`}
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-3 mt-3 text-[11px]">
                  {comparisonData.map(c => (
                    <div key={c.name} className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                      <span className="font-medium text-slate-700">{c.name}:</span>
                      <span className="font-mono text-slate-500">{c.volume.toLocaleString()} m³ ({c.volShare}%)</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Detailed Breakdown Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {comparisonData.map(c => (
                  <div
                    key={c.name}
                    onClick={() => {
                      setClassA(c.name)
                      setClassB(c.name === "Residential" ? "Commercial" : "Residential")
                      setActiveTab("compare")
                    }}
                    className="p-4 rounded-xl border border-slate-200 hover:border-[#0038A8] hover:shadow-md transition-all cursor-pointer bg-white group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                          {c.name}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                          {c.volShare}%
                        </span>
                      </div>
                      <p className="text-xl font-bold font-mono text-slate-900">{c.volume.toLocaleString()} <span className="text-xs font-normal text-slate-400">m³</span></p>
                      <p className="text-xs text-slate-500 mt-1">
                        {c.accounts.toLocaleString()} active accounts ({(c.accounts / totalAccounts * 100).toFixed(1)}%)
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-500">
                        <span>Avg per customer:</span>
                        <span className="font-semibold text-slate-800 font-mono">{c.avgVol} m³/mo</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>Revenue generated:</span>
                        <span className="font-semibold text-slate-800 font-mono">₱{(c.revenue / 1000).toFixed(0)}k</span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#0038A8] group-hover:underline pt-1">
                        Compare with other classes <ArrowRight size={10} />
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Volume Comparison Graph */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Graph: Billed Water Volume by Customer Class (m³)
                </h4>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comparisonData} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "#94A3B8" }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                      <RTooltip content={(p: any) => <ChartTip {...p} fmt={v => `${v.toLocaleString()} m³ (${((v / billedVolume) * 100).toFixed(1)}% of billed total)`} />} />
                      <Bar dataKey="volume" name="Billed Volume (m³)" radius={[6, 6, 0, 0]}>
                        {comparisonData.map(c => <Cell key={c.name} fill={c.color} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Cross-Class Revenue & Tariff Dynamics */}
          {activeTab === "cross" && (
            <div className="space-y-6">
              {/* Narrative Banner 2 */}
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50/60 rounded-xl p-4 border border-emerald-200/70">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0 mt-0.5">
                    2
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Narrative 2: Why Water Volume Does Not Equal Revenue (Cross-Class Comparison)
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      You might expect a customer class using {objResidential?.volShare || 86.7}% of the water to generate {objResidential?.volShare || 86.7}% of the revenue. But in water utility economics, it doesn't work that way!
                    </p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      <strong className="text-emerald-800 font-semibold">The Social Tariff System:</strong> Residential water is kept affordable (averaging <strong className="text-slate-900">₱{objResidential?.effectiveRate.toFixed(2) || '28.26'}/m³</strong>) because clean water is a basic human necessity. To keep TCWD financially sustainable, Commercial and Government classes pay premium commercial rates (<strong className="text-slate-900">₱{commClass?.effectiveRate.toFixed(2) || '85.27'} to ₱{govClass?.effectiveRate.toFixed(2) || '50.74'}/m³</strong>).
                    </p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      <strong className="text-slate-800">The Big Result:</strong> Commercial, Government, and Semi-Commercial accounts use only <strong className="text-slate-900 font-bold">{nonResVolShare}% of the water</strong>, but generate over <strong className="text-emerald-700 font-bold">{nonResRevShare}% (₱{(nonResRevenue / 1_000_000).toFixed(2)} Million)</strong> of the district's revenue!
                    </p>
                  </div>
                </div>
              </div>

              {/* Side-by-Side Visual Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Graph A: Volume % vs Revenue % */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-xs font-bold text-slate-800">Volume Share % vs. Revenue Share %</h4>
                    <span className="text-[10px] text-slate-400">Class contribution comparison</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mb-4">
                    Compares what percentage of water each class uses against what percentage of money it generates.
                  </p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: -10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#475569" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} unit="%" />
                        <RTooltip content={(p: any) => <ChartTip {...p} fmt={v => `${v}%`} />} />
                        <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                        <Bar dataKey="volShare" name="Share of Water Billed (%)" fill="#0038A8" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="revShare" name="Share of Revenue Generated (%)" fill="#10B981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Graph B: Effective Rate per m³ */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-xs font-bold text-slate-800">Effective Tariff Rate (₱ per m³)</h4>
                    <span className="text-[10px] text-slate-400">Revenue yield per m³</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mb-4">
                    How much revenue TCWD collects per cubic meter of water delivered to each class.
                  </p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={tariffData} layout="vertical" margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} unit="₱" />
                        <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: "#475569" }} axisLine={false} tickLine={false} width={105} />
                        <RTooltip content={(p: any) => <ChartTip {...p} fmt={v => `₱${v.toFixed(2)} / m³`} />} />
                        <ReferenceLine x={avgTariffYield} stroke="#F59E0B" strokeDasharray="3 3" label={{ value: `District Avg: ₱${avgTariffYield.toFixed(2)}`, fill: "#B45309", fontSize: 9, position: "top" }} />
                        <Bar dataKey="effectiveRate" name="Effective Rate (₱/m³)" radius={[0, 6, 6, 0]}>
                          {tariffData.map(c => <Cell key={c.name} fill={c.color} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Plain English Comparison Table */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800">
                    Cross-Class Revenue & Efficiency Summary Table
                  </h4>
                  <span className="text-[11px] text-slate-500">{kpi.latestMonth || "December 2025"}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                      <tr>
                        <th className="py-2.5 px-4">Customer Class</th>
                        <th className="py-2.5 px-4 text-right">Billed Volume</th>
                        <th className="py-2.5 px-4 text-right">Vol Share</th>
                        <th className="py-2.5 px-4 text-right">Total Revenue</th>
                        <th className="py-2.5 px-4 text-right">Rev Share</th>
                        <th className="py-2.5 px-4 text-right">Effective Rate</th>
                        <th className="py-2.5 px-4 text-right">Avg Bill / Acct</th>
                        <th className="py-2.5 px-4">Executive Summary Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {comparisonData.map(c => (
                        <tr key={c.name} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4 font-bold flex items-center gap-2 text-slate-900">
                            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: c.color }} />
                            {c.name}
                          </td>
                          <td className="py-3 px-4 text-right font-mono">{c.volume.toLocaleString()} m³</td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-blue-600">{c.volShare}%</td>
                          <td className="py-3 px-4 text-right font-mono">₱{c.revenue.toLocaleString()}</td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-600">{c.revShare}%</td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">₱{c.effectiveRate.toFixed(2)}/m³</td>
                          <td className="py-3 px-4 text-right font-mono text-slate-700">₱{c.avgBill.toLocaleString()}/mo</td>
                          <td className="py-3 px-4 text-slate-500 text-[11px]">
                            {c.name === "Residential" && `Volume anchor; subsidized rate for ${c.accounts.toLocaleString()} households`}
                            {c.name === "Commercial" && `High-tariff cross-subsidy; pays ${(c.effectiveRate / (objResidential?.effectiveRate || 1)).toFixed(2)}× residential rate`}
                            {c.name === "Government" && `Highest revenue yield; ₱${c.avgBill.toLocaleString()}/mo bill per connection`}
                            {c.name === "Semi-Commercial" && "Neighborhood retail and small family enterprise rate"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Head-to-Head Class Comparison */}
          {activeTab === "compare" && (
            <div className="space-y-6">
              {/* Presets and Selectors */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <Scale size={14} className="text-[#0038A8]" /> Choose Two Classes to Compare Head-to-Head
                  </h4>
                  {/* Quick preset buttons */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] text-slate-400 font-medium">Quick Presets:</span>
                    <button
                      onClick={() => { setClassA("Residential"); setClassB("Commercial") }}
                      className="text-[11px] px-2 py-1 rounded bg-white border border-slate-200 hover:border-[#0038A8] text-slate-700 transition-colors"
                    >
                      Residential vs Commercial
                    </button>
                    <button
                      onClick={() => { setClassA("Residential"); setClassB("Government") }}
                      className="text-[11px] px-2 py-1 rounded bg-white border border-slate-200 hover:border-[#0038A8] text-slate-700 transition-colors"
                    >
                      Residential vs Government
                    </button>
                    <button
                      onClick={() => { setClassA("Commercial"); setClassB("Government") }}
                      className="text-[11px] px-2 py-1 rounded bg-white border border-slate-200 hover:border-[#0038A8] text-slate-700 transition-colors"
                    >
                      Commercial vs Government
                    </button>
                    <button
                      onClick={() => { setClassA("Commercial"); setClassB("Semi-Commercial") }}
                      className="text-[11px] px-2 py-1 rounded bg-white border border-slate-200 hover:border-[#0038A8] text-slate-700 transition-colors"
                    >
                      Commercial vs Semi-Comm.
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Class A (Base)</label>
                    <select
                      value={classA}
                      onChange={e => setClassA(e.target.value)}
                      className="w-full text-xs font-semibold p-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0038A8]/20 focus:border-[#0038A8]"
                    >
                      {CUSTOMER_CLASS.map(c => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Class B (Compare Against)</label>
                    <select
                      value={classB}
                      onChange={e => setClassB(e.target.value)}
                      className="w-full text-xs font-semibold p-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0038A8]/20 focus:border-[#0038A8]"
                    >
                      {CUSTOMER_CLASS.map(c => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Head-to-Head Comparison Card Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Class A Card */}
                <div className="p-5 rounded-xl border-2 bg-white" style={{ borderColor: objA.color }}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: objA.color }} />
                    <h3 className="text-base font-bold text-slate-900">{objA.name}</h3>
                  </div>
                  <div className="space-y-3 mt-4 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Monthly Billed Volume</span>
                      <span className="text-lg font-bold font-mono text-slate-900">{objA.volume.toLocaleString()} m³</span>
                      <span className="text-[10px] text-blue-600 block">{objA.volShare}% of total billed water</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Monthly Billed Revenue</span>
                      <span className="text-lg font-bold font-mono text-emerald-600">₱{objA.revenue.toLocaleString()}</span>
                      <span className="text-[10px] text-emerald-600 block">{objA.revShare}% of total revenue</span>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex justify-between">
                      <span className="text-slate-500">Effective Rate:</span>
                      <span className="font-bold font-mono text-slate-900">₱{objA.effectiveRate.toFixed(2)}/m³</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Avg Consumption / Acct:</span>
                      <span className="font-bold font-mono text-slate-900">{objA.avgVol} m³/mo</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Avg Monthly Bill:</span>
                      <span className="font-bold font-mono text-slate-900">₱{objA.avgBill.toLocaleString()}/mo</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Active Accounts:</span>
                      <span className="font-bold font-mono text-slate-900">{objA.accounts.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Multiplier / Comparison Delta Column */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/80 flex flex-col justify-center space-y-4 text-xs">
                  <div className="text-center pb-2 border-b border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Head-to-Head Ratio</span>
                    <span className="text-xs font-semibold text-slate-700">{objA.name} vs. {objB.name}</span>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-slate-200 text-center">
                    <span className="text-[10px] text-slate-400 block font-medium">Volume Multiplier</span>
                    <span className="text-base font-bold font-mono text-[#0038A8]">
                      {Number(volRatio) >= 1 ? `${volRatio}× more` : `${(1 / Number(volRatio)).toFixed(1)}× less`}
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {objA.volume > objB.volume ? `${objA.name} consumes more` : `${objB.name} consumes more`}
                    </span>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-slate-200 text-center">
                    <span className="text-[10px] text-slate-400 block font-medium">Revenue Multiplier</span>
                    <span className="text-base font-bold font-mono text-emerald-600">
                      {Number(revRatio) >= 1 ? `${revRatio}× more` : `${(1 / Number(revRatio)).toFixed(1)}× less`}
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {objA.revenue > objB.revenue ? `${objA.name} earns more` : `${objB.name} earns more`}
                    </span>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-slate-200 text-center">
                    <span className="text-[10px] text-slate-400 block font-medium">Tariff Rate Difference</span>
                    <span className="text-base font-bold font-mono text-purple-700">
                      ₱{Math.abs(objA.effectiveRate - objB.effectiveRate).toFixed(2)}/m³
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {objA.effectiveRate > objB.effectiveRate ? `${objA.name} rate is higher` : `${objB.name} rate is higher`}
                    </span>
                  </div>
                </div>

                {/* Class B Card */}
                <div className="p-5 rounded-xl border-2 bg-white" style={{ borderColor: objB.color }}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: objB.color }} />
                    <h3 className="text-base font-bold text-slate-900">{objB.name}</h3>
                  </div>
                  <div className="space-y-3 mt-4 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Monthly Billed Volume</span>
                      <span className="text-lg font-bold font-mono text-slate-900">{objB.volume.toLocaleString()} m³</span>
                      <span className="text-[10px] text-blue-600 block">{objB.volShare}% of total billed water</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Monthly Billed Revenue</span>
                      <span className="text-lg font-bold font-mono text-emerald-600">₱{objB.revenue.toLocaleString()}</span>
                      <span className="text-[10px] text-emerald-600 block">{objB.revShare}% of total revenue</span>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex justify-between">
                      <span className="text-slate-500">Effective Rate:</span>
                      <span className="font-bold font-mono text-slate-900">₱{objB.effectiveRate.toFixed(2)}/m³</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Avg Consumption / Acct:</span>
                      <span className="font-bold font-mono text-slate-900">{objB.avgVol} m³/mo</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Avg Monthly Bill:</span>
                      <span className="font-bold font-mono text-slate-900">₱{objB.avgBill.toLocaleString()}/mo</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Active Accounts:</span>
                      <span className="font-bold font-mono text-slate-900">{objB.accounts.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dynamic Plain-English Narrative between Class A and Class B */}
              <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-5">
                <h4 className="text-xs font-bold text-blue-900 mb-2 flex items-center gap-1.5">
                  <Info size={14} className="text-[#0038A8]" /> Executive Story: {objA.name} vs. {objB.name}
                </h4>
                <div className="text-xs text-slate-700 space-y-2 leading-relaxed">
                  {classA === classB ? (
                    <p>Please select two different customer classes above to see their comparative narrative.</p>
                  ) : (
                    <>
                      <p>
                        • <strong>Water Volume Ratio:</strong> {objA.name} accounts consume{" "}
                        <strong>{objA.volume.toLocaleString()} m³</strong> ({objA.volShare}%) compared to {objB.name}'s{" "}
                        <strong>{objB.volume.toLocaleString()} m³</strong> ({objB.volShare}%). That makes {objA.name}{" "}
                        <strong>{volRatio}×</strong> the water demand of {objB.name}.
                      </p>
                      <p>
                        • <strong>Revenue Generation:</strong> {objA.name} contributes{" "}
                        <strong>₱{objA.revenue.toLocaleString()}</strong> ({objA.revShare}% of district total) versus {objB.name}'s{" "}
                        <strong>₱{objB.revenue.toLocaleString()}</strong> ({objB.revShare}%).
                      </p>
                      <p>
                        • <strong>Rate & Billing Dynamics:</strong> {objA.name} pays an average effective tariff of{" "}
                        <strong>₱{objA.effectiveRate.toFixed(2)}/m³</strong>, while {objB.name} pays{" "}
                        <strong>₱{objB.effectiveRate.toFixed(2)}/m³</strong> (a difference of ₱{Math.abs(objA.effectiveRate - objB.effectiveRate).toFixed(2)}/m³).
                        Consequently, the average monthly bill for a {objA.name} customer is{" "}
                        <strong>₱{objA.avgBill.toLocaleString()}</strong> vs. <strong>₱{objB.avgBill.toLocaleString()}</strong> for a {objB.name} customer.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <HelpCircle size={13} className="text-slate-400" />
            <span>Tariff structure complies with LWUA regulatory guidelines</span>
          </div>
          <div className="flex items-center gap-2">
            {onNavigate && (
              <button
                onClick={() => {
                  onClose()
                  onNavigate("descriptive")
                }}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors"
              >
                Open in Descriptive Screen →
              </button>
            )}
            <button
              onClick={onClose}
              className="text-xs font-semibold px-4 py-1.5 rounded-lg bg-[#0038A8] text-white hover:bg-[#002D80] transition-colors shadow-xs"
            >
              Done / Close
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}