export type TelemetryStatus = "LIVE" | "IMPUTED" | "OFFLINE"

export interface ZoneTelemetry {
  zoneId: number
  zoneName: string
  deviceModel: string
  protocol: string
  status: TelemetryStatus
  confidence: number
  latency: string
  rssi: string
  imputationStrategy: string
  batteryStatus: string
  gapTimeline: ("live" | "imputed" | "offline")[]
  notes: string
}

export interface TelemetrySummary {
  overallConfidence: number
  liveNodes: number
  imputedNodes: number
  offlineNodes: number
  lastHeartbeat: string
  packetsReceived: number
  packetsExpected: number
  packetSuccessRate: number
  imputationRate: number
}

export const TELEMETRY_SUMMARY: TelemetrySummary = {
  overallConfidence: 96.3,
  liveNodes: 18,
  imputedNodes: 2,
  offlineNodes: 1,
  lastHeartbeat: "34 seconds ago",
  packetsReceived: 29840,
  packetsExpected: 30996,
  packetSuccessRate: 96.3,
  imputationRate: 3.7
}

// 24-hour simulation pattern generator helper
const makeTimeline = (pattern: "clean" | "minor_gaps" | "offline_tail"): ("live" | "imputed" | "offline")[] => {
  if (pattern === "clean") {
    return Array(24).fill("live")
  }
  if (pattern === "minor_gaps") {
    // 2 hours imputed around hour 14-15
    const arr: ("live" | "imputed" | "offline")[] = Array(24).fill("live")
    arr[13] = "imputed"
    arr[14] = "imputed"
    return arr
  }
  // offline_tail: last 6 hours offline
  const arr: ("live" | "imputed" | "offline")[] = Array(24).fill("live")
  for (let i = 18; i < 24; i++) {
    arr[i] = "offline"
  }
  return arr
}

export const ZONE_TELEMETRY: ZoneTelemetry[] = [
  {
    zoneId: 1,
    zoneName: "Zone 1 - Tabaco Center",
    deviceModel: "Siemens MAG 8000 Flowmeter + Piezoresistive Transducer",
    protocol: "Cellular 4G LTE (MQTT-SN / TLS 1.3)",
    status: "LIVE",
    confidence: 99.8,
    latency: "820 ms",
    rssi: "-64 dBm (Excellent)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Grid Tied + Solar Backup (13.8V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Primary DMA bulk meter. Uninterrupted telemetry over past 720 hours."
  },
  {
    zoneId: 2,
    zoneName: "Zone 2 - Panal / Poblacion",
    deviceModel: "Badger Meter E-Series Ultrasonic Flow Sensor",
    protocol: "Cellular 4G LTE (MQTT-SN / TLS 1.3)",
    status: "LIVE",
    confidence: 98.9,
    latency: "1.2 s",
    rssi: "-72 dBm (Good)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Lithium LiSOCl2 Pack (3.62V)",
    gapTimeline: makeTimeline("clean"),
    notes: "High-density commercial cluster. Flow velocity & pressure within calibrated boundaries."
  },
  {
    zoneId: 3,
    zoneName: "Zone 3 - Tayhi Commercial",
    deviceModel: "KROHNE WATERFLUX 3070 Battery Flowmeter",
    protocol: "LoRaWAN AS923 Gateway Hub #01",
    status: "LIVE",
    confidence: 97.4,
    latency: "3.4 s",
    rssi: "-84 dBm (Stable)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Internal D-Cell Battery (3.58V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Connected to central market riser pipe. 100% transmission success rate."
  },
  {
    zoneId: 4,
    zoneName: "Zone 4 - Fatima North",
    deviceModel: "Schneider Foxboro 200 Pressure Sensor",
    protocol: "LoRaWAN AS923 Gateway Hub #01",
    status: "LIVE",
    confidence: 96.8,
    latency: "4.1 s",
    rssi: "-88 dBm (Fair)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Solar Charged Li-ion (4.12V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Monitors northern pressure gradient toward coast."
  },
  {
    zoneId: 5,
    zoneName: "Zone 5 - Bacolod",
    deviceModel: "Siemens MAG 8000 Flowmeter",
    protocol: "Cellular 4G LTE (MQTT-SN)",
    status: "LIVE",
    confidence: 99.1,
    latency: "1.4 s",
    rssi: "-69 dBm (Good)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Grid Tied (12.0V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Bacolod DMA junction. Consistent bi-directional flow reporting."
  },
  {
    zoneId: 6,
    zoneName: "Zone 6 - Quinale Coastal",
    deviceModel: "Badger Meter E-Series Ultrasonic",
    protocol: "Cellular 4G LTE (MQTT-SN)",
    status: "LIVE",
    confidence: 95.9,
    latency: "2.1 s",
    rssi: "-78 dBm (Good)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Lithium Pack (3.55V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Coastal salinity-resistant enclosure inspected Q3 2025."
  },
  {
    zoneId: 7,
    zoneName: "Zone 7 - San Roque",
    deviceModel: "KROHNE WATERFLUX 3070 Battery Flowmeter",
    protocol: "LoRaWAN AS923 Gateway Hub #02",
    status: "LIVE",
    confidence: 96.2,
    latency: "4.8 s",
    rssi: "-89 dBm (Fair)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Internal D-Cell (3.50V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Minor radio reflection from adjacent highway bridge; packets delivered without retry timeouts."
  },
  {
    zoneId: 8,
    zoneName: "Zone 8 - Tagas West",
    deviceModel: "Schneider Foxboro 200 Pressure Sensor",
    protocol: "LoRaWAN AS923 Gateway Hub #02",
    status: "LIVE",
    confidence: 97.0,
    latency: "3.2 s",
    rssi: "-81 dBm (Good)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Solar Charged Li-ion (4.05V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Nominal pressure stability at 24.2 psi."
  },
  {
    zoneId: 9,
    zoneName: "Zone 9 - Bombon",
    deviceModel: "Siemens MAG 8000 Flowmeter",
    protocol: "Cellular 4G LTE (MQTT-SN)",
    status: "LIVE",
    confidence: 98.4,
    latency: "1.8 s",
    rssi: "-74 dBm (Good)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Grid Tied (12.1V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Critical NRW hotspot DMA. Real-time telemetry monitoring acoustic leak repair progress."
  },
  {
    zoneId: 10,
    zoneName: "Zone 10 - Matungao",
    deviceModel: "Badger Meter E-Series Ultrasonic",
    protocol: "LoRaWAN AS923 Gateway Hub #02",
    status: "LIVE",
    confidence: 95.5,
    latency: "5.1 s",
    rssi: "-92 dBm (Moderate)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Lithium Pack (3.48V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Signal attenuation due to foliage; RF relay antenna recommended for Q1 2026."
  },
  {
    zoneId: 11,
    zoneName: "Zone 11 - San Carlos",
    deviceModel: "KROHNE WATERFLUX 3070 Battery Flowmeter",
    protocol: "Cellular 4G LTE (MQTT-SN)",
    status: "IMPUTED",
    confidence: 86.4,
    latency: "2.4 h (Delayed)",
    rssi: "-98 dBm (Weak)",
    imputationStrategy: "Kalman Filter + 7-Day Autoregressive Smoothing",
    batteryStatus: "Lithium Pack (3.15V - Low Alert)",
    gapTimeline: makeTimeline("minor_gaps"),
    notes: "2 dropped transmission packets during 14:00 rain squall. AquaStat DSS automatically interpolated missing 2-hour interval using 7-day diurnal consumption curve."
  },
  {
    zoneId: 12,
    zoneName: "Zone 12 - Pawa",
    deviceModel: "Schneider Foxboro 200 Pressure Sensor",
    protocol: "LoRaWAN AS923 Gateway Hub #03",
    status: "LIVE",
    confidence: 96.0,
    latency: "3.7 s",
    rssi: "-85 dBm (Good)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Solar Charged Li-ion (3.98V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Steady operational flow. Zero transmission dropouts."
  },
  {
    zoneId: 13,
    zoneName: "Zone 13 - Pinagbobong",
    deviceModel: "Siemens MAG 8000 Flowmeter",
    protocol: "Cellular 4G LTE (MQTT-SN)",
    status: "LIVE",
    confidence: 98.7,
    latency: "1.1 s",
    rssi: "-70 dBm (Good)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Grid Tied + Pumping Station DC (13.6V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Directly colocated with Pinagbobong Deep Well PS. Verified dispatch sync."
  },
  {
    zoneId: 14,
    zoneName: "Zone 14 - San Vicente Upland",
    deviceModel: "Badger Meter E-Series Ultrasonic",
    protocol: "Cellular 4G LTE (MQTT-SN)",
    status: "LIVE",
    confidence: 97.9,
    latency: "1.9 s",
    rssi: "-76 dBm (Good)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Solar Battery (4.18V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Upland elevation reservoir feed. Unaffected by low-altitude weather disturbances."
  },
  {
    zoneId: 15,
    zoneName: "Zone 15 - Bonga High",
    deviceModel: "KROHNE WATERFLUX 3070 Battery Flowmeter",
    protocol: "LoRaWAN AS923 Gateway Hub #03",
    status: "LIVE",
    confidence: 95.1,
    latency: "5.4 s",
    rssi: "-90 dBm (Fair)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Internal D-Cell (3.52V)",
    gapTimeline: makeTimeline("clean"),
    notes: "High static head pressure (36.4 psi). Data stream verified."
  },
  {
    zoneId: 16,
    zoneName: "Zone 16 - Buhian",
    deviceModel: "Schneider Foxboro 200 Pressure Sensor",
    protocol: "LoRaWAN AS923 Gateway Hub #03",
    status: "LIVE",
    confidence: 96.5,
    latency: "4.0 s",
    rssi: "-86 dBm (Fair)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Solar Charged Li-ion (4.02V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Stable peripheral zone connection."
  },
  {
    zoneId: 17,
    zoneName: "Zone 17 - San Antonio Highland",
    deviceModel: "Mechanical Pulse-Emitter Flowmeter + Cellular RTU",
    protocol: "Cellular 4G LTE (Intermittent)",
    status: "IMPUTED",
    confidence: 81.2,
    latency: "3.1 h (Delayed)",
    rssi: "-102 dBm (Weak)",
    imputationStrategy: "Seasonal Diurnal Forward-Fill",
    batteryStatus: "External 12V SLA Battery (11.8V)",
    gapTimeline: makeTimeline("minor_gaps"),
    notes: "High mountain topography causes intermittent cellular handshakes. Values for 13:00-15:00 filled via forward seasonal extrapolation to maintain uninterrupted ML inputs."
  },
  {
    zoneId: 18,
    zoneName: "Zone 18 - Mariroc",
    deviceModel: "Badger Meter E-Series Ultrasonic",
    protocol: "LoRaWAN AS923 Gateway Hub #04",
    status: "LIVE",
    confidence: 94.7,
    latency: "6.2 s",
    rssi: "-93 dBm (Moderate)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Lithium Pack (3.44V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Agricultural boundary node. Normal flow conditions."
  },
  {
    zoneId: 19,
    zoneName: "Zone 19 - Quinastillojan",
    deviceModel: "Siemens MAG 8000 Flowmeter",
    protocol: "Cellular 4G LTE (MQTT-SN)",
    status: "LIVE",
    confidence: 98.2,
    latency: "1.5 s",
    rssi: "-75 dBm (Good)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Grid Tied (12.2V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Outer ring transmission line. Full compliance."
  },
  {
    zoneId: 20,
    zoneName: "Zone 20 - Bogñabong Coastal",
    deviceModel: "Mechanical Dial Meter + Optical AMR Retrofit",
    protocol: "Manual Walk-up Drive-By Sync (Optical Probe)",
    status: "OFFLINE",
    confidence: 58.5,
    latency: "18.2 h (Sync Overdue)",
    rssi: "N/A (Offline Gateway)",
    imputationStrategy: "30-Day Historical Baseline Fallback (§3.4 Graceful Degradation)",
    batteryStatus: "Optical Transceiver Depleted",
    gapTimeline: makeTimeline("offline_tail"),
    notes: "Field AMR optical reader dropped connection following upland lightning strike. System has safely engaged Graceful Degradation: LP optimization and demand models are using the verified 30-day historical Monday baseline. Field work order #TCWD-WO-8422 dispatched."
  },
  {
    zoneId: 21,
    zoneName: "Zone 21 - San Juan / Booster Node",
    deviceModel: "ABB AquaMaster4 Electromagnetic Flowmeter",
    protocol: "Cellular 4G LTE / Modbus TCP",
    status: "LIVE",
    confidence: 97.4,
    latency: "2.1 s",
    rssi: "-78 dBm (Good)",
    imputationStrategy: "Raw Stream Verified",
    batteryStatus: "Grid Tied + UPS Backup (13.6V)",
    gapTimeline: makeTimeline("clean"),
    notes: "Primary booster and deep-well extraction hub. High-volume pumping scheduled for off-peak tariff window."
  }
]

