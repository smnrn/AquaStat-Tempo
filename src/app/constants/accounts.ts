import type { UserAccount } from "../types"

export const ADMIN_ACCOUNT: UserAccount & { password: string } = {
  id: "usr-admin-01",
  username: "admin",
  password: "Password123!",
  name: "Noel Bien",
  role: "System Administrator",
  designation: "Administrator · TCWD AquaStat DSS",
  department: "Management Information Systems (MIS)",
  employeeId: "TCWD-ADMIN-2026-001",
  email: "noel.bien@tabacocitywater.gov.ph",
  clearanceLevel: "Level 5 · Full System Administrator",
  avatarInitials: "NB",
  lastLogin: "Today, Active Session"
}

// Single administrator account (no multi-role switching)
export const MANAGEMENT_ACCOUNTS: (UserAccount & { password: string })[] = [
  ADMIN_ACCOUNT
]

