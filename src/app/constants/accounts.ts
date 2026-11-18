import type { UserAccount } from "../types"

export const ADMIN_ACCOUNT: UserAccount & { password: string } = {
  id: "usr-admin-01",
  username: "admin",
  password: "Password123!",
  name: "Engr. Noel Bien",
  role: "General Manager",
  designation: "General Manager · Tabaco City Water District",
  department: "Office of the General Manager",
  employeeId: "TCWD-GM-2026-001",
  email: "noel.bien@tabacocitywater.gov.ph",
  clearanceLevel: "Level 5 · Executive General Manager",
  avatarInitials: "NB",
  lastLogin: "Today, Active Session"
}

// Single administrator account (no multi-role switching)
export const MANAGEMENT_ACCOUNTS: (UserAccount & { password: string })[] = [
  ADMIN_ACCOUNT
]

