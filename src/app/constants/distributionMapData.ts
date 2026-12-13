export type MapSectorId = "all" | "poblacion" | "north" | "west" | "south"

export interface ZoneMapSubdivision {
  zoneId: number
  code: string
  barangays: string
  sector: Exclude<MapSectorId, "all">
  sectorLabel: string
  pipeSpec: string
  keyFacility: string
  elevationM: number
  /** Calibrated grid coordinates in [0..1000, 0..656.67] matching /tcwd-pipelines-clean.png */
  polygon: [number, number][]
  labelPos: [number, number]
  /** Real-world Tabaco City [lat, lng] polygon vertices for Leaflet / Google-Maps-style GIS */
  latLngPolygon: [number, number][]
  /** Real-world Tabaco City [lat, lng] pin anchor */
  latLngCenter: [number, number]
  compactBadge?: boolean
}

export const DISTRIBUTION_MAP_VIEWBOX = {
  width: 1000,
  height: 656.67,
} as const

/**
 * Least-squares GPS georeferencing bounds aligning /tcwd-pipelines-clean.png
 * to real OpenStreetMap / satellite barangays of Tabaco City, Albay (<150m RMS error).
 */
export const GIS_OVERLAY_BOUNDS = {
  south: 13.28959,
  west: 123.62511,
  north: 13.38893,
  east: 123.75662,
} as const

export const GIS_IMAGE_BOUNDS: [[number, number], [number, number]] = [
  [GIS_OVERLAY_BOUNDS.south, GIS_OVERLAY_BOUNDS.west],
  [GIS_OVERLAY_BOUNDS.north, GIS_OVERLAY_BOUNDS.east],
]

export function gridToLatLng(vx: number, vy: number): [number, number] {
  const lat =
    GIS_OVERLAY_BOUNDS.north -
    (vy / DISTRIBUTION_MAP_VIEWBOX.height) *
      (GIS_OVERLAY_BOUNDS.north - GIS_OVERLAY_BOUNDS.south)
  const lng =
    GIS_OVERLAY_BOUNDS.west +
    (vx / DISTRIBUTION_MAP_VIEWBOX.width) *
      (GIS_OVERLAY_BOUNDS.east - GIS_OVERLAY_BOUNDS.west)
  return [Number(lat.toFixed(6)), Number(lng.toFixed(6))]
}

/**
 * Strict geographic boundary lock so users can pan/zoom freely inside Tabaco City
 * without drifting into surrounding municipalities (Malinao, Ligao, Malilipot, Bacacay).
 */
export const TABACO_CITY_MAX_BOUNDS: [[number, number], [number, number]] = [
  [13.299, 123.649],
  [13.388, 123.746],
]

/**
 * Exterior perimeter of Tabaco City's mainland TCWD service jurisdiction (in [vx, vy] grid space),
 * used to mask out neighboring municipalities (Malinao, Mount Masaraga, Malilipot, San Miguel Island)
 * so ONLY Tabaco City is displayed on both the Zones and NRW Map views.
 */
const TABACO_CITY_PERIMETER_GRID: [number, number][] = [
  [634, 8],
  [752, 8],
  [765, 58],
  [782, 108],
  [856, 144],
  [868, 220],
  [878, 290],
  [880, 406],
  [786, 404],
  [698, 396],
  [642, 410],
  [642, 484],
  [550, 598],
  [370, 598],
  [440, 470],
  [262, 470],
  [262, 330],
  [200, 330],
  [200, 234],
  [326, 234],
  [326, 189],
  [468, 189],
  [468, 166],
  [592, 132],
  [594, 108],
  [634, 54],
]

export const TABACO_CITY_PERIMETER_LATLNG: [number, number][] = TABACO_CITY_PERIMETER_GRID.map(
  ([vx, vy]) => gridToLatLng(vx, vy)
)

export const MAP_SECTOR_BOUNDS: Record<
  MapSectorId,
  {
    label: string
    bounds: [[number, number], [number, number]]
    description: string
  }
> = {
  all: {
    label: "All Tabaco City (21)",
    bounds: [
      [13.304, 123.651],
      [13.386, 123.743],
    ],
    description: "Complete Tabaco City Water District service network from Bantayan to Tabaco Bay",
  },
  poblacion: {
    label: "Poblacion Core",
    bounds: [
      [13.329, 123.713],
      [13.368, 123.741],
    ],
    description: "Downtown Tabaco Port, Quinale, Panal, Divino Rostro, Sto. Cristo, Fatima & San Lorenzo",
  },
  north: {
    label: "North Corridor",
    bounds: [
      [13.354, 123.704],
      [13.3875, 123.736],
    ],
    description: "Bariw/Malinao, San Carlos Treatment Hub, Pawa & Karangahan Deep Well",
  },
  west: {
    label: "West Wells & Springs",
    bounds: [
      [13.318, 123.650],
      [13.364, 123.706],
    ],
    description: "Bantayan, Quinastillojan, San Antonio Extraction Hub, Basagan & Vicente",
  },
  south: {
    label: "South Watershed",
    bounds: [
      [13.299, 123.674],
      [13.348, 123.734],
    ],
    description: "Sitio Nagsipit Intake Box No. 1 & 2, Comon, Pinagbobong, Mariroc, Bongabong & Cabangan",
  },
}

interface RawSubdivision {
  zoneId: number
  code: string
  barangays: string
  sector: Exclude<MapSectorId, "all">
  sectorLabel: string
  pipeSpec: string
  keyFacility: string
  elevationM: number
  polygon: [number, number][]
  labelPos: [number, number]
  compactBadge?: boolean
}

const RAW_SUBDIVISIONS: RawSubdivision[] = [
  {
    zoneId: 1,
    code: "Z01",
    barangays: "Brgy. Quinale & Divino Rostro",
    sector: "poblacion",
    sectorLabel: "Downtown Port Core",
    pipeSpec: "100mm–150mm PVC / 50mm–75mm Lateral Grid",
    keyFacility: "Tabaco Port & Central Public Market Feeder",
    elevationM: 8.5,
    polygon: [
      [786, 190],
      [854, 190],
      [856, 220],
      [786, 220],
    ],
    labelPos: [821, 205],
    compactBadge: true,
  },
  {
    zoneId: 2,
    code: "Z02",
    barangays: "Brgy. Panal & San Juan",
    sector: "poblacion",
    sectorLabel: "Poblacion Hospital Core",
    pipeSpec: "150mm–200mm AC/PVC Main & 75mm Grid",
    keyFacility: "Ziga Memorial District Hospital & Holy Face Subd. Main",
    elevationM: 11.2,
    polygon: [
      [715, 192],
      [786, 190],
      [786, 226],
      [745, 238],
      [700, 224],
    ],
    labelPos: [746, 210],
    compactBadge: true,
  },
  {
    zoneId: 3,
    code: "Z03",
    barangays: "Brgy. Basud, Tagas & Cobo",
    sector: "poblacion",
    sectorLabel: "Central Urban Spine",
    pipeSpec: "150mm Waterline & 50mm–100mm Distribution Loops",
    keyFacility: "Basud–Tagas Commercial Riser & Baranghawon Junction",
    elevationM: 9.4,
    polygon: [
      [700, 224],
      [745, 238],
      [786, 226],
      [786, 290],
      [698, 290],
      [692, 244],
    ],
    labelPos: [744, 260],
    compactBadge: true,
  },
  {
    zoneId: 4,
    code: "Z04",
    barangays: "Brgy. Bacolod & Cormidal",
    sector: "poblacion",
    sectorLabel: "North Port Coastal Grid",
    pipeSpec: "100mm Waterline & 32mm–63mm Coastal Laterals",
    keyFacility: "Cormidal Coastal Pressure Monitoring Node",
    elevationM: 5.2,
    polygon: [
      [786, 144],
      [848, 148],
      [854, 190],
      [786, 190],
    ],
    labelPos: [819, 168],
    compactBadge: true,
  },
  {
    zoneId: 5,
    code: "Z05",
    barangays: "Brgy. Bombon & Tayhi",
    sector: "poblacion",
    sectorLabel: "North Poblacion Trunk",
    pipeSpec: "150mm–200mm Trunk Main & 75mm PVC Branches",
    keyFacility: "Tayhi–Bombon Bi-Directional DMA Junction",
    elevationM: 9.8,
    polygon: [
      [715, 148],
      [786, 144],
      [786, 190],
      [715, 192],
    ],
    labelPos: [751, 168],
    compactBadge: true,
  },
  {
    zoneId: 6,
    code: "Z06",
    barangays: "Brgy. Pawa",
    sector: "north",
    sectorLabel: "Northern Highway Feeder",
    pipeSpec: "100mm–150mm PVC Highway Transmission Line",
    keyFacility: "Pawa Coastal Feeder Gate Valve Assembly",
    elevationM: 12.4,
    polygon: [
      [692, 118],
      [750, 108],
      [786, 144],
      [715, 148],
    ],
    labelPos: [738, 129],
    compactBadge: true,
  },
  {
    zoneId: 7,
    code: "Z07",
    barangays: "Brgy. Bangkilingan & Karangahan",
    sector: "north",
    sectorLabel: "Karangahan Well Sector",
    pipeSpec: "150mm–200mm Waterline & 75mm PE/PVC Loops",
    keyFacility: "Karangahan Deep Well (PMP-02) & Teacher's Village Grid",
    elevationM: 18.5,
    polygon: [
      [612, 136],
      [692, 118],
      [715, 148],
      [715, 192],
      [700, 224],
      [635, 224],
      [622, 178],
    ],
    labelPos: [666, 176],
  },
  {
    zoneId: 8,
    code: "Z08",
    barangays: "Brgy. San Carlos",
    sector: "north",
    sectorLabel: "San Carlos Treatment Hub",
    pipeSpec: "100mm–150mm PVC & 50mm Distribution Branches",
    keyFacility: "San Carlos Pumping Station, Treatment Facility & Terminal",
    elevationM: 14.2,
    polygon: [
      [642, 58],
      [735, 58],
      [750, 108],
      [692, 118],
      [612, 136],
      [598, 112],
    ],
    labelPos: [682, 88],
  },
  {
    zoneId: 9,
    code: "Z09",
    barangays: "Brgy. Matagbak & Guinobat",
    sector: "west",
    sectorLabel: "Mid-Slope Subdivision Cluster",
    pipeSpec: "75mm–200mm PVC & Moran Estate Subdivision Grid",
    keyFacility: "Sports Complex & Moran Estate Booster Branch",
    elevationM: 22.6,
    polygon: [
      [592, 198],
      [622, 178],
      [635, 224],
      [700, 224],
      [692, 244],
      [698, 290],
      [650, 305],
      [588, 305],
    ],
    labelPos: [638, 258],
  },
  {
    zoneId: 10,
    code: "Z10",
    barangays: "Brgy. Bariw / Malinao Boundary",
    sector: "north",
    sectorLabel: "Northern Boundary Feeder",
    pipeSpec: "50mm–75mm Northern Terminal Waterline",
    keyFacility: "Bariw–Malinao Municipal Boundary Metering Node",
    elevationM: 16.0,
    polygon: [
      [642, 12],
      [742, 12],
      [735, 58],
      [642, 58],
    ],
    labelPos: [690, 34],
  },
  {
    zoneId: 11,
    code: "Z11",
    barangays: "Brgy. San Lorenzo & Salvacion",
    sector: "poblacion",
    sectorLabel: "Southeast Coastal Corridor",
    pipeSpec: "100mm–150mm PVC National Road & 50mm Coastal Loops",
    keyFacility: "San Lorenzo Industrial & Southern Highway Corridor",
    elevationM: 6.8,
    polygon: [
      [786, 290],
      [866, 290],
      [872, 402],
      [786, 396],
    ],
    labelPos: [826, 348],
  },
  {
    zoneId: 12,
    code: "Z12",
    barangays: "Brgy. Cabangan & San Ramon",
    sector: "south",
    sectorLabel: "South Urban Residential Grid",
    pipeSpec: "100mm–150mm Waterline & 50mm Lateral Network",
    keyFacility: "Cabangan Elem. School, Resettlement & City Jail Feeder",
    elevationM: 14.0,
    polygon: [
      [698, 290],
      [786, 290],
      [786, 396],
      [698, 388],
    ],
    labelPos: [744, 340],
  },
  {
    zoneId: 13,
    code: "Z13",
    barangays: "Brgy. Pinagbobong",
    sector: "south",
    sectorLabel: "Pinagbobong Well & Resettlement",
    pipeSpec: "75mm–100mm PVC & NHA Phase 1–2 Lateral Grid",
    keyFacility: "Pinagbobong Deep Well PS & NHA Housing Project",
    elevationM: 38.5,
    polygon: [
      [472, 272],
      [588, 272],
      [588, 388],
      [472, 388],
    ],
    labelPos: [534, 326],
  },
  {
    zoneId: 14,
    code: "Z14",
    barangays: "Brgy. Basagan & San Isidro",
    sector: "west",
    sectorLabel: "Upland Gravity Spring Feed",
    pipeSpec: "150mm–250mm PVC Gravity Transmission Main",
    keyFacility: "Basagan, Tulay na Lupa & San Isidro Hydraulic Spring Intakes",
    elevationM: 64.0,
    polygon: [
      [268, 325],
      [472, 325],
      [448, 465],
      [268, 465],
    ],
    labelPos: [374, 398],
  },
  {
    zoneId: 15,
    code: "Z15",
    barangays: "Brgy. Sto. Cristo & San Roque",
    sector: "poblacion",
    sectorLabel: "East Downtown Coastal Core",
    pipeSpec: "100mm–150mm Cast Iron / PVC Coastal Grid",
    keyFacility: "Sto. Cristo–San Roque High-Head Coastal Distribution Loop",
    elevationM: 6.4,
    polygon: [
      [786, 220],
      [856, 220],
      [860, 248],
      [786, 248],
    ],
    labelPos: [823, 234],
    compactBadge: true,
  },
  {
    zoneId: 16,
    code: "Z16",
    barangays: "Brgy. Mariroc & Bongabong",
    sector: "south",
    sectorLabel: "Bongabong Well & Interconnection",
    pipeSpec: "100mm–150mm PVC & Inter-Connection Trunk Main",
    keyFacility: "Bongabong Well Site & Mariroc Hydraulic Interconnection",
    elevationM: 28.0,
    polygon: [
      [588, 305],
      [650, 305],
      [698, 290],
      [698, 388],
      [635, 402],
      [588, 388],
    ],
    labelPos: [646, 352],
  },
  {
    zoneId: 17,
    code: "Z17",
    barangays: "Brgy. Comon & Sitio Nagsipit",
    sector: "south",
    sectorLabel: "Watershed Intake Box No. 1 & 2",
    pipeSpec: "150mm–200mm PE/PVC Mountain Watershed Transmission",
    keyFacility: "Sitio Nagsipit Intake Box No. 1 & No. 2 Watershed Headworks",
    elevationM: 145.0,
    polygon: [
      [448, 388],
      [588, 388],
      [635, 402],
      [635, 480],
      [545, 594],
      [376, 594],
      [448, 465],
    ],
    labelPos: [525, 482],
  },
  {
    zoneId: 18,
    code: "Z18",
    barangays: "Brgy. Bantayan & Quinastillojan",
    sector: "west",
    sectorLabel: "Western Highway Transmission",
    pipeSpec: "100mm PVC Western Trunk Line (to Ligao Boundary)",
    keyFacility: "Quinastillojan Deep Well & Bantayan Terminal Line",
    elevationM: 52.0,
    polygon: [
      [205, 240],
      [332, 240],
      [332, 325],
      [205, 325],
    ],
    labelPos: [268, 282],
  },
  {
    zoneId: 19,
    code: "Z19",
    barangays: "Brgy. Vicente",
    sector: "west",
    sectorLabel: "Northwest Outer Ring",
    pipeSpec: "63mm–100mm Waterline Outer Ring Transmission",
    keyFacility: "Brgy. Vicente Ring Main & School Cluster Junction",
    elevationM: 42.0,
    polygon: [
      [472, 172],
      [612, 136],
      [622, 178],
      [592, 198],
      [588, 272],
      [472, 272],
    ],
    labelPos: [536, 218],
  },
  {
    zoneId: 20,
    code: "Z20",
    barangays: "Brgy. Fatima",
    sector: "poblacion",
    sectorLabel: "Central-East Coastal Sector",
    pipeSpec: "75mm–150mm PVC & 50mm Coastal Residential Grid",
    keyFacility: "Fatima Coastal District AMR Metering Sector",
    elevationM: 7.5,
    polygon: [
      [786, 248],
      [860, 248],
      [866, 290],
      [786, 290],
    ],
    labelPos: [825, 269],
    compactBadge: true,
  },
  {
    zoneId: 21,
    code: "Z21",
    barangays: "Brgy. San Antonio",
    sector: "west",
    sectorLabel: "Main Deep-Well Extraction Hub",
    pipeSpec: "200mm–300mm PVC(ADB) Primary Transmission Header",
    keyFacility: "San Antonio Wells No. 1 & 2 (PMP-05/06) & Main Reservoir",
    elevationM: 46.0,
    polygon: [
      [332, 195],
      [472, 195],
      [472, 325],
      [332, 325],
    ],
    labelPos: [408, 260],
  },
]

export const TCWD_ZONE_SUBDIVISIONS: ZoneMapSubdivision[] = RAW_SUBDIVISIONS.map((sub) => ({
  ...sub,
  latLngPolygon: sub.polygon.map(([vx, vy]) => gridToLatLng(vx, vy)),
  latLngCenter: gridToLatLng(sub.labelPos[0], sub.labelPos[1]),
}))

export const ZONE_SUBDIVISION_BY_ID: Record<number, ZoneMapSubdivision> = Object.fromEntries(
  TCWD_ZONE_SUBDIVISIONS.map((z) => [z.zoneId, z])
)
