import {
  LayoutDashboard, BarChart3, TrendingUp, Droplets, CloudSun, Map,
  Grid3x3, Zap, Bell, Download
} from "lucide-react"
import type { NavItem, ScreenId } from "../types"

export const NAV_ITEMS: NavItem[] = [
  { id: "dashboard",    label: "Dashboard",    sublabel: "Executive Overview",     icon: LayoutDashboard },
  { id: "descriptive",  label: "Descriptive",  sublabel: "Data Overview",           icon: BarChart3       },
  { id: "predictive",   label: "Predictive",   sublabel: "Demand Forecasting",      icon: TrendingUp      },
  { id: "shortage",     label: "Shortage",     sublabel: "Supply Monitoring",       icon: Droplets        },
  { id: "weather",      label: "Weather",      sublabel: "Weather & Climate",       icon: CloudSun        },
  { id: "nrw",          label: "NRW Map",      sublabel: "Hotspot Analysis",        icon: Map             },
  { id: "zones",        label: "Zones",        sublabel: "Service Zone Analysis",   icon: Grid3x3         },
  { id: "optimization", label: "Optimization", sublabel: "Pump Scheduling",         icon: Zap             },
  { id: "alerts",       label: "Alerts",       sublabel: "Notifications",           icon: Bell, badge: 8  },
  { id: "export",       label: "Export",       sublabel: "Report Builder",          icon: Download        },
]

export const SCREEN_LABELS: Record<ScreenId, string> = {
  dashboard:    "Dashboard",
  descriptive:  "Descriptive Analytics",
  predictive:   "Demand Forecasting",
  shortage:     "Supply & Shortage",
  weather:      "Weather & Climate",
  nrw:          "NRW Hotspot Map",
  zones:        "Service Zone Analysis",
  optimization: "Prescriptive Optimization",
  alerts:       "Alerts & Notifications",
  export:       "Export & Reports",
}

export interface SearchItem {
  id: string
  title: string
  category: "Zone / Barangay" | "Analytics Module" | "Production Facility" | "Algorithm / Model"
  subtitle: string
  screen: ScreenId
  badge?: string
  zoneId?: number
}

export const SEARCH_REGISTRY: SearchItem[] = [
  // Analytics Modules
  { id: "mod-opt",   title: "Prescriptive Optimization & Pump Scheduling", category: "Analytics Module", subtitle: "MILP cost minimization, TOU tariffs, and MCDA TOPSIS rationing", screen: "optimization", badge: "Prescriptive" },
  { id: "mod-pred",  title: "Demand Forecasting & Predictive Tier", category: "Analytics Module", subtitle: "Multivariate LSTM, SARIMA, Meta Prophet, and XGBoost models", screen: "predictive", badge: "Predictive" },
  { id: "mod-desc",  title: "Descriptive Analytics & Customer Segmentation", category: "Analytics Module", subtitle: "K-Means clustering (k=4), RFM consumer profiling, and historical heatmaps", screen: "descriptive", badge: "Descriptive" },
  { id: "mod-nrw",   title: "NRW Hotspot Analysis & Water Balance Audit", category: "Analytics Module", subtitle: "IWA standard water loss accounting and acoustic sweep schedule", screen: "nrw", badge: "Operations" },
  { id: "mod-short", title: "Supply & Shortage Monitoring", category: "Analytics Module", subtitle: "Sustainable supply capacity, storage gauges, and dry season deficits", screen: "shortage", badge: "Operations" },
  { id: "mod-weath", title: "Weather & Climate Correlation", category: "Analytics Module", subtitle: "PAGASA Doppler live radar, r²=0.72 demand regression, and 10-day forecast", screen: "weather", badge: "External Regressors" },
  { id: "mod-zones", title: "Service Zone-by-Zone Detailed Analysis", category: "Analytics Module", subtitle: "20 zone profiles, diurnal consumption curves, and connection counts", screen: "zones", badge: "Spatial" },
  { id: "mod-alert", title: "Alerts & Operational Notifications", category: "Analytics Module", subtitle: "Centralized threshold monitoring, pressure drop flags, and work orders", screen: "alerts", badge: "Alerts" },
  { id: "mod-exp",   title: "Export & Report Builder (with Executive Notes)", category: "Analytics Module", subtitle: "LWUA compliance documentation, manual annotations, and PDF/CSV export", screen: "export", badge: "Reporting" },
  { id: "mod-dash",  title: "Executive Overview Dashboard", category: "Analytics Module", subtitle: "High-level summary metrics, NRW gauges, and real-time operational status", screen: "dashboard", badge: "Executive" },

  // Zones & Barangays in Tabaco City (Deep-linked with zoneId)
  { id: "zone-01", title: "Zone 1 · Tabaco Center (Poblacion)", category: "Zone / Barangay", subtitle: "Commercial core · 24.2% NRW · 892 accounts · Pop: 4,120", screen: "zones", badge: "Critical Zone", zoneId: 1 },
  { id: "zone-02", title: "Zone 2 · Panal (Poblacion)", category: "Zone / Barangay", subtitle: "High density · 27.0% NRW · 1,124 accounts · Pop: 5,280", screen: "zones", badge: "Critical Zone", zoneId: 2 },
  { id: "zone-03", title: "Zone 3 · Magallanes", category: "Zone / Barangay", subtitle: "Coastal sector · 18.4% NRW · 698 accounts · Pop: 3,140", screen: "zones", badge: "Warning Zone", zoneId: 3 },
  { id: "zone-04", title: "Zone 4 · San Roque", category: "Zone / Barangay", subtitle: "Residential · 14.8% NRW · 582 accounts · Pop: 2,680", screen: "zones", badge: "Normal Zone", zoneId: 4 },
  { id: "zone-05", title: "Zone 5 · Cormidal", category: "Zone / Barangay", subtitle: "Intermediate grid · 16.2% NRW · 461 accounts · Pop: 2,100", screen: "zones", badge: "Warning Zone", zoneId: 5 },
  { id: "zone-06", title: "Zone 6 · Divino Rostro", category: "Zone / Barangay", subtitle: "Residential perimeter · 12.4% NRW · 428 accounts · Pop: 1,980", screen: "zones", badge: "Normal Zone", zoneId: 6 },
  { id: "zone-07", title: "Zone 7 · Sagrada", category: "Zone / Barangay", subtitle: "Rising density · 19.8% NRW · 802 accounts · Pop: 3,720", screen: "zones", badge: "Warning Zone", zoneId: 7 },
  { id: "zone-08", title: "Zone 8 · San Carlos", category: "Zone / Barangay", subtitle: "Stable residential · 11.2% NRW · 384 accounts · Pop: 1,760", screen: "zones", badge: "Normal Zone", zoneId: 8 },
  { id: "zone-09", title: "Zone 9 · Fatima", category: "Zone / Barangay", subtitle: "Mid-level commercial · 17.6% NRW · 502 accounts · Pop: 2,320", screen: "zones", badge: "Warning Zone", zoneId: 9 },
  { id: "zone-10", title: "Zone 10 · San Ramon", category: "Zone / Barangay", subtitle: "Low loss rate · 10.8% NRW · 318 accounts · Pop: 1,440", screen: "zones", badge: "Normal Zone", zoneId: 10 },
  { id: "zone-11", title: "Zone 11 · Tayhi", category: "Zone / Barangay", subtitle: "Urban residential · 15.4% NRW · 437 accounts · Pop: 2,020", screen: "zones", badge: "Normal Zone", zoneId: 11 },
  { id: "zone-12", title: "Zone 12 · Bombon", category: "Zone / Barangay", subtitle: "Lowest NRW baseline · 9.8% NRW · 286 accounts · Pop: 1,320", screen: "zones", badge: "Normal Zone", zoneId: 12 },
  { id: "zone-13", title: "Zone 13 · Matua", category: "Zone / Barangay", subtitle: "Agricultural buffer · 16.8% NRW · 449 accounts · Pop: 2,080", screen: "zones", badge: "Warning Zone", zoneId: 13 },
  { id: "zone-14", title: "Zone 14 · Bangkiling", category: "Zone / Barangay", subtitle: "Perimeter district · 13.2% NRW · 363 accounts · Pop: 1,680", screen: "zones", badge: "Normal Zone", zoneId: 14 },
  { id: "zone-15", title: "Zone 15 · Sto. Cristo", category: "Zone / Barangay", subtitle: "High deficit zone · 22.3% NRW · 726 accounts · Pop: 3,360", screen: "zones", badge: "Critical Zone", zoneId: 15 },
  { id: "zone-16", title: "Zone 16 · Bigaa", category: "Zone / Barangay", subtitle: "Standard distribution · 14.6% NRW · 423 accounts · Pop: 1,960", screen: "zones", badge: "Normal Zone", zoneId: 16 },
  { id: "zone-17", title: "Zone 17 · Quinale Cabaloan", category: "Zone / Barangay", subtitle: "Elevated loss · 18.9% NRW · 513 accounts · Pop: 2,380", screen: "zones", badge: "Warning Zone", zoneId: 17 },
  { id: "zone-18", title: "Zone 18 · Pinagbobong", category: "Zone / Barangay", subtitle: "Low density · 11.6% NRW · 334 accounts · Pop: 1,540", screen: "zones", badge: "Normal Zone", zoneId: 18 },
  { id: "zone-19", title: "Zone 19 · Salvacion", category: "Zone / Barangay", subtitle: "Moderate terrain · 17.2% NRW · 472 accounts · Pop: 2,180", screen: "zones", badge: "Warning Zone", zoneId: 19 },
  { id: "zone-20", title: "Zone 20 · Quinastillohan", category: "Zone / Barangay", subtitle: "High elevation limit · 20.4% NRW · 550 accounts · Pop: 2,540", screen: "zones", badge: "Critical Zone", zoneId: 20 },

  // Water Production & Pumping Stations
  { id: "fac-main",  title: "TCWD Main Pumping Station (San Vicente)", category: "Production Facility", subtitle: "Rated: 120,000 m³/day · Primary deep well intake grid", screen: "optimization", badge: "Active Station" },
  { id: "fac-boost", title: "Booster Station A — Panal Intermediate", category: "Production Facility", subtitle: "Rated: 65,000 m³/day · Pressure regulator for Zone 1 & 2", screen: "optimization", badge: "Active Station" },
  { id: "fac-buang", title: "Booster Station B — Buang High-Elevation", category: "Production Facility", subtitle: "Rated: 45,000 m³/day · High elevation pump for Zone 20", screen: "optimization", badge: "Active Station" },
  { id: "fac-aux",   title: "Sto. Cristo Auxiliary Well & Pump", category: "Production Facility", subtitle: "Rated: 35,000 m³/day · Standby drought reserve facility", screen: "shortage", badge: "Standby Well" },

  // Core Algorithms & Models (Academic & Operational transparency)
  { id: "algo-sarima", title: "SARIMA (2,1,1)×(1,1,1)₁₂ Seasonal Demand Model", category: "Algorithm / Model", subtitle: "Monthly cyclical demand forecasting with 95% confidence bounds", screen: "predictive", badge: "Algorithm" },
  { id: "algo-topsis", title: "TOPSIS Multi-Criteria Zone Prioritization", category: "Algorithm / Model", subtitle: "MCDA ranking of NRW sectors based on density, pipe age, and loss", screen: "optimization", badge: "Algorithm" },
  { id: "algo-pulp",   title: "PuLP / COIN-OR CBC Linear Programming Optimizer", category: "Algorithm / Model", subtitle: "Pump duty cycle optimization under Time-of-Use electricity tariffs", screen: "optimization", badge: "Algorithm" },
  { id: "algo-kmeans", title: "K-Means Customer Clustering & RFM Profiling", category: "Algorithm / Model", subtitle: "Unsupervised segmentation of 19,702 consumer accounts into 4 tiers", screen: "descriptive", badge: "Algorithm" },
]

