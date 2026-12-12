import React, { useState, useRef, useMemo } from "react"
import { motion, AnimatePresence } from "motion/react"
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Layers,
  Tag,
  AlertTriangle,
  MapPin,
  Droplets,
  Users,
  Compass,
  Maximize2,
} from "lucide-react"
import {
  TCWD_ZONE_SUBDIVISIONS,
  ZONE_SUBDIVISION_BY_ID,
  MAP_SECTOR_VIEWPORTS,
  DISTRIBUTION_MAP_VIEWBOX,
  type MapSectorId,
} from "../../constants/distributionMapData"

export interface DistributionZoneItem {
  id: number
  name: string
  consumption: number
  nrw: number
  accounts: number
  population: number
  status: string
  trend?: number[]
}

interface InteractiveDistributionMapProps {
  zones: DistributionZoneItem[]
  selectedZoneId: number | null
  onSelectZone: (zoneId: number | null) => void
  avgTariffPhp?: number
  onInspectDetails?: (zoneId: number) => void
}

function getZonePalette(nrw: number) {
  if (nrw >= 20.0) {
    return {
      fill: "rgba(239, 68, 68, 0.24)",
      hoverFill: "rgba(239, 68, 68, 0.42)",
      selectedFill: "rgba(239, 68, 68, 0.48)",
      stroke: "#DC2626",
      badgeBg: "#DC2626",
      badgeText: "#FFFFFF",
      textHex: "#DC2626",
      pillClass: "bg-red-50 text-red-700 border-red-200",
      statusLabel: "CRITICAL ≥20%",
    }
  }
  if (nrw >= 15.0) {
    return {
      fill: "rgba(245, 158, 11, 0.20)",
      hoverFill: "rgba(245, 158, 11, 0.38)",
      selectedFill: "rgba(245, 158, 11, 0.44)",
      stroke: "#D97706",
      badgeBg: "#D97706",
      badgeText: "#FFFFFF",
      textHex: "#D97706",
      pillClass: "bg-amber-50 text-amber-800 border-amber-200",
      statusLabel: "MODERATE 15–19.9%",
    }
  }
  return {
    fill: "rgba(16, 185, 129, 0.17)",
    hoverFill: "rgba(16, 185, 129, 0.34)",
    selectedFill: "rgba(16, 185, 129, 0.40)",
    stroke: "#059669",
    badgeBg: "#059669",
    badgeText: "#FFFFFF",
    textHex: "#059669",
    pillClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    statusLabel: "HEALTHY <15%",
  }
}

export function InteractiveDistributionMap({
  zones,
  selectedZoneId,
  onSelectZone,
  avgTariffPhp = 33.18,
  onInspectDetails,
}: InteractiveDistributionMapProps) {
  const [activeSector, setActiveSector] = useState<MapSectorId>("all")
  const [hoveredZoneId, setHoveredZoneId] = useState<number | null>(null)
  const [showShading, setShowShading] = useState(true)
  const [showBadges, setShowBadges] = useState(true)
  const [criticalSpotlight, setCriticalSpotlight] = useState(false)

  // Custom viewport [x, y, w, h] supporting both sector presets and manual zoom/pan
  const [viewBoxRect, setViewBoxRect] = useState<[number, number, number, number]>([
    0,
    0,
    DISTRIBUTION_MAP_VIEWBOX.width,
    DISTRIBUTION_MAP_VIEWBOX.height,
  ])

  const isDraggingRef = useRef(false)
  const didPanRef = useRef(false)
  const dragOriginRef = useRef<{
    clientX: number
    clientY: number
    startRect: [number, number, number, number]
  } | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)

  const zoneMap = useMemo(() => {
    const m = new Map<number, DistributionZoneItem>()
    zones.forEach((z) => m.set(z.id, z))
    return m
  }, [zones])

  const zoomScale = useMemo(
    () => Number((DISTRIBUTION_MAP_VIEWBOX.width / viewBoxRect[2]).toFixed(2)),
    [viewBoxRect]
  )

  const applySectorPreset = (sector: MapSectorId) => {
    setActiveSector(sector)
    const parts = MAP_SECTOR_VIEWPORTS[sector].viewBox.split(" ").map(Number) as [
      number,
      number,
      number,
      number,
    ]
    setViewBoxRect(parts)
  }

  const clampRect = (
    x: number,
    y: number,
    w: number,
    h: number
  ): [number, number, number, number] => {
    const maxW = DISTRIBUTION_MAP_VIEWBOX.width
    const maxH = DISTRIBUTION_MAP_VIEWBOX.height
    const cw = Math.min(maxW, Math.max(170, w))
    const ch = (cw * maxH) / maxW
    const cx = Math.min(Math.max(0, x), Math.max(0, maxW - cw))
    const cy = Math.min(Math.max(0, y), Math.max(0, maxH - ch))
    return [cx, cy, cw, ch]
  }

  const handleZoom = (factor: number) => {
    setViewBoxRect(([x, y, w, h]) => {
      const nw = w * factor
      const nh = h * factor
      const nx = x + (w - nw) / 2
      const ny = y + (h - nh) / 2
      return clampRect(nx, ny, nw, nh)
    })
  }

  const focusZoneOnMap = (zoneId: number) => {
    const sub = ZONE_SUBDIVISION_BY_ID[zoneId]
    if (!sub) return
    const xs = sub.polygon.map((p) => p[0])
    const ys = sub.polygon.map((p) => p[1])
    const minX = Math.min(...xs)
    const maxX = Math.max(...xs)
    const minY = Math.min(...ys)
    const maxY = Math.max(...ys)
    const cx = (minX + maxX) / 2
    const cy = (minY + maxY) / 2
    const spanW = Math.max(240, (maxX - minX) * 2.6)
    const spanH = (spanW * DISTRIBUTION_MAP_VIEWBOX.height) / DISTRIBUTION_MAP_VIEWBOX.width
    setActiveSector(sub.sector)
    setViewBoxRect(clampRect(cx - spanW / 2, cy - spanH / 2, spanW, spanH))
  }

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (zoomScale <= 1.02) return
    isDraggingRef.current = true
    didPanRef.current = false
    dragOriginRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startRect: [...viewBoxRect] as [number, number, number, number],
    }
  }

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDraggingRef.current || !dragOriginRef.current || !svgRef.current) return
    const dxPx = e.clientX - dragOriginRef.current.clientX
    const dyPx = e.clientY - dragOriginRef.current.clientY
    if (Math.abs(dxPx) > 4 || Math.abs(dyPx) > 4) {
      didPanRef.current = true
    }
    const bounds = svgRef.current.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const [sx, sy, sw, sh] = dragOriginRef.current.startRect
    const dxSvg = (dxPx / bounds.width) * sw
    const dySvg = (dyPx / bounds.height) * sh
    setViewBoxRect(clampRect(sx - dxSvg, sy - dySvg, sw, sh))
  }

  const handlePointerUp = () => {
    isDraggingRef.current = false
    dragOriginRef.current = null
  }

  const hoveredZone = hoveredZoneId ? zoneMap.get(hoveredZoneId) || null : null
  const hoveredSub = hoveredZoneId ? ZONE_SUBDIVISION_BY_ID[hoveredZoneId] || null : null

  const selectedZone = selectedZoneId ? zoneMap.get(selectedZoneId) || null : null
  const selectedSub = selectedZoneId ? ZONE_SUBDIVISION_BY_ID[selectedZoneId] || null : null

  return (
    <div className="space-y-3">
      {/* Sector Quick-Zoom Bar + Engineer Layer Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 bg-slate-50/90 border border-slate-200/80 rounded-xl p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1.5 flex items-center gap-1">
            <Compass size={11} className="text-[#0038A8]" />
            Sector Focus:
          </span>
          {(
            [
              { id: "all", label: "Full Map (21)" },
              { id: "poblacion", label: "Poblacion Core" },
              { id: "north", label: "North Corridor" },
              { id: "west", label: "West Wells" },
              { id: "south", label: "South Intakes" },
            ] as Array<{ id: MapSectorId; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => applySectorPreset(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                activeSector === tab.id
                  ? "bg-[#0038A8] text-white shadow-xs"
                  : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80"
              }`}
              title={MAP_SECTOR_VIEWPORTS[tab.id].description}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowShading((v) => !v)}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer ${
              showShading
                ? "bg-blue-50 text-[#0038A8] border-blue-200"
                : "bg-white text-slate-500 border-slate-200 hover:text-slate-800"
            }`}
            title="Toggle DMA zone subdivision shading over the raw CAD pipeline blueprint"
          >
            <Layers size={11} />
            <span>Zone Shading</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBadges((v) => !v)}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer ${
              showBadges
                ? "bg-blue-50 text-[#0038A8] border-blue-200"
                : "bg-white text-slate-500 border-slate-200 hover:text-slate-800"
            }`}
            title="Show or hide Z01–Z21 DMA labels on the map"
          >
            <Tag size={11} />
            <span>Zone Labels</span>
          </button>

          <button
            type="button"
            onClick={() => setCriticalSpotlight((v) => !v)}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer ${
              criticalSpotlight
                ? "bg-red-600 text-white border-red-600 shadow-xs"
                : "bg-white text-slate-600 border-slate-200 hover:text-red-600"
            }`}
            title="Spotlight critical NRW hotspots (≥20.0%)"
          >
            <AlertTriangle size={11} />
            <span>Critical ≥20%</span>
          </button>

          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => handleZoom(0.75)}
              className="p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn size={13} />
            </button>
            <span className="px-1.5 text-[10px] font-mono font-bold text-slate-600 border-x border-slate-100">
              {Math.round(zoomScale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => handleZoom(1.33)}
              className="p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut size={13} />
            </button>
            <button
              type="button"
              onClick={() => applySectorPreset("all")}
              className="p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 border-l border-slate-100 transition-colors cursor-pointer"
              title="Reset to 100% Full TCWD Network"
            >
              <RotateCcw size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Blueprint Canvas */}
      <div className="relative rounded-xl border border-slate-300/90 bg-white overflow-hidden shadow-inner">
        {/* Hover HUD Tooltip */}
        <AnimatePresence>
          {hoveredZone && hoveredSub && (
            <motion.div
              key={hoveredZone.id}
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.12 }}
              className="absolute top-3 right-3 w-64 bg-slate-900/95 text-white backdrop-blur-md border border-slate-700 rounded-xl p-3 shadow-2xl z-30 pointer-events-none"
            >
              <div className="flex items-start justify-between gap-2 pb-2 mb-2 border-b border-slate-700/80">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ background: getZonePalette(hoveredZone.nrw).stroke }}
                    />
                    <span className="text-xs font-bold">
                      {hoveredZone.name} · DMA {String(hoveredZone.id).padStart(2, "0")}
                    </span>
                  </div>
                  <p className="text-[11px] text-blue-200 font-medium mt-0.5">
                    {hoveredSub.barangays}
                  </p>
                </div>
                <span
                  className="text-xs font-mono font-bold px-1.5 py-0.5 rounded"
                  style={{
                    background: getZonePalette(hoveredZone.nrw).badgeBg,
                    color: "#FFFFFF",
                  }}
                >
                  {hoveredZone.nrw}%
                </span>
              </div>

              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">Sector</span>
                  <span className="font-medium text-slate-200">{hoveredSub.sectorLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Billed Volume</span>
                  <span className="font-mono font-semibold text-white">
                    {hoveredZone.consumption.toLocaleString()} m³
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Est. NRW Loss</span>
                  <span className="font-mono font-semibold text-amber-300">
                    {Math.round(
                      (hoveredZone.consumption * hoveredZone.nrw) /
                        Math.max(1, 100 - hoveredZone.nrw)
                    ).toLocaleString()}{" "}
                    m³
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Connections</span>
                  <span className="font-mono text-slate-200">
                    {hoveredZone.accounts.toLocaleString()} accts
                  </span>
                </div>
              </div>
              <p className="mt-2 pt-1.5 border-t border-slate-700/80 text-[10px] text-blue-300 font-medium">
                Click this portion to open full Zone {String(hoveredZone.id).padStart(2, "0")} details
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top-left Blueprint Watermark Pill */}
        <div className="absolute top-3 left-3 z-20 pointer-events-none hidden sm:flex items-center gap-2 bg-white/92 backdrop-blur border border-slate-200/90 px-2.5 py-1 rounded-lg shadow-xs">
          <span className="w-2 h-2 rounded-full bg-[#0038A8] animate-pulse" />
          <span className="text-[10px] font-bold text-slate-700 tracking-wide">
            TCWD AS-BUILT DISTRIBUTION GIS · CLICK ANY SUBDIVIDED ZONE PORTION
          </span>
        </div>

        <svg
          ref={svgRef}
          viewBox={viewBoxRect.join(" ")}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className={`w-full h-auto block select-none ${
            zoomScale > 1.02 ? "cursor-grab active:cursor-grabbing" : ""
          }`}
        >
          <defs>
            <filter id="dmaSelectedGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#0038A8" floodOpacity="0.65" />
            </filter>
            <filter id="dmaBadgeShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1.2" stdDeviation="1.4" floodColor="#0F172A" floodOpacity="0.35" />
            </filter>
          </defs>

          {/* Official TCWD As-Built Distribution System CAD Base Layer */}
          <image
            href="/tcwd-distribution-map.png"
            x={0}
            y={0}
            width={DISTRIBUTION_MAP_VIEWBOX.width}
            height={DISTRIBUTION_MAP_VIEWBOX.height}
            preserveAspectRatio="none"
          />

          {/* 21 Interactive Subdivided DMA Zone Polygons */}
          <g className="dma-subdivision-polygons">
            {TCWD_ZONE_SUBDIVISIONS.map((sub) => {
              const z = zoneMap.get(sub.zoneId) || {
                id: sub.zoneId,
                name: `Zone ${String(sub.zoneId).padStart(2, "0")}`,
                consumption: 0,
                nrw: 15.0,
                accounts: 0,
                population: 0,
                status: "normal",
              }
              const pal = getZonePalette(z.nrw)
              const isSelected = selectedZoneId === sub.zoneId
              const isHovered = hoveredZoneId === sub.zoneId
              const isDimmed =
                (criticalSpotlight && z.nrw < 20.0 && !isSelected && !isHovered) ||
                (selectedZoneId !== null && !isSelected && !isHovered)

              const pointsStr = sub.polygon.map((p) => `${p[0]},${p[1]}`).join(" ")

              let fillStyle = "rgba(255, 255, 255, 0.01)"
              if (isSelected) {
                fillStyle = pal.selectedFill
              } else if (isHovered) {
                fillStyle = pal.hoverFill
              } else if (showShading) {
                fillStyle = pal.fill
              }

              return (
                <g
                  key={sub.zoneId}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (didPanRef.current) return
                    const nextId = selectedZoneId === sub.zoneId ? null : sub.zoneId
                    onSelectZone(nextId)
                    if (nextId !== null) {
                      onInspectDetails?.(nextId)
                    }
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation()
                    onSelectZone(sub.zoneId)
                    focusZoneOnMap(sub.zoneId)
                  }}
                  onMouseEnter={() => setHoveredZoneId(sub.zoneId)}
                  onMouseLeave={() =>
                    setHoveredZoneId((prev) => (prev === sub.zoneId ? null : prev))
                  }
                  className="cursor-pointer transition-opacity duration-150"
                  style={{ opacity: isDimmed ? 0.36 : 1 }}
                  filter={isSelected ? "url(#dmaSelectedGlow)" : undefined}
                >
                  <polygon
                    points={pointsStr}
                    fill={fillStyle}
                    stroke={isSelected ? "#0038A8" : pal.stroke}
                    strokeWidth={isSelected ? 3.2 : isHovered ? 2.5 : 1.4}
                    strokeDasharray={isSelected || isHovered ? undefined : "4 2"}
                    strokeLinejoin="round"
                  />
                </g>
              )
            })}
          </g>

          {/* Zone Portion Pin Badges (Z01–Z21 + Live NRW%) */}
          {showBadges && (
            <g className="dma-subdivision-badges">
              {TCWD_ZONE_SUBDIVISIONS.map((sub) => {
                const z = zoneMap.get(sub.zoneId)
                if (!z) return null
                const pal = getZonePalette(z.nrw)
                const isSelected = selectedZoneId === sub.zoneId
                const isHovered = hoveredZoneId === sub.zoneId
                const isCritical = z.nrw >= 20.0
                if (criticalSpotlight && !isCritical && !isSelected && !isHovered) {
                  return null
                }

                const [lx, ly] = sub.labelPos
                const bw = sub.compactBadge ? 42 : 52
                const bh = sub.compactBadge ? 15 : 18
                const fontSize = sub.compactBadge ? 6.4 : 7.4

                return (
                  <g
                    key={`badge-${sub.zoneId}`}
                    transform={`translate(${lx}, ${ly})`}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (didPanRef.current) return
                      const nextId = selectedZoneId === sub.zoneId ? null : sub.zoneId
                      onSelectZone(nextId)
                      if (nextId !== null) {
                        onInspectDetails?.(nextId)
                      }
                    }}
                    onMouseEnter={() => setHoveredZoneId(sub.zoneId)}
                    onMouseLeave={() =>
                      setHoveredZoneId((prev) => (prev === sub.zoneId ? null : prev))
                    }
                    className="cursor-pointer"
                    filter="url(#dmaBadgeShadow)"
                  >
                    {isCritical && (
                      <circle r={bh * 0.85} fill="#EF4444" opacity={0.35}>
                        <animate
                          attributeName="r"
                          values={`${bh * 0.6};${bh * 1.35};${bh * 0.6}`}
                          dur="2.1s"
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="opacity"
                          values="0.5;0.05;0.5"
                          dur="2.1s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}

                    <rect
                      x={-bw / 2}
                      y={-bh / 2}
                      width={bw}
                      height={bh}
                      rx={bh / 2}
                      fill={isSelected ? "#0038A8" : "#0F172A"}
                      fillOpacity={isSelected || isHovered ? 0.98 : 0.88}
                      stroke={isSelected ? "#93C5FD" : pal.stroke}
                      strokeWidth={isSelected ? 1.8 : 1.2}
                    />
                    <circle
                      cx={-bw / 2 + 6}
                      cy={0}
                      r={sub.compactBadge ? 2.3 : 2.8}
                      fill={pal.stroke}
                    />
                    <text
                      x={3}
                      y={fontSize * 0.35}
                      textAnchor="middle"
                      fontSize={fontSize}
                      fontWeight="700"
                      fill="#FFFFFF"
                      className="font-mono pointer-events-none"
                    >
                      {sub.code} {z.nrw}%
                    </text>
                  </g>
                )
              })}
            </g>
          )}
        </svg>
      </div>

      {/* Instant Selected Portion Detail Strip (appears immediately when user clicks any Zone portion) */}
      <AnimatePresence mode="wait">
        {selectedZone && selectedSub ? (
          <motion.div
            key={selectedZone.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="rounded-xl border-2 border-[#0038A8]/30 bg-gradient-to-r from-blue-50/90 via-white to-slate-50 p-4 shadow-sm"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200/70">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-[#0038A8] text-white font-mono text-xs font-bold">
                    {selectedSub.code} · DMA {String(selectedZone.id).padStart(2, "0")}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900">
                    {selectedZone.name} — {selectedSub.barangays}
                  </h4>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      getZonePalette(selectedZone.nrw).pillClass
                    }`}
                  >
                    {selectedZone.nrw}% NRW · {getZonePalette(selectedZone.nrw).statusLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  <span className="font-semibold text-slate-700">CAD Pipeline Spec:</span>{" "}
                  {selectedSub.pipeSpec} ·{" "}
                  <span className="font-semibold text-slate-700">Key Asset:</span>{" "}
                  {selectedSub.keyFacility} ({selectedSub.elevationM}m ASL)
                </p>
              </div>

              <div className="flex items-center gap-2 self-start md:self-auto">
                <button
                  type="button"
                  onClick={() => focusZoneOnMap(selectedZone.id)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Maximize2 size={12} />
                  <span>Zoom to Portion</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectZone(null)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-500 border border-slate-200 transition-colors cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            {(() => {
              const lossM3 = Math.round(
                (selectedZone.consumption * selectedZone.nrw) /
                  Math.max(1, 100 - selectedZone.nrw)
              )
              const revLossPhp = Math.round(lossM3 * avgTariffPhp)
              return (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3">
                  <div className="bg-white rounded-lg p-2.5 border border-slate-200/80">
                    <p className="text-[10px] font-semibold uppercase text-slate-400 flex items-center gap-1">
                      <Droplets size={11} className="text-[#0038A8]" /> Billed Consumption
                    </p>
                    <p className="text-sm font-bold font-mono text-slate-900 mt-0.5">
                      {selectedZone.consumption.toLocaleString()} m³/mo
                    </p>
                  </div>
                  <div className="bg-white rounded-lg p-2.5 border border-slate-200/80">
                    <p className="text-[10px] font-semibold uppercase text-slate-400">
                      Unbilled NRW Loss
                    </p>
                    <p
                      className={`text-sm font-bold font-mono mt-0.5 ${
                        selectedZone.nrw >= 20 ? "text-red-600" : "text-amber-600"
                      }`}
                    >
                      {lossM3.toLocaleString()} m³/mo
                    </p>
                  </div>
                  <div className="bg-white rounded-lg p-2.5 border border-slate-200/80">
                    <p className="text-[10px] font-semibold uppercase text-slate-400">
                      Est. Revenue Impact
                    </p>
                    <p
                      className={`text-sm font-bold font-mono mt-0.5 ${
                        selectedZone.nrw >= 20 ? "text-red-600" : "text-slate-800"
                      }`}
                    >
                      ₱{revLossPhp.toLocaleString()}/mo
                    </p>
                  </div>
                  <div className="bg-white rounded-lg p-2.5 border border-slate-200/80">
                    <p className="text-[10px] font-semibold uppercase text-slate-400 flex items-center gap-1">
                      <Users size={11} className="text-slate-500" /> Active Accounts
                    </p>
                    <p className="text-sm font-bold font-mono text-slate-900 mt-0.5">
                      {selectedZone.accounts.toLocaleString()} ({selectedZone.population.toLocaleString()} pop.)
                    </p>
                  </div>
                </div>
              )
            })()}
          </motion.div>
        ) : (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-slate-500 bg-slate-50/80 border border-slate-200/70 rounded-lg px-3 py-2">
            <span className="flex items-center gap-1.5">
              <MapPin size={12} className="text-[#0038A8]" />
              <span>
                <strong>Interactive Subdivision Guide:</strong> Click any of the{" "}
                <strong>21 subdivided DMA portions</strong> (e.g.,{" "}
                <code className="text-[#0038A8] font-semibold">Z01</code> Quinale,{" "}
                <code className="text-[#0038A8] font-semibold">Z02</code> Panal,{" "}
                <code className="text-[#0038A8] font-semibold">Z21</code> San Antonio) to inspect
                barangay coverage, pipe specs, and live NRW telemetry. Double-click any portion to
                zoom in.
              </span>
            </span>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
