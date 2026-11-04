import type { UserAccount } from "../types"

export const MANAGEMENT_ACCOUNTS: (UserAccount & { password: string })[] = [
  {
    id: "usr-gm-01",
    username: "gm.catubag",
    password: "Password123!",
    name: "Engr. Joseph Richard G. Catubag, MBA",
    role: "General Manager",
    designation: "Head of Agency & General Manager",
    department: "Office of the General Manager (OGM)",
    employeeId: "TCWD-EXEC-2015-001",
    email: "jcatubag@tabacocitywater.gov.ph",
    clearanceLevel: "Level 5 · Executive Administrator",
    avatarInitials: "JC",
    lastLogin: "Today, 08:30 AM"
  },
  {
    id: "usr-ops-02",
    username: "j.reyes.tcwd",
    password: "Password123!",
    name: "Engr. Julian Reyes, P.E.",
    role: "Operations Manager",
    designation: "Division Manager for Water Operations & Distribution",
    department: "Engineering & Operations Department",
    employeeId: "TCWD-ENG-2018-042",
    email: "j.reyes@tabacocitywater.gov.ph",
    clearanceLevel: "Level 4 · Operations & Pump Dispatch Clearance",
    avatarInitials: "JR",
    lastLogin: "Today, 09:14 AM"
  },
  {
    id: "usr-admin-03",
    username: "admin",
    password: "Password123!",
    name: "AquaStat System Administrator",
    role: "System Administrator",
    designation: "Lead IS Business Analytics Specialist",
    department: "Management Information Systems (MIS)",
    employeeId: "TCWD-MIS-2022-019",
    email: "sysadmin@tabacocitywater.gov.ph",
    clearanceLevel: "Level 5 · Superuser Admin",
    avatarInitials: "SA",
    lastLogin: "Today, 07:45 AM"
  },
  {
    id: "usr-comm-04",
    username: "m.mallari.tcwd",
    password: "Password123!",
    name: "Maria Mallari, CPA",
    role: "Commercial Officer",
    designation: "Commercial Services Division Manager",
    department: "Finance & Commercial Accounts Division",
    employeeId: "TCWD-FIN-2019-088",
    email: "mmallari@tabacocitywater.gov.ph",
    clearanceLevel: "Level 3 · Billing & Revenue Clearance",
    avatarInitials: "MM",
    lastLogin: "Yesterday, 04:52 PM"
  }
]

