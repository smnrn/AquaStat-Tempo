import React, { useState, useEffect, useRef, useMemo } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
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
  GitBranch,
  Globe,
  Map as MapIcon,
  Mountain,
} from "lucide-react"
import {
  TCWD_ZONE_SUBDIVISIONS,
  ZONE_SUBDIVISION_BY_ID,
  GIS_IMAGE_BOUNDS,
  MAP_SECTOR_BOUNDS,
  TABACO_CITY_MAX_BOUNDS,
  TABACO_CITY_PERIMETER_LATLNG,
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

type BaseMapStyle = "roadmap" | "hybrid" | "terrain"

const BASE_TILE_CONFIG: Record<
  BaseMapStyle,
  { url: string; fallbackUrl: string; attribution: string; maxZoom: number }
> = {
  roadmap: {
    url: "https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}",
    fallbackUrl: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution: "Map data &copy; Google / OpenStreetMap · TCWD GIS",
    maxZoom: 20,
  },
  hybrid: {
    url: "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
    fallbackUrl:
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Imagery &copy; Google / Esri · TCWD GIS",
    maxZoom: 20,
  },
  terrain: {
    url: "https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}",
    fallbackUrl: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution: "Terrain &copy; Google / OpenTopoMap · TCWD GIS",
    maxZoom: 19,
  },
}

function getZonePalette(nrw: number) {
  if (nrw >= 20.0) {
    return {
      stroke: "#DC2626",
      fillHex: "#EF4444",
      badgeBg: "#DC2626",
      pillClass: "bg-red-50 text-red-700 border-red-200",
      statusLabel: "CRITICAL ≥20%",
    }
  }
  if (nrw >= 15.0) {
    return {
      stroke: "#D97706",
      fillHex: "#F59E0B",
      badgeBg: "#D97706",
      pillClass: "bg-amber-50 text-amber-800 border-amber-200",
      statusLabel: "MODERATE 15–19.9%",
    }
  }
  return {
    stroke: "#059669",
    fillHex: "#10B981",
    badgeBg: "#059669",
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
  const [baseStyle, setBaseStyle] = useState<BaseMapStyle>("roadmap")
  const [hoveredZoneId, setHoveredZoneId] = useState<number | null>(null)
  const [showPipelines, setShowPipelines] = useState(true)
  const [showShading, setShowShading] = useState(true)
  const [showBadges, setShowBadges] = useState(true)
  const [criticalSpotlight, setCriticalSpotlight] = useState(false)
  const [currentZoom, setCurrentZoom] = useState<number>(13)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const maskPolygonRef = useRef<L.Polygon | null>(null)
  const pipelineOverlayRef = useRef<L.ImageOverlay | null>(null)
  const polygonLayerGroupRef = useRef<L.LayerGroup | null>(null)
  const markerLayerGroupRef = useRef<L.LayerGroup | null>(null)

  // Keep latest callbacks in refs so Leaflet event handlers never capture stale closures
  const selectedIdRef = useRef<number | null>(selectedZoneId)
  selectedIdRef.current = selectedZoneId
  const onSelectRef = useRef(onSelectZone)
  onSelectRef.current = onSelectZone
  const onInspectRef = useRef(onInspectDetails)
  onInspectRef.current = onInspectDetails

  const zoneMap = useMemo(() => {
    const m = new Map<number, DistributionZoneItem>()
    zones.forEach((z) => m.set(z.id, z))
    return m
  }, [zones])

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: true,
      doubleClickZoom: false,
      zoomSnap: 0.1,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 90,
      maxBounds: TABACO_CITY_MAX_BOUNDS,
      maxBoundsViscosity: 1.0,
      minZoom: 12.8,
      maxZoom: 20,
    })

    const lockToTabacoCityBounds = (recenter = false) => {
      map.invalidateSize()
      // Compute tight Tabaco City minimum zoom so surrounding towns never fill the viewport
      const fitZoom = map.getBoundsZoom(MAP_SECTOR_BOUNDS.all.bounds, false)
      const wideBoost =
        containerRef.current && containerRef.current.clientWidth > 820 ? 0.35 : 0.05
      const lockedMin = Math.max(13.1, Number((fitZoom + wideBoost).toFixed(2)))
      map.setMinZoom(lockedMin)
      if (recenter || map.getZoom() < lockedMin) {
        map.setView([13.3475, 123.702], lockedMin, { animate: false })
      }
      setCurrentZoom(map.getZoom())
    }

    lockToTabacoCityBounds(true)

    map.on("zoomend", () => {
      setCurrentZoom(map.getZoom())
    })

    // Add initial Google-Maps-style base tile layer
    const cfg = BASE_TILE_CONFIG.roadmap
    let switchedFallback = false
    const tl = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    })
    tl.on("tileerror", () => {
      if (!switchedFallback && mapRef.current) {
        switchedFallback = true
        tl.setUrl(cfg.fallbackUrl)
      }
    })
    tl.addTo(map)
    tileLayerRef.current = tl

    // Exterior jurisdiction mask: dims/masks surrounding municipalities (Malinao, Malilipot, Masaraga)
    // so ONLY Tabaco City's TCWD service territory is highlighted cleanly
    const outerWorldRing: [number, number][] = [
      [12.5, 122.5],
      [12.5, 125.0],
      [14.5, 125.0],
      [14.5, 122.5],
    ]
    const maskPoly = L.polygon([outerWorldRing, TABACO_CITY_PERIMETER_LATLNG], {
      stroke: true,
      color: "#0038A8",
      weight: 2.2,
      opacity: 0.75,
      dashArray: "6 4",
      fillColor: "#F1F5F9",
      fillOpacity: 0.92,
      interactive: false,
    }).addTo(map)
    maskPolygonRef.current = maskPoly

    // Add cleaned transparent TCWD waterline network overlay (CAD legend/stamp/title block removed)
    const pipeOverlay = L.imageOverlay("/tcwd-pipelines-clean.png?v=2", GIS_IMAGE_BOUNDS, {
      opacity: 0.92,
      interactive: false,
      zIndex: 250,
    }).addTo(map)
    pipelineOverlayRef.current = pipeOverlay

    polygonLayerGroupRef.current = L.layerGroup().addTo(map)
    markerLayerGroupRef.current = L.layerGroup().addTo(map)

    mapRef.current = map

    const resizeTimer = setTimeout(() => {
      lockToTabacoCityBounds(true)
    }, 180)

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (mapRef.current) {
              lockToTabacoCityBounds(false)
            }
          })
        : null
    if (ro && containerRef.current) {
      ro.observe(containerRef.current)
    }

    return () => {
      clearTimeout(resizeTimer)
      ro?.disconnect()
      map.remove()
      mapRef.current = null
      tileLayerRef.current = null
      maskPolygonRef.current = null
      pipelineOverlayRef.current = null
      polygonLayerGroupRef.current = null
      markerLayerGroupRef.current = null
    }
  }, [])

  // Update base map style (Google Roadmap / Satellite Hybrid / Terrain)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current)
    }
    const cfg = BASE_TILE_CONFIG[baseStyle]
    let switchedFallback = false
    const nextTl = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    })
    nextTl.on("tileerror", () => {
      if (!switchedFallback && mapRef.current) {
        switchedFallback = true
        nextTl.setUrl(cfg.fallbackUrl)
      }
    })
    nextTl.addTo(map)
    nextTl.bringToBack()
    tileLayerRef.current = nextTl
    if (maskPolygonRef.current) {
      maskPolygonRef.current.setStyle({
        fillColor: baseStyle === "hybrid" ? "#0F172A" : "#F1F5F9",
        fillOpacity: baseStyle === "hybrid" ? 0.84 : 0.93,
        color: baseStyle === "hybrid" ? "#60A5FA" : "#0038A8",
      })
    }
  }, [baseStyle])

  // Toggle cleaned TCWD Waterline Pipeline Overlay
  useEffect(() => {
    const overlay = pipelineOverlayRef.current
    if (!overlay) return
    overlay.setOpacity(showPipelines ? (baseStyle === "hybrid" ? 0.96 : 0.9) : 0)
  }, [showPipelines, baseStyle])

  // Render/update the 21 interactive subdivided DMA Zone polygons & markers from live Supabase data
  useEffect(() => {
    const polyGroup = polygonLayerGroupRef.current
    const markerGroup = markerLayerGroupRef.current
    if (!polyGroup || !markerGroup) return

    polyGroup.clearLayers()
    markerGroup.clearLayers()

    TCWD_ZONE_SUBDIVISIONS.forEach((sub) => {
      const z = zoneMap.get(sub.zoneId)
      if (!z) return

      const pal = getZonePalette(z.nrw)
      const isSelected = selectedZoneId === sub.zoneId
      const isHovered = hoveredZoneId === sub.zoneId
      const isCritical = z.nrw >= 20.0
      const isDimmed =
        (criticalSpotlight && !isCritical && !isSelected && !isHovered) ||
        (selectedZoneId !== null && !isSelected && !isHovered)

      const fillOpacity = isSelected
        ? 0.44
        : isHovered
          ? 0.36
          : showShading
            ? isDimmed
              ? 0.08
              : baseStyle === "hybrid"
                ? 0.28
                : 0.2
            : 0.02

      const strokeWeight = isSelected ? 3.4 : isHovered ? 2.6 : 1.6
      const strokeOpacity = isDimmed ? 0.38 : 0.92

      const polygon = L.polygon(sub.latLngPolygon, {
        color: isSelected ? "#0038A8" : pal.stroke,
        weight: strokeWeight,
        opacity: strokeOpacity,
        dashArray: isSelected || isHovered ? undefined : "5 3",
        fillColor: isSelected ? "#2563EB" : pal.fillHex,
        fillOpacity,
        interactive: true,
      })

      polygon.on("mouseover", () => {
        setHoveredZoneId(sub.zoneId)
      })
      polygon.on("mouseout", () => {
        setHoveredZoneId((prev) => (prev === sub.zoneId ? null : prev))
      })
      polygon.on("click", (ev) => {
        L.DomEvent.stopPropagation(ev)
        const nextId = selectedIdRef.current === sub.zoneId ? null : sub.zoneId
        onSelectRef.current(nextId)
        if (nextId !== null) {
          onInspectRef.current?.(nextId)
        }
      })
      polygon.on("dblclick", (ev) => {
        L.DomEvent.stopPropagation(ev)
        onSelectRef.current(sub.zoneId)
        onInspectRef.current?.(sub.zoneId)
        mapRef.current?.flyToBounds(sub.latLngPolygon, {
          padding: [42, 42],
          maxZoom: 17,
          duration: 0.65,
        })
      })

      polyGroup.addLayer(polygon)

      if (showBadges && !(criticalSpotlight && !isCritical && !isSelected && !isHovered)) {
        const compact = Boolean(sub.compactBadge) && currentZoom < 14.5 && !isSelected && !isHovered
        const bg = isSelected ? "#0038A8" : "#0F172A"
        const borderCol = isSelected ? "#93C5FD" : pal.stroke
        const pulseRing = isCritical
          ? `<span style="position:absolute;inset:-3px;border-radius:9999px;border:2px solid #EF4444;opacity:0.55;pointer-events:none;"></span>`
          : ""
        const labelText = compact ? sub.code : `${sub.code} ${z.nrw}%`

        const html = `
          <div style="
            position:relative;
            display:inline-flex;
            align-items:center;
            gap:${compact ? "3px" : "4px"};
            padding:${compact ? "1.5px 5px" : "3px 8px"};
            border-radius:9999px;
            background:${bg};
            color:#FFFFFF;
            border:1.5px solid ${borderCol};
            box-shadow:0 3px 10px rgba(15,23,42,0.34);
            font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
            font-size:${compact ? "9.5px" : "11px"};
            font-weight:700;
            line-height:1.1;
            white-space:nowrap;
            transform:translate(-50%,-50%) ${isSelected ? "scale(1.08)" : "scale(1)"};
            opacity:${isDimmed ? "0.52" : "0.96"};
            cursor:pointer;
          ">
            ${pulseRing}
            <span style="width:${compact ? "5px" : "6px"};height:${compact ? "5px" : "6px"};border-radius:9999px;background:${pal.fillHex};flex-shrink:0;"></span>
            <span>${labelText}</span>
          </div>
        `

        const marker = L.marker(sub.latLngCenter, {
          icon: L.divIcon({
            className: "tcwd-dma-div-icon",
            html,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          }),
        })

        marker.on("mouseover", () => setHoveredZoneId(sub.zoneId))
        marker.on("mouseout", () =>
          setHoveredZoneId((prev) => (prev === sub.zoneId ? null : prev))
        )
        marker.on("click", (ev) => {
          L.DomEvent.stopPropagation(ev)
          const nextId = selectedIdRef.current === sub.zoneId ? null : sub.zoneId
          onSelectRef.current(nextId)
          if (nextId !== null) {
            onInspectRef.current?.(nextId)
          }
        })

        markerGroup.addLayer(marker)
      }
    })
  }, [
    zones,
    zoneMap,
    selectedZoneId,
    hoveredZoneId,
    showShading,
    showBadges,
    criticalSpotlight,
    baseStyle,
    currentZoom,
  ])

  const applySectorPreset = (sector: MapSectorId) => {
    setActiveSector(sector)
    mapRef.current?.flyToBounds(MAP_SECTOR_BOUNDS[sector].bounds, {
      padding: [8, 8],
      duration: 0.65,
    })
  }

  const focusZoneOnMap = (zoneId: number) => {
    const sub = ZONE_SUBDIVISION_BY_ID[zoneId]
    if (!sub || !mapRef.current) return
    setActiveSector(sub.sector)
    mapRef.current.flyToBounds(sub.latLngPolygon, {
      padding: [44, 44],
      maxZoom: 17,
      duration: 0.65,
    })
  }

  const hoveredZone = hoveredZoneId ? zoneMap.get(hoveredZoneId) || null : null
  const hoveredSub = hoveredZoneId ? ZONE_SUBDIVISION_BY_ID[hoveredZoneId] || null : null

  const selectedZone = selectedZoneId ? zoneMap.get(selectedZoneId) || null : null
  const selectedSub = selectedZoneId ? ZONE_SUBDIVISION_BY_ID[selectedZoneId] || null : null

  return (
    <div className="space-y-3">
      {/* Sector Fly-To Bar + Layer Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 bg-slate-50/90 border border-slate-200/80 rounded-xl p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1.5 flex items-center gap-1">
            <Compass size={11} className="text-[#0038A8]" />
            Fly To:
          </span>
          {(
            [
              { id: "all", label: "All Tabaco City (21)" },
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
              title={MAP_SECTOR_BOUNDS[tab.id].description}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowPipelines((v) => !v)}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer ${
              showPipelines
                ? "bg-blue-50 text-[#0038A8] border-blue-200"
                : "bg-white text-slate-500 border-slate-200 hover:text-slate-800"
            }`}
            title="Show or hide the TCWD distribution waterline network on the real map"
          >
            <GitBranch size={11} />
            <span>Waterlines</span>
          </button>

          <button
            type="button"
            onClick={() => setShowShading((v) => !v)}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer ${
              showShading
                ? "bg-blue-50 text-[#0038A8] border-blue-200"
                : "bg-white text-slate-500 border-slate-200 hover:text-slate-800"
            }`}
            title="Toggle DMA zone subdivision shading"
          >
            <Layers size={11} />
            <span>Zone Areas</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBadges((v) => !v)}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer ${
              showBadges
                ? "bg-blue-50 text-[#0038A8] border-blue-200"
                : "bg-white text-slate-500 border-slate-200 hover:text-slate-800"
            }`}
            title="Show or hide Z01–Z21 DMA pins on the map"
          >
            <Tag size={11} />
            <span>Pins</span>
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
        </div>
      </div>

      {/* Live Google-Maps-Style Interactive GIS Map Container */}
      <div className="relative z-0 isolate rounded-xl border border-slate-300/90 bg-slate-100 overflow-hidden shadow-sm">
        {/* Google-Maps-Style Map / Satellite / Terrain Switcher (Top-Left) */}
        <div className="absolute top-3 left-3 z-[500] inline-flex rounded-lg bg-white/95 backdrop-blur border border-slate-200 shadow-md p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setBaseStyle("roadmap")}
            className={`px-2.5 py-1.5 rounded-md font-semibold text-[11px] flex items-center gap-1.5 transition-all cursor-pointer ${
              baseStyle === "roadmap"
                ? "bg-[#0038A8] text-white shadow-2xs"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <MapIcon size={12} />
            <span>Map</span>
          </button>
          <button
            type="button"
            onClick={() => setBaseStyle("hybrid")}
            className={`px-2.5 py-1.5 rounded-md font-semibold text-[11px] flex items-center gap-1.5 transition-all cursor-pointer ${
              baseStyle === "hybrid"
                ? "bg-[#0038A8] text-white shadow-2xs"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Globe size={12} />
            <span>Satellite</span>
          </button>
          <button
            type="button"
            onClick={() => setBaseStyle("terrain")}
            className={`px-2.5 py-1.5 rounded-md font-semibold text-[11px] flex items-center gap-1.5 transition-all cursor-pointer ${
              baseStyle === "terrain"
                ? "bg-[#0038A8] text-white shadow-2xs"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Mountain size={12} />
            <span>Terrain</span>
          </button>
        </div>

        {/* Google-Maps-Style Floating Zoom Controls (Bottom-Right) */}
        <div className="absolute bottom-6 right-3 z-[500] flex flex-col rounded-lg bg-white/95 backdrop-blur border border-slate-200 shadow-md overflow-hidden">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            className="p-2 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer border-b border-slate-100"
            title="Zoom in"
          >
            <ZoomIn size={15} />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            className="p-2 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer border-b border-slate-100"
            title="Zoom out"
          >
            <ZoomOut size={15} />
          </button>
          <button
            type="button"
            onClick={() => applySectorPreset("all")}
            className="p-2 text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Reset to full Tabaco City network"
          >
            <RotateCcw size={14} />
          </button>
        </div>

        {/* Hover HUD Tooltip (Top-Right) */}
        <AnimatePresence>
          {hoveredZone && hoveredSub && (
            <motion.div
              key={hoveredZone.id}
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.12 }}
              className="absolute top-3 right-3 w-64 bg-slate-900/95 text-white backdrop-blur-md border border-slate-700 rounded-xl p-3 shadow-2xl z-[500] pointer-events-none"
            >
              <div className="flex items-start justify-between gap-2 pb-2 mb-2 border-b border-slate-700/80">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ background: getZonePalette(hoveredZone.nrw).fillHex }}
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
                  <span className="text-slate-400">Active Accounts</span>
                  <span className="font-mono text-slate-200">
                    {hoveredZone.accounts.toLocaleString()} accts
                  </span>
                </div>
              </div>
              <p className="mt-2 pt-1.5 border-t border-slate-700/80 text-[10px] text-blue-300 font-medium">
                Click portion for details · Double-click to zoom in
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Leaflet Slippy Map Viewport */}
        <div ref={containerRef} className="w-full h-[470px] sm:h-[520px]" />
      </div>

      {/* Selected Zone Portion Live Supabase Summary Strip */}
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
                  <span className="font-semibold text-slate-700">Waterline Spec:</span>{" "}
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
                <strong>Interactive Tabaco City GIS Map:</strong> Pan, scroll-zoom, or switch
                between <strong>Map / Satellite / Terrain</strong>. Click any of the{" "}
                <strong>21 subdivided DMA portions</strong> (e.g.,{" "}
                <code className="text-[#0038A8] font-semibold">Z01</code> Quinale,{" "}
                <code className="text-[#0038A8] font-semibold">Z02</code> Panal,{" "}
                <code className="text-[#0038A8] font-semibold">Z21</code> San Antonio) to view live
                Supabase details.
              </span>
            </span>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
