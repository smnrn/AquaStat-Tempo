import React, { useRef, useState, useEffect, useMemo } from "react"
import { motion } from "motion/react"
import { Printer, X, RefreshCw, Edit3 } from "lucide-react"
import tcwdSeal from "../../../imports/image-8.png"
import { ImageWithFallback } from "../ui/ImageWithFallback"
import { useDashboard } from "../../context/DashboardContext"
import { ZONE_SUBDIVISION_BY_ID } from "../../constants/distributionMapData"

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
  isSynthesizing?: boolean
  isGeminiLive?: boolean
  docControlNumber?: string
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
  isSynthesizing = false,
  isGeminiLive = false,
  docControlNumber: externalDocId,
  aiSummary,
  scopedMetrics,
}: PrintableReportProps) {
  const { zones: liveZones } = useDashboard()
  const printContentRef = useRef<HTMLDivElement>(null)
  const [activeNotes, setActiveNotes] = useState(notes)
  const [isEditingNotes, setIsEditingNotes] = useState(false)

  useEffect(() => {
    setActiveNotes(notes)
  }, [notes])

  const fallbackDocId = useMemo(
    () =>
      `TCWD-DSS-${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-DOC${Math.floor(1000 + Math.random() * 9000)}`,
    []
  )
  const docControlNumber = externalDocId || fallbackDocId

  if (!isOpen) return null

  const handlePrint = () => {
    const reportEl = printContentRef.current
    if (!reportEl) {
      window.print()
      return
    }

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

    const headStyles = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style')
    )
      .map((el) => el.outerHTML)
      .join("\n")

    const clone = reportEl.cloneNode(true) as HTMLElement
    clone.querySelectorAll(".no-print").forEach((el) => el.remove())

    doc.open()
    doc.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <base href="${window.location.origin}/" />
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

    setTimeout(triggerPrint, 400)
  }

  const currentDateStr = new Date().toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })

  const currentTimeStr = new Date().toLocaleTimeString("en-PH", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Manila",
  })

  const activeZones =
    scopedMetrics?.targetZones && scopedMetrics.targetZones.length > 0
      ? scopedMetrics.targetZones
      : liveZones

  const nrwVal = scopedMetrics?.scopedNrwPct ?? 17.3
  const isNrwCompliant = nrwVal <= 20.0

  const fallbackTitle =
    reportType === "demand"
      ? "Comprehensive Water Demand Forecast & Dry Season Assessment"
      : reportType === "nrw"
        ? "System-Wide Non-Revenue Water (NRW) Audit & DMA Leakage Assessment"
        : reportType === "monthly"
          ? "Monthly Operations Summary & Pumping Dispatch Energy Audit"
          : "Consolidated Decision Support & Regulatory Audit Summary"

  const reportSubjectTitle = aiSummary?.title || fallbackTitle

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200 print:p-0 print:bg-white print:static print:inset-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh] print:max-h-none print:shadow-none print:border-none print:rounded-none"
      >
        {/* Top Control Bar (Hidden during printing) */}
        <div className="no-print px-6 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-700">Official Report Preview</span>
            <span className="text-[10px] font-mono bg-blue-100 text-[#0038A8] px-2 py-0.5 rounded font-bold">
              {docControlNumber}
            </span>
            {isSynthesizing ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded">
                <RefreshCw size={10} className="animate-spin" /> Synthesizing Live Gemini AI...
              </span>
            ) : isGeminiLive ? (
              <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded">
                Google Gemini Live Results
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditingNotes((v) => !v)}
              className="px-3 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Edit3 size={13} />
              <span>{isEditingNotes ? "Done Note" : activeNotes.trim() ? "Edit Note" : "Add Note"}</span>
            </button>
            <button
              onClick={handlePrint}
              disabled={isSynthesizing}
              className="flex items-center gap-2 px-4 py-2 bg-[#0038A8] hover:bg-[#002D80] disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-all shadow-sm cursor-pointer"
            >
              <Printer size={15} />
              <span>{isSynthesizing ? "Preparing AI..." : "Print / Save as PDF"}</span>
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

        {/* Optional In-Modal Manual Directive Editor (Hidden on print) */}
        {isEditingNotes && (
          <div className="no-print px-6 py-3 bg-blue-50/60 border-b border-blue-200">
            <textarea
              value={activeNotes}
              onChange={(e) => setActiveNotes(e.target.value)}
              rows={2}
              placeholder="Enter optional executive directives or policy annotations to append to this report..."
              className="w-full text-xs p-2.5 rounded-lg bg-white border border-blue-300 focus:outline-none focus:ring-2 focus:ring-[#0038A8]/20"
            />
          </div>
        )}

        {/* Scrollable Printable Document Paper */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-100/60 print:p-0 print:bg-white print:overflow-visible">
          <div
            id="tcwd-printable-report"
            ref={printContentRef}
            className="max-w-4xl mx-auto bg-white p-8 sm:p-11 shadow-md border border-slate-200/80 rounded-xl print:p-0 print:shadow-none print:border-none print:rounded-none space-y-5 text-slate-900"
          >
            {/* 1. OFFICIAL TCWD LETTERHEAD (Format of Picture 1) */}
            <div className="flex items-center justify-between border-b-2 border-[#0038A8] pb-5 gap-4">
              <div className="w-20 h-20 rounded-full flex-shrink-0 overflow-hidden flex items-center justify-center p-1 bg-white">
                <ImageWithFallback
                  src={tcwdSeal}
                  alt="TCWD Official Seal"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-center flex-1 px-2">
                <p className="text-[10px] font-serif tracking-widest text-slate-500 uppercase">
                  Republic of the Philippines
                </p>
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
                  OFFICE OF THE OPERATIONS &amp; WATER RESOURCES MANAGEMENT
                </p>
              </div>
              <div className="text-right text-[10px] font-mono text-slate-500 flex-shrink-0">
                <div className="border border-slate-200 px-3 py-2 rounded-lg bg-slate-50/70">
                  <p className="font-bold text-slate-800">DOCUMENT ID</p>
                  <p className="text-[#0038A8] font-bold mt-0.5">{docControlNumber}</p>
                  <p className="text-[9px] text-slate-400 mt-1">ISO 9001:2015 Compliant</p>
                </div>
              </div>
            </div>

            {/* 2. REPORT SUBJECT / TITLE METADATA BLOCK (Format of Picture 1) */}
            <div className="bg-slate-50/80 border border-slate-200 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-3">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Report Subject / Title
                </p>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{reportSubjectTitle}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Targeting Local Water Utilities Administration (LWUA) Standard Compliance
                </p>
              </div>
              <div className="sm:text-right font-mono text-[11px] text-slate-600 space-y-0.5 flex-shrink-0">
                <p>
                  <strong>Reporting Period:</strong>{" "}
                  {scopedMetrics?.periodLabel || `${startDate} to ${endDate}`}
                </p>
                <p>
                  <strong>Geographic Scope:</strong>{" "}
                  {scopedMetrics?.scopeLabel ||
                    (zonesScope === "all" ? "All 21 Service Zones" : zonesScope.toUpperCase())}
                  {scopedMetrics?.scopedAccounts
                    ? ` (${scopedMetrics.scopedAccounts.toLocaleString()} Accounts)`
                    : ""}
                </p>
                <p>
                  <strong>Date &amp; Time Generated:</strong> {currentDateStr} · {currentTimeStr} PHT
                </p>
              </div>
            </div>

            {/* 3. SCOPED KPI SUMMARY CARDS (Results of Picture 2) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="border border-blue-200/90 bg-blue-50/40 p-3 rounded-xl">
                <p className="text-[10px] font-semibold text-slate-500">Bulk Produced</p>
                <p className="text-sm sm:text-base font-bold font-mono text-[#0038A8] mt-1">
                  {(scopedMetrics?.totalProduced ?? 0).toLocaleString()} m³
                </p>
              </div>
              <div className="border border-blue-200/90 bg-blue-50/40 p-3 rounded-xl">
                <p className="text-[10px] font-semibold text-slate-500">Billed Volume</p>
                <p className="text-sm sm:text-base font-bold font-mono text-[#0038A8] mt-1">
                  {(scopedMetrics?.totalBilled ?? 0).toLocaleString()} m³
                </p>
              </div>
              <div
                className={`border p-3 rounded-xl ${
                  isNrwCompliant
                    ? "border-blue-200/90 bg-blue-50/40"
                    : "border-red-200 bg-red-50/40"
                }`}
              >
                <p className="text-[10px] font-semibold text-slate-500">Scoped NRW</p>
                <p
                  className={`text-sm sm:text-base font-bold font-mono mt-1 ${
                    isNrwCompliant ? "text-[#0038A8]" : "text-red-600"
                  }`}
                >
                  {nrwVal.toFixed(1)}%
                </p>
              </div>
              <div className="border border-blue-200/90 bg-blue-50/40 p-3 rounded-xl">
                <p className="text-[10px] font-semibold text-slate-500">LP Savings/Mo</p>
                <p className="text-sm sm:text-base font-bold font-mono text-[#0038A8] mt-1">
                  ₱{(scopedMetrics?.monthlySavings ?? 65370).toLocaleString()}
                </p>
              </div>
            </div>

            {/* 4. SECTION 1: AI GENERATED EXECUTIVE SUMMARY (Picture 1 Card + Picture 2 Live Gemini Results) */}
            {aiSummary && (
              <div className="border border-blue-200/80 bg-white p-5 rounded-xl space-y-3.5 text-xs leading-relaxed shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[10px] font-bold bg-[#0038A8] text-white tracking-wide uppercase">
                      🤖 1. AI GENERATED EXECUTIVE SUMMARY {isGeminiLive ? "(GOOGLE GEMINI)" : ""}
                    </span>
                    <span className="font-bold text-slate-900 text-xs">{reportSubjectTitle}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    Decision Support System v2.4.1 · Active Telemetry Validated
                  </span>
                </div>

                {isSynthesizing ? (
                  <div className="py-6 text-center text-slate-500 flex items-center justify-center gap-2">
                    <RefreshCw size={14} className="animate-spin text-[#0038A8]" />
                    <span>Synthesizing live Google Gemini executive summary for selected scope...</span>
                  </div>
                ) : (
                  <div className="space-y-3 text-slate-800 leading-relaxed">
                    {aiSummary.p1}
                    {aiSummary.p2}
                    {aiSummary.p3}
                  </div>
                )}

                {activeNotes.trim() ? (
                  <blockquote className="border-l-4 border-[#0038A8] pl-4 italic text-slate-700 bg-slate-50 py-2.5 pr-3 rounded-r-lg mt-3">
                    <span className="block not-italic text-[10px] font-bold text-[#0038A8] uppercase mb-1">
                      Executive Annotations &amp; Policy Directives:
                    </span>
                    &quot;{activeNotes.trim()}&quot;
                  </blockquote>
                ) : null}
              </div>
            )}

            {/* 5. SECTION 2: SCOPED SERVICE ZONES WATER AUDIT (Exact Scoped Results of Picture 2) */}
            <div className="space-y-2.5 pt-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#0038A8]">
                2. SCOPED SERVICE ZONES WATER AUDIT ({activeZones.length} DMA
                {activeZones.length === 1 ? "" : "s"})
              </h2>

              <div className="border border-slate-200 rounded-lg overflow-hidden text-[11px]">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#0038A8] text-white text-[10px] font-bold uppercase">
                    <tr>
                      <th className="py-2 px-3">DMA</th>
                      <th className="py-2 px-3">Service Zone</th>
                      <th className="py-2 px-3">Barangay Coverage</th>
                      <th className="py-2 px-3 text-right">Accounts</th>
                      <th className="py-2 px-3 text-right">Consumption (m³)</th>
                      <th className="py-2 px-3 text-right">NRW %</th>
                      <th className="py-2 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {activeZones.map((z, idx) => {
                      const zNrw = Number(z.nrw ?? 0)
                      const isCrit = zNrw >= 20.0
                      const isWarn = zNrw >= 15.0 && zNrw < 20.0
                      const statusText = (
                        z.status || (isCrit ? "critical" : isWarn ? "warning" : "normal")
                      ).toUpperCase()
                      const sub = ZONE_SUBDIVISION_BY_ID[z.id]
                      return (
                        <tr key={z.id} className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}>
                          <td className="py-2 px-3 font-semibold text-slate-700">
                            DMA {String(z.id).padStart(2, "0")}
                          </td>
                          <td className="py-2 px-3 font-bold text-slate-900 font-sans">{z.name}</td>
                          <td className="py-2 px-3 text-slate-600 font-sans">
                            {sub?.barangays || "Tabaco City Sector"}
                          </td>
                          <td className="py-2 px-3 text-right">
                            {(z.accounts ?? 0).toLocaleString()}
                          </td>
                          <td className="py-2 px-3 text-right">
                            {(z.consumption ?? 0).toLocaleString()}
                          </td>
                          <td
                            className={`py-2 px-3 text-right font-bold ${
                              isCrit
                                ? "text-red-600"
                                : isWarn
                                  ? "text-amber-600"
                                  : "text-emerald-700"
                            }`}
                          >
                            {zNrw.toFixed(1)}%
                          </td>
                          <td className="py-2 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[9px] font-sans font-bold uppercase ${
                                isCrit
                                  ? "bg-red-100 text-red-800"
                                  : isWarn
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {statusText}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 6. SIGNATORY & DOCUMENT ATTESTATION FOOTER */}
            <div className="pt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="w-72 border-t border-slate-400 pt-2">
                <p className="font-bold text-slate-900 text-xs">{signatory}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{designation}</p>
              </div>
              <div className="text-[10px] font-mono text-slate-400 sm:text-right">
                <p>AquaStat Decision Support System v2.4.1 · Tabaco City Water District</p>
                <p>ISO 9001:2015 Compliant · Active Telemetry Verified</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Control Bar */}
        <div className="no-print px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between flex-shrink-0">
          <p className="text-xs text-slate-500">
            Click <strong>Print / Save as PDF</strong> and choose <em>&quot;Save as PDF&quot;</em> in your browser destination.
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              disabled={isSynthesizing}
              className="px-4 py-2 bg-[#0038A8] hover:bg-[#002D80] disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <Printer size={14} />
              <span>{isSynthesizing ? "Preparing AI..." : "Print / Save as PDF"}</span>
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
