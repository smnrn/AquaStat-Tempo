import { useState, useEffect, useRef, useMemo } from "react"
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
  Zap,
  Waves,
  Database,
  Sparkles,
} from "lucide-react"
import {
  TCWD_ZONE_SUBDIVISIONS,
  ZONE_SUBDIVISION_BY_ID,
  TCWD_WATER_INFRASTRUCTURE,
  WATER_INFRASTRUCTURE_BY_ID,
  GIS_IMAGE_BOUNDS,
  MAP_SECTOR_BOUNDS,
  TABACO_CITY_MAX_BOUNDS,
  TABACO_CITY_PERIMETER_LATLNG,
  type MapSectorId,
  type WaterInfrastructureKind,
  type WaterInfrastructureNode,
} from "../../constants/distributionMapData"
import {
  useDashboard,
  type FacilityScheduleRow,
  type GravitySpringRow,
  type DistributionReservoirItem,
} from "../../context/DashboardContext"

export interface DistributionZoneItem {
  readonly id: number
  readonly name: string
  readonly consumption: number
  readonly nrw: number
  readonly accounts: number
  readonly population: number
  readonly status: string
  readonly trend?: readonly number[]
}

interface InteractiveDistributionMapProps {
  readonly zones: readonly DistributionZoneItem[]
  readonly selectedZoneId: number | null
  readonly onSelectZone: (zoneId: number | null) => void
  readonly avgTariffPhp?: number
  readonly onInspectDetails?: (zoneId: number) => void
}

type BaseMapStyle = "roadmap" | "hybrid" | "terrain"
type SourceFilterKind = "all" | WaterInfrastructureKind

interface SourceLiveTelemetry {
  readonly dailyOutputM3: number
  readonly ratedCapacityM3Day: number
  readonly hourlyFlowM3: number
  readonly specificEnergyLabel: string
  readonly statusBadge: string
  readonly secondaryMetricLabel: string
  readonly secondaryMetricValue: string
}

const BASE_TILE_CONFIG: Record<
  BaseMapStyle,
  {
    readonly url: string
    readonly fallbackUrl: string
    readonly attribution: string
    readonly maxZoom: number
  }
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

const SECTOR_TABS: ReadonlyArray<{ readonly id: MapSectorId; readonly label: string }> = [
  { id: "all", label: "All Tabaco City (21)" },
  { id: "poblacion", label: "Poblacion Core" },
  { id: "north", label: "North Corridor" },
  { id: "west", label: "West Wells" },
  { id: "south", label: "South Intakes" },
]

function getZonePalette(nrw: number) {
  if (nrw >= 20) {
    return {
      stroke: "#DC2626",
      fillHex: "#EF4444",
      badgeBg: "#DC2626",
      pillClass: "bg-red-50 text-red-700 border-red-200",
      statusLabel: "CRITICAL ≥20%",
    }
  }
  if (nrw >= 15) {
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

function getSourceVisualStyle(kind: WaterInfrastructureKind) {
  if (kind === "pump") {
    return {
      bgHex: "#0038A8",
      borderHex: "#93C5FD",
      ringHex: "#2563EB",
      glyph: "⚡",
      typeLabel: "Deep-Well Pumping Station",
      pillClass: "bg-blue-50 text-[#0038A8] border-blue-200",
    }
  }
  if (kind === "spring") {
    return {
      bgHex: "#0E7490",
      borderHex: "#67E8F9",
      ringHex: "#06B6D4",
      glyph: "💧",
      typeLabel: "Mayon Upland Gravity Spring",
      pillClass: "bg-cyan-50 text-cyan-800 border-cyan-200",
    }
  }
  return {
    bgHex: "#6D28D9",
    borderHex: "#DDD6FE",
    ringHex: "#7C3AED",
    glyph: "🏛",
    typeLabel: "Elevated Balancing Reservoir",
    pillClass: "bg-purple-50 text-purple-800 border-purple-200",
  }
}

function resolveSourceTelemetry(
  node: WaterInfrastructureNode,
  pumpMap: ReadonlyMap<string, FacilityScheduleRow>,
  springMap: ReadonlyMap<string, GravitySpringRow>,
  reservoirMap: ReadonlyMap<string, DistributionReservoirItem>
): SourceLiveTelemetry {
  if (node.kind === "pump") {
    const pump = pumpMap.get(node.id)
    const lpDailyM3 = pump
      ? pump.blocks.reduce((s, b) => s + b.dispatchedVolumeM3, 0)
      : 0
    const lpDailyHrs = pump
      ? Number(pump.blocks.reduce((s, b) => s + b.optimizedHours, 0).toFixed(1))
      : 16
    const dailyOutputM3 = lpDailyM3 > 0 ? lpDailyM3 : (pump?.baselineDailyVolumeM3 ?? 950)
    const ratedCap = pump?.capacityM3PerDay ?? Math.round(dailyOutputM3 * 1.2)
    const qHr =
      pump?.dischargeM3PerHr ??
      Number((dailyOutputM3 / Math.max(1, lpDailyHrs)).toFixed(1))
    const eKwh = pump?.energyKwhPerM3 ?? 0.39
    const tdh = pump?.tdhMeters ?? 94
    return {
      dailyOutputM3,
      ratedCapacityM3Day: Math.round(ratedCap),
      hourlyFlowM3: Number(qHr.toFixed(1)),
      specificEnergyLabel: `${eKwh.toFixed(3)} kWh/m³ (TDH ${tdh}m)`,
      statusBadge: `ONLINE · LP ${lpDailyHrs}h/day`,
      secondaryMetricLabel: "Rated Bore Capacity",
      secondaryMetricValue: `${Math.round(ratedCap).toLocaleString()} m³/day`,
    }
  }

  if (node.kind === "spring") {
    const spr = springMap.get(node.id)
    const dailyYield = spr?.dailyYieldM3 ?? 1100
    const ratedCap = spr?.ratedCapacityM3Day ?? dailyYield
    return {
      dailyOutputM3: dailyYield,
      ratedCapacityM3Day: ratedCap,
      hourlyFlowM3: Number((dailyYield / 24).toFixed(1)),
      specificEnergyLabel: "0.000 kWh/m³ (₱0.00 Free Gravity)",
      statusBadge: "24H CONTINUOUS GRAVITY",
      secondaryMetricLabel: "Monthly Baseflow",
      secondaryMetricValue: `${(spr?.monthlyVolumeM3 ?? dailyYield * 30).toLocaleString()} m³/mo`,
    }
  }

  const res = reservoirMap.get(node.id)
  const capM3 = res?.capacityM3 ?? 2500
  const curM3 = res?.currentM3 ?? Math.round(capM3 * 0.82)
  const levelPct = res?.levelPct ?? Number(((curM3 / capM3) * 100).toFixed(1))
  const headPsi = res?.pressureHeadPsi ?? 44
  const inflowM3 = res?.dailyInflowM3 ?? 4200
  return {
    dailyOutputM3: inflowM3,
    ratedCapacityM3Day: capM3,
    hourlyFlowM3: Number((inflowM3 / 24).toFixed(1)),
    specificEnergyLabel: `${headPsi} psi Gravity Head`,
    statusBadge: `${res?.status ?? "OPTIMAL BUFFER"} · ${levelPct}% FULL`,
    secondaryMetricLabel: "Active Storage Level",
    secondaryMetricValue: `${curM3.toLocaleString()} / ${capM3.toLocaleString()} m³ (${levelPct}%)`,
  }
}

export function InteractiveDistributionMap({
  zones,
  selectedZoneId,
  onSelectZone,
  avgTariffPhp = 33.18,
  onInspectDetails,
}: InteractiveDistributionMapProps) {
  const { prescriptive, reservoirs } = useDashboard()

  const [activeSector, setActiveSector] = useState<MapSectorId>("all")
  const [baseStyle, setBaseStyle] = useState<BaseMapStyle>("roadmap")
  const [hoveredZoneId, setHoveredZoneId] = useState<number | null>(null)
  const [showPipelines, setShowPipelines] = useState(true)
  const [showShading, setShowShading] = useState(true)
  const [showBadges, setShowBadges] = useState(true)
  const [criticalSpotlight, setCriticalSpotlight] = useState(false)

  // Water Stations / Pumps / Springs / Reservoirs GIS Highlight State
  const [showWaterSources, setShowWaterSources] = useState(true)
  const [spotlightSourcesOnly, setSpotlightSourcesOnly] = useState(false)
  const [sourceFilter, setSourceFilter] = useState<SourceFilterKind>("all")
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null)
  const [hoveredSourceId, setHoveredSourceId] = useState<string | null>(null)

  const [currentZoom, setCurrentZoom] = useState<number>(13)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const maskPolygonRef = useRef<L.Polygon | null>(null)
  const pipelineOverlayRef = useRef<L.ImageOverlay | null>(null)
  const polygonLayerGroupRef = useRef<L.LayerGroup | null>(null)
  const feedLineLayerGroupRef = useRef<L.LayerGroup | null>(null)
  const markerLayerGroupRef = useRef<L.LayerGroup | null>(null)
  const sourceMarkerGroupRef = useRef<L.LayerGroup | null>(null)

  const selectedIdRef = useRef<number | null>(selectedZoneId)
  selectedIdRef.current = selectedZoneId
  const selectedSourceRef = useRef<string | null>(selectedSourceId)
  selectedSourceRef.current = selectedSourceId
  const onSelectRef = useRef(onSelectZone)
  onSelectRef.current = onSelectZone
  const onInspectRef = useRef(onInspectDetails)
  onInspectRef.current = onInspectDetails

  const zoneMap = useMemo(() => {
    const m = new Map<number, DistributionZoneItem>()
    for (const z of zones) {
      m.set(z.id, z)
    }
    return m
  }, [zones])

  const pumpMap = useMemo(() => {
    const m = new Map<string, FacilityScheduleRow>()
    for (const f of prescriptive.facilities) {
      m.set(f.id, f)
    }
    return m
  }, [prescriptive.facilities])

  const springMap = useMemo(() => {
    const m = new Map<string, GravitySpringRow>()
    for (const g of prescriptive.gravitySprings ?? []) {
      m.set(g.id, g)
    }
    return m
  }, [prescriptive.gravitySprings])

  const reservoirMap = useMemo(() => {
    const m = new Map<string, DistributionReservoirItem>()
    for (const r of reservoirs) {
      m.set(r.id, r)
    }
    return m
  }, [reservoirs])

  const filteredSources = useMemo(
    () =>
      TCWD_WATER_INFRASTRUCTURE.filter((node) =>
        sourceFilter === "all" ? true : node.kind === sourceFilter
      ),
    [sourceFilter]
  )

  const activeFocusSource = useMemo(() => {
    const id = hoveredSourceId ?? selectedSourceId
    return id ? (WATER_INFRASTRUCTURE_BY_ID[id] ?? null) : null
  }, [hoveredSourceId, selectedSourceId])

  const servedZonesOfActiveSource = useMemo(() => {
    if (!activeFocusSource) return new Set<number>()
    return new Set<number>(activeFocusSource.servedZoneIds)
  }, [activeFocusSource])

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
      maxBoundsViscosity: 1,
      minZoom: 12.8,
      maxZoom: 20,
    })

    const lockToTabacoCityBounds = (recenter = false) => {
      map.invalidateSize()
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

    const outerWorldRing: [number, number][] = [
      [12.5, 122.5],
      [12.5, 125],
      [14.5, 125],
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

    const pipeOverlay = L.imageOverlay("/tcwd-pipelines-clean.png?v=2", GIS_IMAGE_BOUNDS, {
      opacity: 0.92,
      interactive: false,
      zIndex: 250,
    }).addTo(map)
    pipelineOverlayRef.current = pipeOverlay

    polygonLayerGroupRef.current = L.layerGroup().addTo(map)
    feedLineLayerGroupRef.current = L.layerGroup().addTo(map)
    markerLayerGroupRef.current = L.layerGroup().addTo(map)
    sourceMarkerGroupRef.current = L.layerGroup().addTo(map)

    mapRef.current = map

    const resizeTimer = globalThis.setTimeout(() => {
      lockToTabacoCityBounds(true)
    }, 180)

    const ro =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            if (mapRef.current) {
              lockToTabacoCityBounds(false)
            }
          })
    if (ro && containerRef.current) {
      ro.observe(containerRef.current)
    }

    return () => {
      globalThis.clearTimeout(resizeTimer)
      ro?.disconnect()
      map.remove()
      mapRef.current = null
      tileLayerRef.current = null
      maskPolygonRef.current = null
      pipelineOverlayRef.current = null
      polygonLayerGroupRef.current = null
      feedLineLayerGroupRef.current = null
      markerLayerGroupRef.current = null
      sourceMarkerGroupRef.current = null
    }
  }, [])

  // Update base map style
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

  // Toggle waterline pipeline overlay
  useEffect(() => {
    const overlay = pipelineOverlayRef.current
    if (!overlay) return
    let targetOpacity = 0
    if (showPipelines) {
      targetOpacity = baseStyle === "hybrid" ? 0.96 : 0.9
    }
    overlay.setOpacity(targetOpacity)
  }, [showPipelines, baseStyle])

  // Render 21 DMA polygons & pins
  useEffect(() => {
    const polyGroup = polygonLayerGroupRef.current
    const markerGroup = markerLayerGroupRef.current
    if (!polyGroup || !markerGroup) return

    polyGroup.clearLayers()
    markerGroup.clearLayers()

    for (const sub of TCWD_ZONE_SUBDIVISIONS) {
      const z = zoneMap.get(sub.zoneId)
      if (!z) continue

      const pal = getZonePalette(z.nrw)
      const isSelected = selectedZoneId === sub.zoneId
      const isHovered = hoveredZoneId === sub.zoneId
      const isCritical = z.nrw >= 20
      const isServedByActiveSource = servedZonesOfActiveSource.has(sub.zoneId)

      const dimmedByCritical = criticalSpotlight && !isCritical && !isSelected && !isHovered
      const dimmedByZoneSelection =
        selectedZoneId !== null && !isSelected && !isHovered && !activeFocusSource
      const dimmedBySourceFocus =
        (spotlightSourcesOnly || activeFocusSource !== null) &&
        !isServedByActiveSource &&
        !isSelected
      const isDimmed = dimmedByCritical || dimmedByZoneSelection || dimmedBySourceFocus

      let fillOpacity = 0.02
      if (isSelected) {
        fillOpacity = 0.44
      } else if (isServedByActiveSource && activeFocusSource !== null) {
        fillOpacity = 0.34
      } else if (isHovered) {
        fillOpacity = 0.36
      } else if (showShading) {
        if (isDimmed) {
          fillOpacity = 0.06
        } else {
          fillOpacity = baseStyle === "hybrid" ? 0.28 : 0.2
        }
      }

      let strokeWeight = 1.6
      if (isSelected) strokeWeight = 3.4
      else if (isServedByActiveSource || isHovered) strokeWeight = 2.6

      const strokeColor =
        isSelected || (isServedByActiveSource && activeFocusSource !== null)
          ? "#0038A8"
          : pal.stroke

      const polygon = L.polygon(sub.latLngPolygon, {
        color: strokeColor,
        weight: strokeWeight,
        opacity: isDimmed ? 0.34 : 0.92,
        dashArray: isSelected || isHovered || isServedByActiveSource ? undefined : "5 3",
        fillColor:
          isSelected || (isServedByActiveSource && activeFocusSource !== null)
            ? "#2563EB"
            : pal.fillHex,
        fillOpacity,
        interactive: true,
      })

      polygon.on("mouseover", () => setHoveredZoneId(sub.zoneId))
      polygon.on("mouseout", () =>
        setHoveredZoneId((prev) => (prev === sub.zoneId ? null : prev))
      )
      polygon.on("click", (ev) => {
        L.DomEvent.stopPropagation(ev)
        setSelectedSourceId(null)
        const nextId = selectedIdRef.current === sub.zoneId ? null : sub.zoneId
        onSelectRef.current(nextId)
        if (nextId !== null) {
          onInspectRef.current?.(nextId)
        }
      })
      polygon.on("dblclick", (ev) => {
        L.DomEvent.stopPropagation(ev)
        setSelectedSourceId(null)
        onSelectRef.current(sub.zoneId)
        onInspectRef.current?.(sub.zoneId)
        mapRef.current?.flyToBounds(sub.latLngPolygon, {
          padding: [42, 42],
          maxZoom: 17,
          duration: 0.65,
        })
      })

      polyGroup.addLayer(polygon)

      const hidePinForSpotlight =
        (criticalSpotlight && !isCritical && !isSelected && !isHovered) ||
        (spotlightSourcesOnly && !isServedByActiveSource && !isSelected)

      if (showBadges && !hidePinForSpotlight) {
        const compact = Boolean(sub.compactBadge) && currentZoom < 14.5 && !isSelected && !isHovered
        const bg = isSelected ? "#0038A8" : "#0F172A"
        const borderCol = isSelected || isServedByActiveSource ? "#93C5FD" : pal.stroke
        const pulseRing = isCritical
          ? `<span style="position:absolute;inset:-3px;border-radius:9999px;border:2px solid #EF4444;opacity:0.55;pointer-events:none;"></span>`
          : ""
        const labelText = compact ? sub.code : `${sub.code} ${z.nrw}%`
        const pinOpacity = isDimmed ? "0.42" : "0.95"
        const pinScale = isSelected ? "scale(1.08)" : "scale(1)"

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
            transform:translate(-50%,-50%) ${pinScale};
            opacity:${pinOpacity};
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
          setSelectedSourceId(null)
          const nextId = selectedIdRef.current === sub.zoneId ? null : sub.zoneId
          onSelectRef.current(nextId)
          if (nextId !== null) {
            onInspectRef.current?.(nextId)
          }
        })

        markerGroup.addLayer(marker)
      }
    }
  }, [
    zones,
    zoneMap,
    selectedZoneId,
    hoveredZoneId,
    showShading,
    showBadges,
    criticalSpotlight,
    spotlightSourcesOnly,
    activeFocusSource,
    servedZonesOfActiveSource,
    baseStyle,
    currentZoom,
  ])

  // Render Water Stations / Pumps / Gravity Springs / Reservoirs & Hydraulic Supply Feed Lines
  useEffect(() => {
    const sourceGroup = sourceMarkerGroupRef.current
    const feedGroup = feedLineLayerGroupRef.current
    if (!sourceGroup || !feedGroup) return

    sourceGroup.clearLayers()
    feedGroup.clearLayers()

    if (!showWaterSources) return

    // Draw hydraulic supply vectors when a water source OR a DMA zone is focused
    if (activeFocusSource) {
      const style = getSourceVisualStyle(activeFocusSource.kind)
      for (const targetZid of activeFocusSource.servedZoneIds) {
        const targetSub = ZONE_SUBDIVISION_BY_ID[targetZid]
        if (!targetSub) continue
        const line = L.polyline([activeFocusSource.latLng, targetSub.latLngCenter], {
          color: style.ringHex,
          weight: 2.6,
          opacity: 0.85,
          dashArray: "6 5",
          interactive: false,
        })
        feedGroup.addLayer(line)
      }
    } else if (selectedZoneId !== null) {
      const targetSub = ZONE_SUBDIVISION_BY_ID[selectedZoneId]
      if (targetSub) {
        for (const src of filteredSources) {
          if (!src.servedZoneIds.includes(selectedZoneId)) continue
          const style = getSourceVisualStyle(src.kind)
          const line = L.polyline([src.latLng, targetSub.latLngCenter], {
            color: style.ringHex,
            weight: 2.1,
            opacity: 0.7,
            dashArray: "5 5",
            interactive: false,
          })
          feedGroup.addLayer(line)
        }
      }
    }

    for (const node of filteredSources) {
      const style = getSourceVisualStyle(node.kind)
      const telemetry = resolveSourceTelemetry(node, pumpMap, springMap, reservoirMap)
      const isSelected = selectedSourceId === node.id
      const isHovered = hoveredSourceId === node.id
      const feedsSelectedZone =
        selectedZoneId !== null && node.servedZoneIds.includes(selectedZoneId)
      const isHighlighted =
        isSelected || isHovered || spotlightSourcesOnly || feedsSelectedZone

      if (isHighlighted) {
        const halo = L.circleMarker(node.latLng, {
          radius: isSelected || isHovered ? 20 : 15,
          color: style.ringHex,
          weight: isSelected ? 2.5 : 1.8,
          opacity: isSelected || isHovered ? 0.9 : 0.65,
          fillColor: style.ringHex,
          fillOpacity: isSelected || isHovered ? 0.24 : 0.14,
          interactive: false,
        })
        sourceGroup.addLayer(halo)
      }

      const showDetailedTag =
        spotlightSourcesOnly || isSelected || isHovered || currentZoom >= 14.3
      const detailSuffix = showDetailedTag
        ? ` · ${telemetry.dailyOutputM3.toLocaleString()} m³/d`
        : ""
      const scaleExpr = isSelected || isHovered ? "scale(1.12)" : "scale(1)"
      const ringBorder = isSelected ? "#FFFFFF" : style.borderHex

      const html = `
        <div style="
          position:relative;
          display:inline-flex;
          align-items:center;
          gap:4px;
          padding:${showDetailedTag ? "3.5px 9px" : "2.5px 7px"};
          border-radius:8px;
          background:${style.bgHex};
          color:#FFFFFF;
          border:2px solid ${ringBorder};
          box-shadow:0 4px 12px rgba(0,56,168,0.38);
          font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
          font-size:${showDetailedTag ? "10.5px" : "9.5px"};
          font-weight:800;
          line-height:1.1;
          white-space:nowrap;
          transform:translate(-50%,-50%) ${scaleExpr};
          cursor:pointer;
          z-index:600;
        ">
          <span>${style.glyph}</span>
          <span>${node.shortCode}${detailSuffix}</span>
        </div>
      `

      const srcMarker = L.marker(node.latLng, {
        zIndexOffset: isSelected || isHovered ? 900 : 500,
        icon: L.divIcon({
          className: "tcwd-water-source-icon",
          html,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
      })

      srcMarker.on("mouseover", () => setHoveredSourceId(node.id))
      srcMarker.on("mouseout", () =>
        setHoveredSourceId((prev) => (prev === node.id ? null : prev))
      )
      srcMarker.on("click", (ev) => {
        L.DomEvent.stopPropagation(ev)
        const nextId = selectedSourceRef.current === node.id ? null : node.id
        setSelectedSourceId(nextId)
        if (nextId !== null) {
          onSelectRef.current(null)
          mapRef.current?.flyTo(node.latLng, Math.max(mapRef.current.getZoom(), 14.8), {
            duration: 0.6,
          })
        }
      })

      sourceGroup.addLayer(srcMarker)
    }
  }, [
    showWaterSources,
    filteredSources,
    selectedSourceId,
    hoveredSourceId,
    selectedZoneId,
    spotlightSourcesOnly,
    activeFocusSource,
    pumpMap,
    springMap,
    reservoirMap,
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
    setSelectedSourceId(null)
    setActiveSector(sub.sector)
    mapRef.current.flyToBounds(sub.latLngPolygon, {
      padding: [44, 44],
      maxZoom: 17,
      duration: 0.65,
    })
  }

  const focusWaterSourceOnMap = (sourceId: string) => {
    const node = WATER_INFRASTRUCTURE_BY_ID[sourceId]
    if (!node) return
    setShowWaterSources(true)
    onSelectZone(null)
    setSelectedSourceId((prev) => (prev === sourceId ? null : sourceId))
    mapRef.current?.flyTo(node.latLng, Math.max(mapRef.current.getZoom(), 15), {
      duration: 0.6,
    })
  }

  const hoveredZone = hoveredZoneId ? (zoneMap.get(hoveredZoneId) ?? null) : null
  const hoveredSub = hoveredZoneId ? (ZONE_SUBDIVISION_BY_ID[hoveredZoneId] ?? null) : null
  const hoveredSource = hoveredSourceId
    ? (WATER_INFRASTRUCTURE_BY_ID[hoveredSourceId] ?? null)
    : null

  const selectedZone = selectedZoneId ? (zoneMap.get(selectedZoneId) ?? null) : null
  const selectedSub = selectedZoneId ? (ZONE_SUBDIVISION_BY_ID[selectedZoneId] ?? null) : null
  const selectedSource = selectedSourceId
    ? (WATER_INFRASTRUCTURE_BY_ID[selectedSourceId] ?? null)
    : null

  const connectedSourcesForSelectedZone = useMemo(() => {
    if (!selectedZone) return []
    return TCWD_WATER_INFRASTRUCTURE.filter((src) =>
      src.servedZoneIds.includes(selectedZone.id)
    )
  }, [selectedZone])

  const pumpCount = TCWD_WATER_INFRASTRUCTURE.filter((n) => n.kind === "pump").length
  const springCount = TCWD_WATER_INFRASTRUCTURE.filter((n) => n.kind === "spring").length
  const reservoirCount = TCWD_WATER_INFRASTRUCTURE.filter((n) => n.kind === "reservoir").length

  return (
    <div className="space-y-2.5">
      {/* Sector Fly-To Bar + Layer Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 bg-slate-50/90 border border-slate-200/80 rounded-xl p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1.5 flex items-center gap-1">
            <Compass size={11} className="text-[#0038A8]" />
            Fly To:
          </span>
          {SECTOR_TABS.map((tab) => (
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
            onClick={() => setShowWaterSources((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer ${
              showWaterSources
                ? "bg-[#0038A8] text-white border-[#0038A8] shadow-2xs"
                : "bg-white text-slate-600 border-slate-200 hover:text-slate-900"
            }`}
            title="Show or hide TCWD Pumping Stations, Mayon Gravity Springs, and Elevated Reservoirs"
          >
            <Zap size={11} />
            <span>Pumps &amp; Sources ({TCWD_WATER_INFRASTRUCTURE.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSpotlightSourcesOnly((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer ${
              spotlightSourcesOnly
                ? "bg-cyan-700 text-white border-cyan-700 shadow-2xs"
                : "bg-white text-slate-600 border-slate-200 hover:text-[#0038A8]"
            }`}
            title="Highlight all Pumping Stations, Deep Wells, and Springs by dimming background zone shading"
          >
            <Sparkles size={11} />
            <span>Highlight Sources</span>
          </button>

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
            <span>Zone Pins</span>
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

      {/* Interactive Water Stations, Pumps & Gravity Springs Quick-Locator Strip */}
      {showWaterSources && (
        <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Water Infrastructure:
            </span>
            <button
              type="button"
              onClick={() => setSourceFilter("all")}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                sourceFilter === "all"
                  ? "bg-[#0038A8] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All ({TCWD_WATER_INFRASTRUCTURE.length})
            </button>
            <button
              type="button"
              onClick={() => setSourceFilter("pump")}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                sourceFilter === "pump"
                  ? "bg-[#0038A8] text-white"
                  : "bg-blue-50 text-[#0038A8] hover:bg-blue-100"
              }`}
            >
              <Zap size={10} />
              <span>Pump Stations ({pumpCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setSourceFilter("spring")}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                sourceFilter === "spring"
                  ? "bg-cyan-700 text-white"
                  : "bg-cyan-50 text-cyan-800 hover:bg-cyan-100"
              }`}
            >
              <Waves size={10} />
              <span>Mayon Springs ({springCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setSourceFilter("reservoir")}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                sourceFilter === "reservoir"
                  ? "bg-purple-700 text-white"
                  : "bg-purple-50 text-purple-800 hover:bg-purple-100"
              }`}
            >
              <Database size={10} />
              <span>Reservoirs ({reservoirCount})</span>
            </button>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {filteredSources.map((src) => {
              const isSel = selectedSourceId === src.id
              const vis = getSourceVisualStyle(src.kind)
              return (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => focusWaterSourceOnMap(src.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 cursor-pointer transition-all ${
                    isSel
                      ? "bg-[#0038A8] text-white border-[#0038A8] shadow-2xs"
                      : `${vis.pillClass} hover:opacity-85`
                  }`}
                  title={`${src.name} (${src.barangay}) — Click to locate & trace supplied DMA zones`}
                >
                  {vis.glyph} {src.shortCode}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Live Google-Maps-Style Interactive GIS Map Container */}
      <div className="relative z-0 isolate rounded-xl border border-slate-300/90 bg-slate-100 overflow-hidden shadow-sm">
        {/* Map / Satellite / Terrain Switcher (Top-Left) */}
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

        {/* Compact Map Legend (Bottom-Left) */}
        {showWaterSources && (
          <div className="absolute bottom-3 left-3 z-[500] hidden sm:flex items-center gap-2.5 rounded-lg bg-white/95 backdrop-blur border border-slate-200 shadow-sm px-2.5 py-1.5 text-[10px] font-semibold text-slate-700">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0038A8]" />
              ⚡ Pump Station
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0E7490]" />
              💧 Gravity Spring
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#6D28D9]" />
              🏛 Reservoir
            </span>
          </div>
        )}

        {/* Floating Zoom Controls (Bottom-Right) */}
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
            onClick={() => {
              setSelectedSourceId(null)
              setSpotlightSourcesOnly(false)
              applySectorPreset("all")
            }}
            className="p-2 text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Reset to full Tabaco City network"
          >
            <RotateCcw size={14} />
          </button>
        </div>

        {/* Hover HUD Tooltip (Top-Right): Prioritizes hovered Water Source, then hovered DMA Zone */}
        <AnimatePresence>
          {hoveredSource ? (
            <motion.div
              key={hoveredSource.id}
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.12 }}
              className="absolute top-3 right-3 w-72 bg-slate-900/95 text-white backdrop-blur-md border border-slate-700 rounded-xl p-3 shadow-2xl z-[500] pointer-events-none"
            >
              {(() => {
                const vis = getSourceVisualStyle(hoveredSource.kind)
                const tel = resolveSourceTelemetry(
                  hoveredSource,
                  pumpMap,
                  springMap,
                  reservoirMap
                )
                return (
                  <>
                    <div className="flex items-start justify-between gap-2 pb-2 mb-2 border-b border-slate-700/80">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span>{vis.glyph}</span>
                          <span className="text-xs font-bold">{hoveredSource.name}</span>
                        </div>
                        <p className="text-[10px] text-blue-200 mt-0.5">
                          {hoveredSource.barangay} · {hoveredSource.elevationM}m ASL
                        </p>
                      </div>
                      <span
                        className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0"
                        style={{ background: vis.bgHex }}
                      >
                        {hoveredSource.shortCode}
                      </span>
                    </div>
                    <div className="space-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Daily Supply</span>
                        <span className="font-mono font-bold text-emerald-300">
                          {tel.dailyOutputM3.toLocaleString()} m³/d ({tel.hourlyFlowM3} m³/h)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Hydraulics</span>
                        <span className="font-mono text-slate-200">{tel.specificEnergyLabel}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Supplied DMAs</span>
                        <span className="font-mono text-blue-300">
                          {hoveredSource.servedZoneIds
                            .map((id) => `Z${String(id).padStart(2, "0")}`)
                            .join(", ")}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 pt-1.5 border-t border-slate-700/80 text-[10px] text-blue-300 font-medium">
                      Click marker to lock hydraulic feed lines &amp; inspect live telemetry
                    </p>
                  </>
                )
              })()}
            </motion.div>
          ) : hoveredZone && hoveredSub ? (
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
                      className="w-2.5 h-2.5 rounded-full shrink-0"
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
          ) : null}
        </AnimatePresence>

        {/* Leaflet Slippy Map Viewport */}
        <div ref={containerRef} className="w-full h-[470px] sm:h-[520px]" />
      </div>

      {/* Selected Water Source OR Selected DMA Zone Live Supabase Summary Strip */}
      <AnimatePresence mode="wait">
        {selectedSource ? (
          <motion.div
            key={selectedSource.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="rounded-xl border border-blue-200 border-l-4 border-l-[#0038A8] bg-white p-4 shadow-sm"
          >
            {(() => {
              const vis = getSourceVisualStyle(selectedSource.kind)
              const tel = resolveSourceTelemetry(
                selectedSource,
                pumpMap,
                springMap,
                reservoirMap
              )
              return (
                <>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded-md text-white font-mono text-xs font-bold"
                          style={{ background: vis.bgHex }}
                        >
                          {vis.glyph} {selectedSource.shortCode}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900">{selectedSource.name}</h4>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${vis.pillClass}`}
                        >
                          {vis.typeLabel} · {tel.statusBadge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        <span className="font-semibold text-slate-700">Location:</span>{" "}
                        {selectedSource.barangay} ({selectedSource.elevationM}m ASL) ·{" "}
                        <span className="font-semibold text-slate-700">Header Spec:</span>{" "}
                        {selectedSource.transmissionSpec}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-start md:self-auto">
                      <button
                        type="button"
                        onClick={() =>
                          mapRef.current?.flyTo(selectedSource.latLng, 16, { duration: 0.6 })
                        }
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 hover:bg-blue-100 text-[#0038A8] border border-blue-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Maximize2 size={12} />
                        <span>Zoom to Facility</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedSourceId(null)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-500 border border-slate-200 transition-colors cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3">
                    <div className="bg-slate-50/70 rounded-lg p-2.5 border border-slate-200/80">
                      <p className="text-[10px] font-semibold uppercase text-slate-400">
                        Live Daily Supply
                      </p>
                      <p className="text-sm font-bold font-mono text-slate-900 mt-0.5">
                        {tel.dailyOutputM3.toLocaleString()} m³/d
                      </p>
                    </div>
                    <div className="bg-slate-50/70 rounded-lg p-2.5 border border-slate-200/80">
                      <p className="text-[10px] font-semibold uppercase text-slate-400">
                        Hourly Discharge
                      </p>
                      <p className="text-sm font-bold font-mono text-[#0038A8] mt-0.5">
                        {tel.hourlyFlowM3.toLocaleString()} m³/hr
                      </p>
                    </div>
                    <div className="bg-slate-50/70 rounded-lg p-2.5 border border-slate-200/80">
                      <p className="text-[10px] font-semibold uppercase text-slate-400">
                        Specific Energy / Head
                      </p>
                      <p className="text-sm font-bold font-mono text-emerald-700 mt-0.5">
                        {tel.specificEnergyLabel}
                      </p>
                    </div>
                    <div className="bg-slate-50/70 rounded-lg p-2.5 border border-slate-200/80">
                      <p className="text-[10px] font-semibold uppercase text-slate-400">
                        {tel.secondaryMetricLabel}
                      </p>
                      <p className="text-sm font-bold font-mono text-slate-900 mt-0.5">
                        {tel.secondaryMetricValue}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                      Supplied DMA Zones (Click to Inspect):
                    </span>
                    {selectedSource.servedZoneIds.map((zid) => {
                      const zSub = ZONE_SUBDIVISION_BY_ID[zid]
                      const zData = zoneMap.get(zid)
                      return (
                        <button
                          key={zid}
                          type="button"
                          onClick={() => {
                            setSelectedSourceId(null)
                            onSelectZone(zid)
                            onInspectDetails?.(zid)
                          }}
                          className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 hover:bg-blue-100 text-[#0038A8] border border-blue-200 cursor-pointer transition-colors"
                        >
                          Z{String(zid).padStart(2, "0")}{" "}
                          {zSub ? zSub.barangays.split("&")[0].trim() : ""}{" "}
                          {zData ? `(${zData.nrw}%)` : ""}
                        </button>
                      )
                    })}
                  </div>
                </>
              )
            })()}
          </motion.div>
        ) : selectedZone && selectedSub ? (
          <motion.div
            key={selectedZone.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="rounded-xl border border-blue-200 border-l-4 border-l-[#0038A8] bg-white p-4 shadow-sm"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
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
                  <div className="bg-slate-50/70 rounded-lg p-2.5 border border-slate-200/80">
                    <p className="text-[10px] font-semibold uppercase text-slate-400 flex items-center gap-1">
                      <Droplets size={11} className="text-[#0038A8]" /> Billed Consumption
                    </p>
                    <p className="text-sm font-bold font-mono text-slate-900 mt-0.5">
                      {selectedZone.consumption.toLocaleString()} m³/mo
                    </p>
                  </div>
                  <div className="bg-slate-50/70 rounded-lg p-2.5 border border-slate-200/80">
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
                  <div className="bg-slate-50/70 rounded-lg p-2.5 border border-slate-200/80">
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
                  <div className="bg-slate-50/70 rounded-lg p-2.5 border border-slate-200/80">
                    <p className="text-[10px] font-semibold uppercase text-slate-400 flex items-center gap-1">
                      <Users size={11} className="text-slate-500" /> Active Accounts
                    </p>
                    <p className="text-sm font-bold font-mono text-slate-900 mt-0.5">
                      {selectedZone.accounts.toLocaleString()} (
                      {selectedZone.population.toLocaleString()} pop.)
                    </p>
                  </div>
                </div>
              )
            })()}

            {connectedSourcesForSelectedZone.length > 0 && (
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                  Feeding Water Sources / Pumps:
                </span>
                {connectedSourcesForSelectedZone.map((src) => {
                  const vis = getSourceVisualStyle(src.kind)
                  return (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => focusWaterSourceOnMap(src.id)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border cursor-pointer transition-colors ${vis.pillClass}`}
                    >
                      {vis.glyph} {src.shortCode} · {src.name.replace(" Pumping Station", "")}
                    </button>
                  )
                })}
              </div>
            )}
          </motion.div>
        ) : (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-slate-500 bg-slate-50/80 border border-slate-200/70 rounded-lg px-3 py-2">
            <span className="flex items-center gap-1.5">
              <MapPin size={12} className="text-[#0038A8]" />
              <span>
                <strong>Interactive Tabaco City GIS Map:</strong> Click any{" "}
                <strong>⚡ Pump Station</strong>, <strong>💧 Mayon Gravity Spring</strong>, or{" "}
                <strong>🏛 Reservoir</strong> to highlight its hydraulic supply lines and live
                Supabase output, or click any of the <strong>21 DMA portions</strong> to inspect
                zone telemetry.
              </span>
            </span>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
