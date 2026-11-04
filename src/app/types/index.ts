import type { LucideIcon } from "lucide-react"

export type ScreenId =
  | "dashboard"
  | "descriptive"
  | "predictive"
  | "shortage"
  | "weather"
  | "nrw"
  | "zones"
  | "optimization"
  | "alerts"
  | "export"

export type ZoneStatus = "normal" | "warning" | "critical"

export interface UserAccount {
  id: string
  username: string
  name: string
  role: string
  designation: string
  department: string
  employeeId: string
  email: string
  clearanceLevel: string
  avatarInitials: string
  lastLogin: string
}

export interface NavItem {
  id: ScreenId
  label: string
  sublabel: string
  icon: LucideIcon
  badge?: number
}

