import type { ZoneStatus } from "../types"

export const ZONES = [
  { id: 1,  name: "Zone 01", consumption: 18240, nrw: 24.2, accounts: 892,  population: 4120, status: "critical" as ZoneStatus, trend: [14200,15400,16100,16900,17600,18240] },
  { id: 2,  name: "Zone 02", consumption: 22150, nrw: 27.0, accounts: 1124, population: 5280, status: "critical" as ZoneStatus, trend: [18200,19400,20100,20900,21600,22150] },
  { id: 3,  name: "Zone 03", consumption: 14320, nrw: 18.4, accounts: 698,  population: 3140, status: "warning"  as ZoneStatus, trend: [13100,13400,13800,14000,14200,14320] },
  { id: 4,  name: "Zone 04", consumption: 11840, nrw: 14.8, accounts: 582,  population: 2680, status: "normal"   as ZoneStatus, trend: [11200,11400,11500,11600,11720,11840] },
  { id: 5,  name: "Zone 05", consumption: 9420,  nrw: 16.2, accounts: 461,  population: 2100, status: "warning"  as ZoneStatus, trend: [8800,9000,9100,9200,9320,9420]    },
  { id: 6,  name: "Zone 06", consumption: 8760,  nrw: 12.4, accounts: 428,  population: 1980, status: "normal"   as ZoneStatus, trend: [8400,8500,8580,8640,8700,8760]    },
  { id: 7,  name: "Zone 07", consumption: 16480, nrw: 19.8, accounts: 802,  population: 3720, status: "warning"  as ZoneStatus, trend: [14800,15200,15600,15900,16200,16480] },
  { id: 8,  name: "Zone 08", consumption: 7840,  nrw: 11.2, accounts: 384,  population: 1760, status: "normal"   as ZoneStatus, trend: [7500,7580,7640,7700,7770,7840]    },
  { id: 9,  name: "Zone 09", consumption: 10240, nrw: 17.6, accounts: 502,  population: 2320, status: "warning"  as ZoneStatus, trend: [9600,9800,9940,10040,10140,10240]  },
  { id: 10, name: "Zone 10", consumption: 6480,  nrw: 10.8, accounts: 318,  population: 1440, status: "normal"   as ZoneStatus, trend: [6200,6280,6340,6400,6440,6480]    },
  { id: 11, name: "Zone 11", consumption: 8920,  nrw: 15.4, accounts: 437,  population: 2020, status: "warning"  as ZoneStatus, trend: [8500,8620,8720,8800,8860,8920]    },
  { id: 12, name: "Zone 12", consumption: 5840,  nrw: 9.8,  accounts: 286,  population: 1320, status: "normal"   as ZoneStatus, trend: [5600,5680,5720,5770,5810,5840]    },
  { id: 13, name: "Zone 13", consumption: 9180,  nrw: 16.8, accounts: 449,  population: 2080, status: "warning"  as ZoneStatus, trend: [8700,8820,8940,9020,9100,9180]    },
  { id: 14, name: "Zone 14", consumption: 7420,  nrw: 13.2, accounts: 363,  population: 1680, status: "normal"   as ZoneStatus, trend: [7100,7180,7260,7320,7380,7420]    },
  { id: 15, name: "Zone 15", consumption: 14840, nrw: 22.3, accounts: 726,  population: 3360, status: "critical" as ZoneStatus, trend: [12800,13200,13600,14000,14400,14840] },
  { id: 16, name: "Zone 16", consumption: 8640,  nrw: 14.6, accounts: 423,  population: 1960, status: "normal"   as ZoneStatus, trend: [8200,8320,8420,8500,8580,8640]    },
  { id: 17, name: "Zone 17", consumption: 10480, nrw: 18.9, accounts: 513,  population: 2380, status: "warning"  as ZoneStatus, trend: [9800,10000,10140,10260,10380,10480] },
  { id: 18, name: "Zone 18", consumption: 6820,  nrw: 11.6, accounts: 334,  population: 1540, status: "normal"   as ZoneStatus, trend: [6500,6580,6640,6700,6760,6820]    },
  { id: 19, name: "Zone 19", consumption: 9640,  nrw: 17.2, accounts: 472,  population: 2180, status: "warning"  as ZoneStatus, trend: [9100,9240,9360,9460,9560,9640]    },
  { id: 20, name: "Zone 20", consumption: 11240, nrw: 20.4, accounts: 550,  population: 2540, status: "critical" as ZoneStatus, trend: [10200,10480,10720,10920,11080,11240] },
  { id: 21, name: "Zone 21", consumption: 10120, nrw: 13.8, accounts: 495,  population: 2280, status: "normal"   as ZoneStatus, trend: [9200,9400,9600,9800,9980,10120] },
]

export const TOP10_ZONES = [...ZONES].sort((a, b) => b.consumption - a.consumption).slice(0, 10)

export const ANNUAL_TREND = [
  { year: "2017", consumption: 168420, revenue: 4218000, nrw: 32.1 },
  { year: "2018", consumption: 172840, revenue: 4445000, nrw: 30.8 },
  { year: "2019", consumption: 178920, revenue: 4602000, nrw: 29.4 },
  { year: "2020", consumption: 165380, revenue: 4224000, nrw: 31.2 },
  { year: "2021", consumption: 171240, revenue: 4398000, nrw: 29.8 },
  { year: "2022", consumption: 180560, revenue: 4702000, nrw: 28.8 },
  { year: "2023", consumption: 187240, revenue: 4891000, nrw: 28.3 },
  { year: "2024", consumption: 190120, revenue: 5042000, nrw: 28.1 },
  { year: "2025", consumption: 193748, revenue: 5249087, nrw: 28.0 },
]

export const FORECAST_DATA = [
  { month: "Jan '24", actual: 168240 },
  { month: "Apr '24", actual: 174480 },
  { month: "Jul '24", actual: 181920 },
  { month: "Oct '24", actual: 185640 },
  { month: "Jan '25", actual: 175480 },
  { month: "Apr '25", actual: 178420 },
  { month: "Jul '25", actual: 190340 },
  { month: "Sep '25", actual: 193748 },
  { month: "Oct '25", forecast: 196200, ci_low: 189000, ci_high: 203400 },
  { month: "Nov '25", forecast: 198400, ci_low: 190800, ci_high: 206000 },
  { month: "Dec '25", forecast: 195600, ci_low: 187800, ci_high: 203400 },
  { month: "Jan '26", forecast: 201800, ci_low: 193200, ci_high: 210400 },
  { month: "Feb '26", forecast: 210400, ci_low: 199800, ci_high: 221000 },
  { month: "Mar '26", forecast: 218600, ci_low: 207200, ci_high: 230000 },
  { month: "Apr '26", forecast: 222800, ci_low: 210400, ci_high: 235200 },
  { month: "May '26", forecast: 216400, ci_low: 204000, ci_high: 228800 },
]

export const SUPPLY_DEMAND = [
  { month: "Jan '25", actualSupply: 271200, supply: 255000, demand: 175480 },
  { month: "Feb '25", actualSupply: 264800, supply: 255000, demand: 168240 },
  { month: "Mar '25", actualSupply: 268400, supply: 255000, demand: 172860 },
  { month: "Apr '25", actualSupply: 274100, supply: 255000, demand: 178420 },
  { month: "May '25", actualSupply: 279500, supply: 255000, demand: 182640 },
  { month: "Jun '25", actualSupply: 282400, supply: 255000, demand: 186920 },
  { month: "Jul '25", actualSupply: 285100, supply: 255000, demand: 190340 },
  { month: "Aug '25", actualSupply: 286800, supply: 255000, demand: 192480 },
  { month: "Sep '25", actualSupply: 288400, supply: 255000, demand: 193748 },
  { month: "Oct '25", actualSupply: 289100, supply: 255000, demand: 196200 },
  { month: "Nov '25", actualSupply: 287400, supply: 255000, demand: 198400 },
  { month: "Dec '25", actualSupply: 284200, supply: 255000, demand: 195600 },
  { month: "Jan '26", supply: 248000, demand: 201800 },
  { month: "Feb '26", supply: 235000, demand: 210400 },
  { month: "Mar '26", supply: 224000, demand: 218600 },
  { month: "Apr '26", supply: 218000, demand: 222800 },
  { month: "May '26", supply: 228000, demand: 216400 },
  { month: "Jun '26", supply: 242000, demand: 210800 },
]

export const CUSTOMER_CLASS = [
  { name: "Residential",     value: 112840, revenue: 3482000, accounts: 8240, color: "#0038A8" },
  { name: "Commercial",      value: 10680,  revenue: 621000,  accounts: 680,  color: "#0284C7" },
  { name: "Government",      value: 11200,  revenue: 784000,  accounts: 220,  color: "#10B981" },
  { name: "Semi-Commercial", value: 4779,   revenue: 298000,  accounts: 860,  color: "#F59E0B" },
]

export const ALERTS_DATA = [
  { id: 1, severity: "critical" as const, title: "Zone 2 NRW exceeds 27% — Isolation Forest Confirmed",     detail: "Detected loss gap of 4,200 m³. Correlates with drop in pump discharge pressure at Station 2.", zone: "Zone 2",     timestamp: "Sep 12, 08:42", algorithm: "Isolation Forest", category: "nrw",      status: "active" },
  { id: 2, severity: "critical" as const, title: "Dry Season Demand Spike — Zone 1 & Zone 15 (Feb–Apr '26)", detail: "LSTM predicts +22% spike above Q1 baseline. Initiate early rationing protocol.", zone: "Zone 1, 15",  timestamp: "Sep 11, 14:18", algorithm: "LSTM",             category: "shortage", status: "active" },
  { id: 3, severity: "warning"  as const, title: "Zone 7 NRW 3-month upward trend detected",                 detail: "NRW rose 16.2% → 19.8% over Q3 2025. Possible meter aging or new illegal connection.",  zone: "Zone 7",     timestamp: "Sep 10, 09:22", algorithm: "SARIMA",           category: "nrw",      status: "active" },
  { id: 4, severity: "warning"  as const, title: "Karangahan (PMP-02) efficiency below 78% rated capacity",    detail: "Operating at 71.4% efficiency. Maintenance interval overdue by 22 days.",              zone: "All Zones",  timestamp: "Sep 09, 16:44", algorithm: "IoT Sensor",       category: "pump",     status: "active" },
  { id: 5, severity: "warning"  as const, title: "Zone 15 anomalous night-flow — min flow 180% above avg",   detail: "Minimum Night Flow anomaly. Possible main line break in sector 15-C.",                  zone: "Zone 15",    timestamp: "Sep 08, 02:14", algorithm: "K-Means",          category: "nrw",      status: "active" },
  { id: 6, severity: "info"     as const, title: "Zone 20 approaching LWUA NRW threshold at 20.4%",          detail: "Recommend pre-emptive meter audit for accounts with >5 year meter installation.",        zone: "Zone 20",    timestamp: "Sep 07, 11:03", algorithm: "Threshold",        category: "nrw",      status: "active" },
  { id: 7, severity: "info"     as const, title: "San Antonio no. 2 (PMP-06) maintenance window — Sep 25–27",          detail: "Planned 48-hour maintenance. Activate reservoir buffer and contingency supply protocol.", zone: "All Zones",  timestamp: "Sep 06, 08:00", algorithm: "Scheduled",        category: "pump",     status: "active" },
  { id: 8, severity: "info"     as const, title: "Q4 2025 Rate Adjustment — LWUA Circular 004-2025",          detail: "Scheduled tariff review. Prepare billing system update for November 1, 2025.",           zone: "All Zones",  timestamp: "Sep 05, 09:15", algorithm: "System Notice",    category: "info",     status: "active" },
]

export const PUMP_SCHEDULE = [
  { station: "San Antonio no. 2 (PMP-06)",  block: "12AM–6AM", current: 5.5, optimized: 6.0, delta: 0.5,  costCurrent: 46904, costOptimized: 38420, savings: 8.2  },
  { station: "San Antonio no. 2 (PMP-06)",  block: "6AM–12PM", current: 6.0, optimized: 5.2, delta: -0.8, costCurrent: 57940, costOptimized: 33180, savings: 12.4 },
  { station: "San Antonio no. 2 (PMP-06)",  block: "12PM–6PM", current: 5.8, optimized: 4.8, delta: -1.0, costCurrent: 36800, costOptimized: 30640, savings: 16.8 },
  { station: "San Antonio no. 2 (PMP-06)",  block: "6PM–12AM", current: 4.5, optimized: 5.8, delta: 1.3,  costCurrent: 38240, costOptimized: 37040, savings: -3.1 },
  { station: "San Antonio no. 1 (PMP-05)",  block: "12AM–6AM", current: 4.0, optimized: 4.5, delta: 0.5,  costCurrent: 15400, costOptimized: 14320, savings: 7.2  },
  { station: "San Antonio no. 1 (PMP-05)",  block: "6AM–12PM", current: 5.5, optimized: 4.2, delta: -1.3, costCurrent: 16400, costOptimized: 13380, savings: 18.4 },
  { station: "San Antonio no. 1 (PMP-05)",  block: "12PM–6PM", current: 5.0, optimized: 3.8, delta: -1.2, costCurrent: 15660, costOptimized: 12120, savings: 22.6 },
  { station: "San Antonio no. 1 (PMP-05)",  block: "6PM–12AM", current: 3.5, optimized: 4.8, delta: 1.3,  costCurrent: 14000, costOptimized: 15300, savings: -9.2 },
  { station: "Karangahan (PMP-02)",  block: "12AM–6AM", current: 3.0, optimized: 3.8, delta: 0.8,  costCurrent: 10340, costOptimized: 9640,  savings: 6.8  },
  { station: "Karangahan (PMP-02)",  block: "6AM–12PM", current: 4.5, optimized: 3.2, delta: -1.3, costCurrent: 10180, costOptimized: 8120,  savings: 20.4 },
  { station: "Karangahan (PMP-02)",  block: "12PM–6PM", current: 4.0, optimized: 2.9, delta: -1.1, costCurrent: 9420,  costOptimized: 7360,  savings: 24.2 },
  { station: "Karangahan (PMP-02)",  block: "6PM–12AM", current: 2.5, optimized: 3.6, delta: 1.1,  costCurrent: 8920,  costOptimized: 9140,  savings: -2.4 },
]

export const WEATHER_FORECAST = [
  { day: "Fri", date: "Aug 22", icon: "sun",   high: 34, low: 26, precip: 5  },
  { day: "Sat", date: "Aug 23", icon: "cloud", high: 33, low: 26, precip: 15 },
  { day: "Sun", date: "Aug 24", icon: "rain",  high: 31, low: 25, precip: 75 },
  { day: "Mon", date: "Aug 25", icon: "rain",  high: 29, low: 24, precip: 82 },
  { day: "Tue", date: "Aug 26", icon: "cloud", high: 30, low: 25, precip: 40 },
  { day: "Wed", date: "Aug 27", icon: "sun",   high: 33, low: 26, precip: 8  },
  { day: "Thu", date: "Aug 28", icon: "sun",   high: 34, low: 27, precip: 5  },
  { day: "Fri", date: "Aug 29", icon: "cloud", high: 33, low: 26, precip: 20 },
  { day: "Sat", date: "Aug 30", icon: "storm", high: 28, low: 24, precip: 90 },
  { day: "Sun", date: "Aug 31", icon: "rain",  high: 27, low: 23, precip: 88 },
]

export const TEMP_DEMAND = [
  { temp: 25, demand: 5420 }, { temp: 26, demand: 5680 }, { temp: 27, demand: 5920 },
  { temp: 28, demand: 6180 }, { temp: 29, demand: 6440 }, { temp: 30, demand: 6840 },
  { temp: 31, demand: 7220 }, { temp: 32, demand: 7680 }, { temp: 33, demand: 8240 },
  { temp: 34, demand: 8820 }, { temp: 35, demand: 9480 }, { temp: 36, demand: 10240 },
]

export const TYPHOON_LOG = [
  { name: "Super Typhoon Rolly (Goni)", date: "Oct 31, 2020", rainfall: "187 mm/24hr", category: "CAT 5", recovery: "18 days", loss: "62,400 m³" },
  { name: "Typhoon Reming (Durian)",    date: "Nov 30, 2006", rainfall: "242 mm/24hr", category: "CAT 4", recovery: "31 days", loss: "N/A (pre-2017)" },
  { name: "Typhoon Nina (Nock-Ten)",    date: "Dec 25, 2016", rainfall: "134 mm/24hr", category: "CAT 3", recovery: "9 days",  loss: "N/A (pre-2017)" },
  { name: "Typhoon Quinta (Molave)",    date: "Oct 26, 2020", rainfall: "98 mm/24hr",  category: "CAT 2", recovery: "6 days",  loss: "28,100 m³" },
]

export const HEATMAP_MONTHS = ["Oct '24","Nov '24","Dec '24","Jan '25","Feb '25","Mar '25","Apr '25","May '25","Jun '25","Jul '25","Aug '25","Sep '25"]

export const HEATMAP_DATA = ZONES.map(z => ({
  zone: `Zone ${String(z.id).padStart(2,"0")}`,
  values: HEATMAP_MONTHS.map((_, i) => Math.round(z.consumption * (0.82 + (i / HEATMAP_MONTHS.length) * 0.2 + (Math.sin(i * 0.5) * 0.05))))
}))

export const TOP_ACCOUNTS = [
  { id: "ACC-00023", zone: "Zone 2", class: "Government",    monthly: 2840, bill: 168420, flag: "82% above gov avg — Flag for audit" },
  { id: "ACC-00487", zone: "Zone 1", class: "Commercial",    monthly: 2210, bill: 132600, flag: "High-density commercial complex"    },
  { id: "ACC-01094", zone: "Zone 7", class: "Commercial",    monthly: 1980, bill: 118800, flag: "Consistent above-baseline trend"    },
  { id: "ACC-00318", zone: "Zone 15",class: "Residential",   monthly: 1740, bill: 104400, flag: "Suspected sub-metering violation"   },
  { id: "ACC-00762", zone: "Zone 3", class: "Semi-Commercial",monthly:1520, bill: 91200,  flag: "Seasonal irrigation spike"          },
]

export const ALLOC_DIRECTIVES = [
  { title: "Shift Zone 21 pumping 2h to off-peak tariff window",         saving: "₱27,000/mo",  priority: "high"   },
  { title: "Reduce Booster B afternoon run by 1.1h — demand covered",    saving: "₱18,400/mo",  priority: "high"   },
  { title: "Pre-position reservoir buffer 48h before Pump Station maint.", saving: "₱9,200/mo",   priority: "medium" },
  { title: "Implement Zone 9 pressure step-down 12AM–5AM",               saving: "₱11,800/mo",  priority: "medium" },
  { title: "Schedule Zone 15 bulk meter calibration — NRW flag",         saving: "Est. ₱7,500/mo NRW recovery", priority: "low" },
]

export const ZONE_BARANGAY_MAP: Record<number, string> = {
  1: "Brgy. Quinale & Divino Rostro",
  2: "Brgy. Panal & San Juan",
  3: "Brgy. Basud, Tagas & Cobo",
  4: "Brgy. Bacolod & Cormidal",
  5: "Brgy. Bombon & Tayhi",
  6: "Brgy. Pawa",
  7: "Brgy. Bangkilingan & Karangahan",
  8: "Brgy. San Carlos",
  9: "Brgy. Matagbak & Guinobat",
  10: "Brgy. Bariw / Malinao Boundary",
  11: "Brgy. San Lorenzo & Salvacion",
  12: "Brgy. Cabangan & San Ramon",
  13: "Brgy. Pinagbobong",
  14: "Brgy. Basagan & San Isidro",
  15: "Brgy. Sto. Cristo & San Roque",
  16: "Brgy. Mariroc & Bongabong",
  17: "Brgy. Comon & Sitio Nagsipit",
  18: "Brgy. Bantayan & Quinastillojan",
  19: "Brgy. Vicente",
  20: "Brgy. Fatima",
  21: "Brgy. San Antonio",
}

