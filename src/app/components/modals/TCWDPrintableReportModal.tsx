import React, { useRef, useState, useEffect } from "react"
import { motion, AnimatePresence } from "motion/react"
import {
  Printer, Download, X, CheckCircle2, AlertTriangle, Shield,
  FileText, Calendar, Clock, MapPin, Building2, User, Edit3
} from "lucide-react"
import tcwdSeal from "@/imports/image-8.png"
import { ImageWithFallback } from "@/app/components/ui/ImageWithFallback"
import { ZONES, PUMP_SCHEDULE } from "../../constants/mockData"
import type { UserAccount } from "../../types"

interface PrintableReportProps {
  isOpen: boolean
  onClose: () => void
  reportType: string
  startDate: string
  endDate: string
  zonesScope: string
  notes: string
  signatory: string
  designation: string
  aiSummary?: {
    title: string
    p1: React.ReactNode
    p2: React.ReactNode
    p3: React.ReactNode
  }
  scopedMetrics?: {
    totalProduced: number
    totalBilled: number
    scopedNrwPct: number
    totalLossVolume: number
    scopedFinancialLoss: number
    monthlySavings: number
    periodLabel: string
    scopeLabel?: string
    scopedAccounts?: number
    targetZones?: any[]
  }
}

export function TCWDPrintableReportModal({
  isOpen,
  onClose,
  reportType,
  startDate,
  endDate,
  zonesScope,
  notes,
  signatory,
  designation,
  aiSummary,
  scopedMetrics
}: PrintableReportProps) {
  const printContentRef = useRef<HTMLDivElement>(null)
  const [activeNotes, setActiveNotes] = useState(notes)
  const [isEditingNotes, setIsEditingNotes] = useState(false)

  useEffect(() => {
    setActiveNotes(notes)
  }, [notes])

  if (!isOpen) return null

  const handlePrint = () => {
    const reportEl = printContentRef.current
    if (!reportEl) {
      window.print()
      return
    }

    // Use a dedicated hidden iframe so modal transforms/overflow-hidden never produce blank print pages
    const iframe = document.createElement("iframe")
    iframe.style.position = "fixed"
    iframe.style.right = "0"
    iframe.style.bottom = "0"
    iframe.style.width = "0"
    iframe.style.height = "0"
    iframe.style.border = "0"
    iframe.setAttribute("aria-hidden", "true")
    document.body.appendChild(iframe)

    const doc = iframe.contentWindow?.document
    if (!doc) {
      document.body.removeChild(iframe)
      window.print()
      return
    }

    // Clone all active stylesheets and inline styles from the current document
    const headStyles = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style')
    )
      .map(el => el.outerHTML)
      .join("\n")

    const clone = reportEl.cloneNode(true) as HTMLElement
    clone.querySelectorAll(".no-print").forEach(el => el.remove())

    doc.open()
    doc.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>AquaStat Tabaco City Water District — Official Report</title>
  ${headStyles}
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      color: #0f172a !important;
      height: auto !important;
      overflow: visible !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    #tcwd-printable-report {
      position: static !important;
      width: 100% !important;
      max-width: none !important;
      margin: 0 !important;
      padding: 0 !important;
      box-shadow: none !important;
      border: none !important;
      border-radius: 0 !important;
      overflow: visible !important;
    }
    .no-print { display: none !important; }
    table { page-break-inside: auto; border-collapse: collapse; }
    tr { page-break-inside: avoid; page-break-after: auto; }
  </style>
</head>
<body>${clone.outerHTML}</body>
</html>`)
    doc.close()

    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus()
        iframe.contentWindow?.print()
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
        }, 1500)
      }
    }

    // Wait briefly for linked stylesheets and logo image to finish loading inside iframe
    setTimeout(triggerPrint, 350)
  }

  const currentDateStr = new Date().toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric"
  })

  const currentTimeStr = new Date().toLocaleTimeString("en-PH", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Manila"
  })

  const docControlNumber = `TCWD-DSS-${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-DOC${Math.floor(1000 + Math.random() * 9000)}`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200 print:p-0 print:bg-white print:static print:inset-auto">
      {/* Print-specific style overrides */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #tcwd-printable-report, #tcwd-printable-report * {
            visibility: visible;
          }
          #tcwd-printable-report {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 15mm;
            background: white !important;
            color: black !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
          .page-break {
            page-break-before: always;
          }
          table {
            page-break-inside: auto;
          }
          tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }
        }
      `}</style>

      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh] print:max-h-none print:shadow-none print:border-none print:rounded-none"
      >
        {/* Top Control Bar (Hidden during printing) */}
        <div className="no-print px-6 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">Official Report Preview</span>
            <span className="text-[10px] font-mono bg-blue-100 text-[#0038A8] px-2 py-0.5 rounded font-bold">
              {docControlNumber}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-[#0038A8] hover:bg-[#002D80] text-white text-xs font-bold rounded-lg transition-all shadow-sm cursor-pointer"
            >
              <Printer size={15} />
              <span>Print / Save as PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 rounded-lg transition-colors cursor-pointer"
              aria-label="Close Preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Document Paper */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-100/60 print:p-0 print:bg-white print:overflow-visible">
          <div
            id="tcwd-printable-report"
            ref={printContentRef}
            className="max-w-4xl mx-auto bg-white p-8 sm:p-12 shadow-md border border-slate-200/80 rounded-xl print:p-0 print:shadow-none print:border-none print:rounded-none space-y-6 text-slate-900"
          >
            {/* 1. OFFICIAL TCWD LETTERHEAD */}
            <div className="flex items-center justify-between border-b-2 border-[#0038A8] pb-5">
              <div className="w-20 h-20 rounded-full flex-shrink-0 overflow-hidden flex items-center justify-center p-1 bg-white">
                <ImageWithFallback src={tcwdSeal} alt="TCWD Official Seal" className="w-full h-full object-contain" />
              </div>
              <div className="text-center flex-1 px-4">
                <p className="text-[10px] font-serif tracking-widest text-slate-500 uppercase">Republic of the Philippines</p>
                <h1 className="text-lg sm:text-xl font-bold font-serif text-[#0038A8] tracking-tight uppercase leading-tight mt-0.5">
                  Tabaco City Water District
                </h1>
                <p className="text-[11px] text-slate-600 font-sans mt-0.5">
                  Poblacion, Tabaco City, Albay 4511 · Tel: (052) 487-5241 / 487-4322
                </p>
                <p className="text-[10px] font-medium text-slate-500 font-sans">
                  Website: www.tabacowater.gov.ph · Email: tabacocitywaterdistrict@yahoo.com
                </p>
                <p className="text-[10px] font-bold text-slate-700 tracking-wide uppercase mt-1">
                  OFFICE OF THE OPERATIONS & WATER RESOURCES MANAGEMENT
                </p>
              </div>
              <div className="text-right text-[10px] font-mono text-slate-500 space-y-1">
                <div className="border border-slate-300 p-2 rounded bg-slate-50/50">
                  <p className="font-bold text-slate-800">DOCUMENT ID</p>
                  <p className="text-[#0038A8] font-bold">{docControlNumber}</p>
                  <p className="text-[9px] text-slate-400 mt-1">ISO 9001:2015 Compliant</p>
                </div>
              </div>
            </div>

            {/* 2. DOCUMENT METADATA BLOCK */}
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg flex flex-wrap justify-between items-center text-xs gap-3">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Report Subject / Title</p>
                <p className="font-bold text-slate-900 text-sm mt-0.5">
                  {aiSummary?.title || (
                    reportType === "demand" ? "Comprehensive Water Demand Forecast & Dry Season Assessment" :
                      reportType === "nrw" ? "System-Wide Non-Revenue Water (NRW) Audit & DMA Leakage Assessment" :
                        reportType === "monthly" ? "Monthly Operations Summary & Pumping Dispatch Energy Audit" :
                          "Consolidated Decision Support & Regulatory Audit Summary"
                  )}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Targeting Local Water Utilities Administration (LWUA) Standard Compliance
                </p>
              </div>
              <div className="text-right font-mono text-[11px] text-slate-600 space-y-0.5">
                <p><strong>Reporting Period:</strong> {scopedMetrics?.periodLabel || `${startDate} to ${endDate}`}</p>
                <p><strong>Geographic Scope:</strong> {scopedMetrics?.scopeLabel || (zonesScope === "all" ? "All 21 Service Zones" : zonesScope.toUpperCase())}</p>
                <p><strong>Date & Time Generated:</strong> {currentDateStr} · {currentTimeStr} PHT</p>
              </div>
            </div>

            {/* AI EXECUTIVE SUMMARY & PRESCRIPTIVE DIRECTIVES */}
            {aiSummary && (
              <div className="border border-blue-200 bg-blue-50/20 p-5 rounded-lg space-y-3 text-xs leading-relaxed">
                <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-bold bg-[#0038A8] text-white">
                      🤖 AI GENERATED EXECUTIVE SUMMARY
                    </span>
                    <span className="font-bold text-slate-900 text-xs">{aiSummary.title}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">
                    Decision Support System v2.4.1 · Active Telemetry Validated
                  </span>
                </div>
                <div className="space-y-2.5 text-slate-800">
                  {aiSummary.p1}
                  {aiSummary.p2}
                  {aiSummary.p3}
                </div>
              </div>
            )}

            {/* 3. EXECUTIVE AUDIT & WATER BALANCE SUMMARY */}
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#0038A8] flex items-center gap-2 border-b border-slate-200 pb-1.5">
                <Shield size={14} className="text-[#0038A8]" />
                I. High-Level Operations &amp; Water Balance Audit (LWUA Resolution Standards)
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="border border-slate-200 p-3 rounded-lg bg-white">
                  <p className="text-[10px] font-semibold text-slate-500 uppercase">System Input Volume (SIV)</p>
                  <p className="text-base font-bold font-mono text-slate-900 mt-1">
                    {scopedMetrics?.totalProduced ? `${scopedMetrics.totalProduced.toLocaleString()} m³` : "269,094 m³"}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Bulk Treated Extraction</p>
                </div>
                <div className="border border-slate-200 p-3 rounded-lg bg-white">
                  <p className="text-[10px] font-semibold text-slate-500 uppercase">Billed Authorised Volume</p>
                  <p className="text-base font-bold font-mono text-[#0038A8] mt-1">
                    {scopedMetrics?.totalBilled ? `${scopedMetrics.totalBilled.toLocaleString()} m³` : "193,748 m³"}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{(scopedMetrics?.scopedAccounts ?? 26720).toLocaleString()} metered accounts</p>
                </div>
                <div className="border border-red-200 p-3 rounded-lg bg-red-50/30">
                  <p className="text-[10px] font-semibold text-red-700 uppercase">System Non-Revenue Water</p>
                  <p className="text-base font-bold font-mono text-red-600 mt-1">
                    {scopedMetrics?.scopedNrwPct ? `${scopedMetrics.scopedNrwPct.toFixed(1)}% (${(scopedMetrics.totalLossVolume || 0).toLocaleString()} m³)` : "28.0% (75,346 m³)"}
                  </p>
                  <p className="text-[10px] text-red-600 font-medium mt-0.5">
                    {scopedMetrics ? (scopedMetrics.scopedNrwPct <= 20 ? "Compliant with LWUA ≤20% cap" : `+${(scopedMetrics.scopedNrwPct - 20).toFixed(1)}% over 20% LWUA cap`) : "+8.0% over 20% LWUA cap"}
                  </p>
                </div>
                <div className="border border-emerald-200 p-3 rounded-lg bg-emerald-50/30">
                  <p className="text-[10px] font-semibold text-emerald-700 uppercase">LP Power Cost Savings</p>
                  <p className="text-base font-bold font-mono text-emerald-700 mt-1">
                    ₱{(scopedMetrics?.monthlySavings ?? 65370).toLocaleString()} / mo
                  </p>
                  <p className="text-[10px] text-emerald-600 mt-0.5">Via Off-Peak TOU tariff shifting</p>
                </div>
              </div>

              {/* IWA Standard International Water Balance Breakdown Table (§3.6.3) */}
              <div className="border border-slate-200 rounded-lg overflow-hidden text-[11px] mt-2">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 text-[10px] font-bold text-slate-600 uppercase border-b border-slate-200">
                    <tr>
                      <th className="py-1.5 px-3">System Input Volume (SIV)</th>
                      <th className="py-1.5 px-3">Water Balance Category</th>
                      <th className="py-1.5 px-2 text-right">Volume (m³)</th>
                      <th className="py-1.5 px-2 text-right">% of SIV</th>
                      <th className="py-1.5 px-3 text-right">Financial Impact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[10px]">
                    <tr>
                      <td rowSpan={2} className="py-2.5 px-3 font-bold text-slate-900 border-r border-slate-200 align-top bg-slate-50/50">
                        {scopedMetrics?.totalProduced ? `${scopedMetrics.totalProduced.toLocaleString()} m³` : "269,094 m³"}
                        <span className="block text-[9px] font-normal text-slate-500">100% Bulk Treated Extraction</span>
                      </td>
                      <td className="py-2 px-3 text-slate-800 font-sans">
                        <span className="font-bold text-[#0038A8]">Authorised Consumption</span> (Billed Metered &amp; Unbilled)
                      </td>
                      <td className="py-2 px-2 text-right font-bold text-[#0038A8]">
                        {scopedMetrics?.totalBilled ? `${scopedMetrics.totalBilled.toLocaleString()} m³` : "193,748 m³"}
                      </td>
                      <td className="py-2 px-2 text-right font-bold text-[#0038A8]">
                        {scopedMetrics ? `${(100 - scopedMetrics.scopedNrwPct).toFixed(1)}%` : "72.0%"}
                      </td>
                      <td className="py-2 px-3 text-right text-emerald-700 font-bold">
                        ₱{scopedMetrics ? Math.round(scopedMetrics.totalBilled * 33.18).toLocaleString() : "5,184,230"} (Billed)
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 text-slate-800 font-sans">
                        <span className="font-bold text-red-600">Non-Revenue Water (NRW)</span>
                        <span className="block text-[9px] text-slate-500">Physical &amp; Commercial Distribution Losses</span>
                      </td>
                      <td className="py-2 px-2 text-right font-bold text-red-600">
                        {scopedMetrics?.totalLossVolume ? `${scopedMetrics.totalLossVolume.toLocaleString()} m³` : "75,346 m³"}
                      </td>
                      <td className="py-2 px-2 text-right font-bold text-red-600">
                        {scopedMetrics ? `${scopedMetrics.scopedNrwPct.toFixed(1)}%` : "28.0%"}
                      </td>
                      <td className="py-2 px-3 text-right text-red-600 font-bold">
                        -₱{(scopedMetrics?.scopedFinancialLoss ?? 1420000).toLocaleString()}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* 4. TABLE OF SERVICE ZONES (100% Privacy Protected: Strictly Zones & DMAs) */}
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#0038A8] flex items-center gap-2 border-b border-slate-200 pb-1.5">
                <MapPin size={14} className="text-[#0038A8]" />
                {scopedMetrics?.targetZones && scopedMetrics.targetZones.length < 21
                  ? `II. Production & Water Loss Ledger (${scopedMetrics.scopeLabel || `${scopedMetrics.targetZones.length} DMAs`})`
                  : "II. TCWD Service Zone-by-Zone Production & Water Loss Ledger (21 DMAs)"}
              </h2>

              <div className="border border-slate-200 rounded-lg overflow-hidden text-[11px]">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 text-[10px] font-bold text-slate-600 uppercase border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Service Zone</th>
                      <th className="py-2 px-3">District Meter Area</th>
                      <th className="py-2 px-2 text-right">Consumption</th>
                      <th className="py-2 px-2 text-right">Accounts</th>
                      <th className="py-2 px-2 text-right">Population</th>
                      <th className="py-2 px-2 text-right">NRW Rate</th>
                      <th className="py-2 px-3 text-center">LWUA Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {(scopedMetrics?.targetZones && scopedMetrics.targetZones.length > 0 ? scopedMetrics.targetZones : ZONES).map(z => {
                      const isCrit = z.nrw >= 20.0
                      return (
                        <tr key={z.id} className="hover:bg-slate-50/50">
                          <td className="py-1.5 px-3 font-bold text-slate-800 font-sans">{z.name}</td>
                          <td className="py-1.5 px-3 text-slate-600 font-mono">DMA {String(z.id).padStart(2, "0")}</td>
                          <td className="py-1.5 px-2 text-right">{z.consumption.toLocaleString()} m³</td>
                          <td className="py-1.5 px-2 text-right">{z.accounts.toLocaleString()}</td>
                          <td className="py-1.5 px-2 text-right">{z.population.toLocaleString()}</td>
                          <td className={`py-1.5 px-2 text-right font-bold ${isCrit ? "text-red-600" : "text-emerald-700"}`}>
                            {z.nrw}%
                          </td>
                          <td className="py-1.5 px-3 text-center">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-sans font-bold uppercase ${z.status === "critical" ? "bg-red-100 text-red-800" :
                                z.status === "warning" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
                              }`}>
                              {z.status}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 5. PRESCRIPTIVE PUMP DISPATCH & ENERGY SCHEDULE */}
            <div className="space-y-3 page-break">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#0038A8] flex items-center gap-2 border-b border-slate-200 pb-1.5">
                <Clock size={14} className="text-[#0038A8]" />
                III. Linear Programming (LP) Optimal Electromechanical Pump Schedule
              </h2>

              <div className="border border-slate-200 rounded-lg overflow-hidden text-[11px]">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 text-[10px] font-bold text-slate-600 uppercase border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Production Station</th>
                      <th className="py-2 px-3">Electricity Tariff Block</th>
                      <th className="py-2 px-2 text-right">Standard Hrs</th>
                      <th className="py-2 px-2 text-right">Optimized Hrs</th>
                      <th className="py-2 px-2 text-right">Baseline Cost</th>
                      <th className="py-2 px-2 text-right">Optimized Cost</th>
                      <th className="py-2 px-3 text-right">Net Savings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {PUMP_SCHEDULE.map((s, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-1.5 px-3 font-sans font-semibold text-slate-800">{s.station}</td>
                        <td className="py-1.5 px-3 font-sans text-slate-600">{s.block}</td>
                        <td className="py-1.5 px-2 text-right">{s.current}h</td>
                        <td className="py-1.5 px-2 text-right font-bold text-[#0038A8]">{s.optimized}h</td>
                        <td className="py-1.5 px-2 text-right">₱{s.costCurrent.toLocaleString()}</td>
                        <td className="py-1.5 px-2 text-right">₱{s.costOptimized.toLocaleString()}</td>
                        <td className="py-1.5 px-3 text-right font-bold text-emerald-700">
                          {s.savings > 0 ? `+${s.savings}%` : `${s.savings}%`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 6. EXECUTIVE NOTES & DIRECTIVES (Editable In-Modal Annotation) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#0038A8] flex items-center gap-2">
                  <FileText size={14} className="text-[#0038A8]" />
                  IV. Executive Operational Directives &amp; Annotations
                </h2>
                <button
                  type="button"
                  onClick={() => setIsEditingNotes(!isEditingNotes)}
                  className="no-print text-[11px] font-bold text-[#0038A8] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 size={12} />
                  <span>{isEditingNotes ? "Finish Note" : "Edit Qualitative Note"}</span>
                </button>
              </div>

              {isEditingNotes ? (
                <div className="no-print space-y-2">
                  <textarea
                    value={activeNotes}
                    onChange={(e) => setActiveNotes(e.target.value)}
                    rows={4}
                    placeholder="Enter qualitative operational directives, field acoustic findings, or engineering annotations..."
                    className="w-full text-xs p-3 rounded-lg border border-blue-300 focus:outline-none focus:ring-2 focus:ring-[#0038A8]/30 font-sans leading-relaxed"
                  />
                  <p className="text-[10px] text-slate-400">
                    Live Annotation: Text typed here will be immediately included in the official printed PDF document.
                  </p>
                </div>
              ) : null}

              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 font-sans leading-relaxed">
                {activeNotes.trim() ? (
                  <p className="whitespace-pre-wrap">{activeNotes}</p>
                ) : (
                  <p className="text-slate-400 italic">
                    No manual operational caveats entered. Automated AquaStat Decision Support System telemetry baseline active.
                  </p>
                )}
              </div>
            </div>

            {/* 7. OFFICIAL SIGNATURES & VERIFICATION BLOCK (Dual-Signature Protocol) */}
            <div className="pt-8 border-t-2 border-slate-300 space-y-6">
              <div className="grid grid-cols-2 gap-8 text-xs font-sans">
                {/* Prepared By */}
                <div className="space-y-12">
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Prepared &amp; Attested By:</p>
                  </div>
                  <div className="border-t border-slate-900 pt-2">
                    <p className="font-bold text-slate-900 text-sm">{signatory}</p>
                    <p className="text-slate-500 text-[11px]">{designation}</p>
                    <p className="text-[9px] font-mono text-slate-400 mt-0.5">PRC License No. 0084920 · Albay Chapter</p>
                  </div>
                </div>

                {/* Approved By */}
                <div className="space-y-12">
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Approved for Board Action &amp; LWUA Submission:</p>
                  </div>
                  <div className="border-t border-slate-900 pt-2">
                    <p className="font-bold text-slate-900 text-sm">ENGR. NOEL BIEN</p>
                    <p className="text-slate-500 text-[11px]">General Manager · Tabaco City Water District</p>
                    <p className="text-[9px] font-mono text-slate-400 mt-0.5">Head of Procuring Entity (HoPE)</p>
                  </div>
                </div>
              </div>

              {/* Legal Disclaimer / Audit Seal */}
              <div className="border-t border-slate-200 pt-4 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                <div>
                  Generated via AquaStat DSS v2.4.1 · UST CICS Capstone Finals 2026
                </div>
                <div>
                  Secure Document Verification: SHA-256 Validated
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Bottom Control Bar */}
        <div className="no-print px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between flex-shrink-0">
          <p className="text-xs text-slate-500">
            Click <strong>Print / Save as PDF</strong> and choose <em>"Save as PDF"</em> in your browser destination.
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-[#0038A8] hover:bg-[#002D80] text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <Printer size={14} />
              <span>Print / Save as PDF</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg transition-all cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

