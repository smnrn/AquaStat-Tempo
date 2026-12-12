import React from "react"
import { motion } from "motion/react"
import { ImageWithFallback } from "@/app/components/ui/ImageWithFallback"
import tcwdSeal from "@/imports/image-8.png"
import { ChevronRight, ChevronLeft, Search, LogOut } from "lucide-react"
import { NAV_ITEMS } from "@/app/constants/navigation"
import { useDashboard } from "@/app/context/DashboardContext"
import type { ScreenId, UserAccount } from "@/app/types"

export function Sidebar({ current, onNavigate, collapsed, onToggle, onOpenSearch, user, onOpenProfile, onInitiateLogout }: {
  current: ScreenId
  onNavigate: (s: ScreenId) => void
  collapsed: boolean
  onToggle: () => void
  onOpenSearch?: () => void
  user: UserAccount
  onOpenProfile: () => void
  onInitiateLogout: () => void
}) {
  const { alerts } = useDashboard()
  const liveAlertCount = alerts ? alerts.filter(a => a.status !== "dismissed").length : 0

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 260 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="flex flex-col h-screen flex-shrink-0 overflow-hidden"
      style={{ background: "linear-gradient(180deg, #0F172A 0%, #001A5C 100%)" }}
    >
      {/* Logo & Expand/Collapse Toggle */}
      {collapsed ? (
        <div className="flex flex-col items-center py-3 px-2 gap-2.5 border-b border-white/5">
          <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 bg-white shadow-md shadow-black/30 ring-2 ring-white/10 flex items-center justify-center">
            <ImageWithFallback src={tcwdSeal} alt="Tabaco City Water District seal" className="w-full h-full object-cover" />
          </div>
          <button
            type="button"
            onClick={onToggle}
            className="w-8 h-8 rounded-lg bg-blue-500/20 hover:bg-blue-500/35 text-blue-200 hover:text-white border border-blue-400/30 flex items-center justify-center transition-all cursor-pointer shadow-sm group"
            title="Expand sidebar (show full menu with labels)"
            aria-label="Expand sidebar"
          >
            <ChevronRight size={16} className="group-hover:translate-x-0.5 transition-transform text-cyan-300" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-3 px-4 py-4 border-b border-white/5">
          <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 bg-white shadow-md shadow-black/30 ring-2 ring-white/10">
            <ImageWithFallback src={tcwdSeal} alt="Tabaco City Water District seal" className="w-full h-full object-cover" />
          </div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="min-w-0 flex-1">
            <p className="text-white font-bold text-sm tracking-tight leading-none">AquaStat</p>
            <p className="text-blue-300/60 text-[10px] mt-0.5 truncate">Tabaco City Water District</p>
          </motion.div>
          <button
            type="button"
            onClick={onToggle}
            className="ml-auto text-slate-400 hover:text-white hover:bg-white/10 transition-colors p-1.5 rounded-lg flex-shrink-0 cursor-pointer"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft size={16} />
          </button>
        </div>
      )}

      {/* Quick Search trigger in Sidebar */}
      {!collapsed && onOpenSearch && (
        <div className="px-3 pt-3 pb-1">
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-xs transition-all cursor-pointer group shadow-2xs"
          >
            <div className="flex items-center gap-2">
              <Search size={13} className="text-blue-400 group-hover:text-blue-300 transition-colors" />
              <span className="text-[11px] font-medium text-slate-300">Quick Command</span>
            </div>
            <kbd className="text-[9px] font-mono text-slate-400 bg-white/10 px-1.5 py-0.5 rounded border border-white/10">
              Ctrl K
            </kbd>
          </button>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {NAV_ITEMS.map(item => {
          const Icon = item.icon
          const active = current === item.id
          const badgeCount = item.id === "alerts" ? liveAlertCount : item.badge
          return (
            <button key={item.id} onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-xl text-left transition-colors relative group ${
                active
                  ? "bg-[#0038A8]/[0.14] text-white"
                  : "text-slate-400 hover:text-slate-200 hover:bg-[#0038A8]/[0.06]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-bar"
                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#0038A8]"
                  transition={{ type: "spring", stiffness: 500, damping: 38 }}
                />
              )}
              <Icon size={16} className={`flex-shrink-0 ${active ? "text-[#93C5FD]" : "text-slate-500 group-hover:text-slate-200"}`} />
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <p className={`text-xs font-semibold leading-none ${active ? "text-white" : ""}`}>{item.label}</p>
                  {item.sublabel && <p className={`text-[10px] mt-0.5 ${active ? "text-blue-200/70" : "text-slate-600 group-hover:text-slate-400"}`}>{item.sublabel}</p>}
                </div>
              )}
              {Boolean(badgeCount) && !collapsed && (
                <motion.span animate={{ scale: [1, 1.04, 1] }} transition={{ duration: 2, repeat: Infinity }}
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${active ? "bg-white/20 text-white" : "bg-[#D32F2F] text-white"}`}>
                  {badgeCount}
                </motion.span>
              )}
              {Boolean(badgeCount) && collapsed && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#D32F2F]" />
              )}
            </button>
          )
        })}
      </nav>

      {/* Footer User Profile Card with Direct Log Out */}
      {!collapsed ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
          className="border-t border-white/5 px-3 py-3">
          {/* Officer Profile Card */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 hover:border-white/10 transition-all text-left cursor-pointer group"
            title="Click to view officer credentials & profile"
          >
            <div className="w-8 h-8 rounded-full bg-[#0038A8] border border-white/20 flex items-center justify-center flex-shrink-0 text-white font-mono font-bold text-xs shadow-sm group-hover:scale-105 transition-transform">
              {user.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-200 group-hover:text-white transition-colors truncate">{user.name.split(",")[0]}</p>
              <p className="text-[10px] text-blue-300/70 truncate">{user.role}</p>
            </div>
          </button>

          {/* Single, Prominent Log out Button */}
          <button
            type="button"
            onClick={onInitiateLogout}
            className="w-full mt-2 py-2 px-3 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-300 hover:text-red-200 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer group shadow-2xs"
            title="Log Out (Sign out of session)"
          >
            <LogOut size={14} className="group-hover:translate-x-0.5 transition-transform text-red-400" />
            <span>Log out</span>
          </button>

          {/* Session Security & System Version */}
          <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between px-1 text-[10px]">
            <div className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
              <span>Secure session · TLS 1.3</span>
            </div>
            <span className="text-[9px] text-slate-500">v2.4.1</span>
          </div>
        </motion.div>
      ) : (
        <div className="border-t border-white/5 py-3 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={onOpenProfile}
            className="w-8 h-8 rounded-full bg-[#0038A8] border border-white/20 flex items-center justify-center text-white font-mono font-bold text-xs cursor-pointer shadow-sm hover:scale-105 transition-transform"
            title={`Signed in as ${user.name} — Click to view profile`}
          >
            {user.avatarInitials}
          </button>
          <button
            type="button"
            onClick={onInitiateLogout}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
            title="Log Out (Sign out of session)"
            aria-label="Log Out"
          >
            <LogOut size={15} />
          </button>
        </div>
      )}
    </motion.aside>
  )
}

