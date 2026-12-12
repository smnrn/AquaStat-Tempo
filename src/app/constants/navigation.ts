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
  category:
    | "Service Zone / DMA"
    | "Analytics Module"
    | "Production Facility"
    | "Algorithm / Model"
    | "Live DMA Telemetry"
    | "Active ML Alert"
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
  { id: "mod-zones", title: "Service Zone-by-Zone Detailed Analysis", category: "Analytics Module", subtitle: "21 service zone profiles, diurnal consumption curves, and connection counts", screen: "zones", badge: "Spatial" },
  { id: "mod-alert", title: "Alerts & Operational Notifications", category: "Analytics Module", subtitle: "Centralized threshold monitoring, pressure drop flags, and work orders", screen: "alerts", badge: "Alerts" },
  { id: "mod-exp",   title: "Export & Report Builder (with Executive Notes)", category: "Analytics Module", subtitle: "LWUA compliance documentation, manual annotations, and PDF/CSV export", screen: "export", badge: "Reporting" },
  { id: "mod-dash",  title: "Executive Overview Dashboard", category: "Analytics Module", subtitle: "High-level summary metrics, NRW gauges, and real-time operational status", screen: "dashboard", badge: "Executive" },

  // Service Zones (DMA 01 - DMA 21)
  { id: "zone-01", title: "Zone 1 (DMA 01)", category: "Service Zone / DMA", subtitle: "Commercial core · 24.2% NRW · 937 accounts · Pop: 3,935", screen: "zones", badge: "Critical Zone", zoneId: 1 },
  { id: "zone-02", title: "Zone 2 (DMA 02)", category: "Service Zone / DMA", subtitle: "High density · 26.8% NRW · 2,749 accounts · Pop: 11,546", screen: "zones", badge: "Critical Zone", zoneId: 2 },
  { id: "zone-03", title: "Zone 3 (DMA 03)", category: "Service Zone / DMA", subtitle: "High volume sector · 18.4% NRW · 2,046 accounts · Pop: 8,593", screen: "zones", badge: "Warning Zone", zoneId: 3 },
  { id: "zone-04", title: "Zone 4 (DMA 04)", category: "Service Zone / DMA", subtitle: "Residential grid · 14.7% NRW · 1,219 accounts · Pop: 5,120", screen: "zones", badge: "Normal Zone", zoneId: 4 },
  { id: "zone-05", title: "Zone 5 (DMA 05)", category: "Service Zone / DMA", subtitle: "Intermediate grid · 16.2% NRW · 761 accounts · Pop: 3,196", screen: "zones", badge: "Warning Zone", zoneId: 5 },
  { id: "zone-06", title: "Zone 6 (DMA 06)", category: "Service Zone / DMA", subtitle: "Residential sector · 12.5% NRW · 510 accounts · Pop: 2,142", screen: "zones", badge: "Normal Zone", zoneId: 6 },
  { id: "zone-07", title: "Zone 7 (DMA 07)", category: "Service Zone / DMA", subtitle: "High demand sector · 19.6% NRW · 1,437 accounts · Pop: 6,035", screen: "zones", badge: "Warning Zone", zoneId: 7 },
  { id: "zone-08", title: "Zone 8 (DMA 08)", category: "Service Zone / DMA", subtitle: "Stable residential · 11.4% NRW · 432 accounts · Pop: 1,814", screen: "zones", badge: "Normal Zone", zoneId: 8 },
  { id: "zone-09", title: "Zone 9 (DMA 09)", category: "Service Zone / DMA", subtitle: "Distribution sector · 17.6% NRW · 1,218 accounts · Pop: 5,116", screen: "zones", badge: "Warning Zone", zoneId: 9 },
  { id: "zone-10", title: "Zone 10 (DMA 10)", category: "Service Zone / DMA", subtitle: "Low loss baseline · 10.9% NRW · 462 accounts · Pop: 1,940", screen: "zones", badge: "Normal Zone", zoneId: 10 },
  { id: "zone-11", title: "Zone 11 (DMA 11)", category: "Service Zone / DMA", subtitle: "Urban residential · 15.4% NRW · 1,061 accounts · Pop: 4,456", screen: "zones", badge: "Warning Zone", zoneId: 11 },
  { id: "zone-12", title: "Zone 12 (DMA 12)", category: "Service Zone / DMA", subtitle: "Core domestic sector · 10.2% NRW · 1,883 accounts · Pop: 7,909", screen: "zones", badge: "Normal Zone", zoneId: 12 },
  { id: "zone-13", title: "Zone 13 (DMA 13)", category: "Service Zone / DMA", subtitle: "Buffer sector · 16.8% NRW · 815 accounts · Pop: 3,423", screen: "zones", badge: "Warning Zone", zoneId: 13 },
  { id: "zone-14", title: "Zone 14 (DMA 14)", category: "Service Zone / DMA", subtitle: "Perimeter district · 13.2% NRW · 355 accounts · Pop: 1,491", screen: "zones", badge: "Normal Zone", zoneId: 14 },
  { id: "zone-15", title: "Zone 15 (DMA 15)", category: "Service Zone / DMA", subtitle: "High deficit sector · 22.3% NRW · 92 accounts · Pop: 386", screen: "zones", badge: "Critical Zone", zoneId: 15 },
  { id: "zone-16", title: "Zone 16 (DMA 16)", category: "Service Zone / DMA", subtitle: "Standard distribution · 14.5% NRW · 512 accounts · Pop: 2,150", screen: "zones", badge: "Normal Zone", zoneId: 16 },
  { id: "zone-17", title: "Zone 17 (DMA 17)", category: "Service Zone / DMA", subtitle: "Upland distribution · 18.8% NRW · 640 accounts · Pop: 2,688", screen: "zones", badge: "Warning Zone", zoneId: 17 },
  { id: "zone-18", title: "Zone 18 (DMA 18)", category: "Service Zone / DMA", subtitle: "Agricultural buffer · 11.8% NRW · 410 accounts · Pop: 1,722", screen: "zones", badge: "Normal Zone", zoneId: 18 },
  { id: "zone-19", title: "Zone 19 (DMA 19)", category: "Service Zone / DMA", subtitle: "Intermediate grid · 17.2% NRW · 580 accounts · Pop: 2,436", screen: "zones", badge: "Warning Zone", zoneId: 19 },
  { id: "zone-20", title: "Zone 20 (DMA 20)", category: "Service Zone / DMA", subtitle: "High elevation sector · 20.4% NRW · 480 accounts · Pop: 2,016", screen: "zones", badge: "Critical Zone", zoneId: 20 },
  { id: "zone-21", title: "Zone 21 (DMA 21)", category: "Service Zone / DMA", subtitle: "High-volume extraction sector · 13.8% NRW · 850 accounts · Pop: 3,570", screen: "zones", badge: "Normal Zone", zoneId: 21 },

  // Water Production & Pumping Stations
  { id: "fac-pmp06", title: "San Antonio no. 2 Pumping Station (PMP-06)", category: "Production Facility", subtitle: "Rated: 3,747 m³/day · Primary deep well feed to Karangahan/Poblacion", screen: "optimization", badge: "Active Station" },
  { id: "fac-pmp05", title: "San Antonio no. 1 Pumping Station (PMP-05)", category: "Production Facility", subtitle: "Rated: 2,838 m³/day · Central distribution trunk line feed", screen: "optimization", badge: "Active Station" },
  { id: "fac-pmp02", title: "Karangahan Pumping Station (PMP-02)", category: "Production Facility", subtitle: "Rated: 2,471 m³/day · Karangahan Blvd spine supplying Panal, Bombon, Tayhi", screen: "optimization", badge: "Active Station" },
  { id: "fac-spr02", title: "San Isidro (Boring) Spring (SPR-02)", category: "Production Facility", subtitle: "Rated: 3,197 m³/day · Upland gravity flow at ₱0.00/kWh zero power cost", screen: "shortage", badge: "Gravity Spring" },

  // Core Algorithms & Models (Academic & Operational transparency)
  { id: "algo-sarima", title: "SARIMA (2,1,1)×(1,1,1)₁₂ Seasonal Demand Model", category: "Algorithm / Model", subtitle: "Monthly cyclical demand forecasting with 95% confidence bounds", screen: "predictive", badge: "Algorithm" },
  { id: "algo-topsis", title: "TOPSIS Multi-Criteria Zone Prioritization", category: "Algorithm / Model", subtitle: "MCDA ranking of NRW sectors based on density, pipe age, and loss", screen: "optimization", badge: "Algorithm" },
  { id: "algo-pulp",   title: "PuLP / COIN-OR CBC Linear Programming Optimizer", category: "Algorithm / Model", subtitle: "Pump duty cycle optimization under Time-of-Use electricity tariffs", screen: "optimization", badge: "Algorithm" },
  { id: "algo-kmeans", title: "K-Means Customer Clustering & RFM Profiling", category: "Algorithm / Model", subtitle: "Unsupervised segmentation of 21,468 customer profiles (19,702 active billed) into 4 tiers", screen: "descriptive", badge: "Algorithm" },
]

