import React, { useState, useEffect } from "react"
import {
  Menu, ChevronRight, Search, CloudLightning, CloudRain,
  Cloud, Sun, Clock, User, Radio
} from "lucide-react"
import { ImageWithFallback } from "@/app/components/ui/ImageWithFallback"
import tcwdSeal from "@/imports/image-8.png"
import { useWeatherData } from "@/app/hooks/useWeatherData"
import { useDashboard } from "@/app/context/DashboardContext"
import { SCREEN_LABELS } from "@/app/constants/navigation"
import type { ScreenId, UserAccount } from "@/app/types"
import { Bar } from "recharts"

export function Topbar({
  current,
  onMenuClick,
  onNavigate,
  onOpenSearch,
  onOpenTelemetry,
  user,
  onOpenProfile,
  collapsed
}: {
  current: ScreenId
  onMenuClick: () => void
  onNavigate?: (s: ScreenId) => void
  onOpenSearch?: () => void
  onOpenTelemetry?: () => void
  user: UserAccount
  onOpenProfile: () => void
  collapsed?: boolean
}) {
  const [time, setTime] = useState(new Date())
  const { current: weather } = useWeatherData()
  const { isLive, zones, loading } = useDashboard()

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const temp = weather ? Math.round(weather.temperature) : 27
  const isRain = weather?.icon === 'rain' || weather?.icon === 'storm'
  const isCloud = weather?.icon === 'cloud' || weather?.icon === 'partly-cloudy'

  return (
    <header className="h-14 flex-shrink-0 bg-white border-b border-slate-200 flex items-center gap-3 px-4 md:px-5">
      {/* Hamburger — mobile only */}
      <button onClick={onMenuClick}
        className="md:hidden p-1.5 -ml-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors">
        <Menu size={18} />
      </button>
      {/* TCWD seal — visible on mobile in topbar since sidebar is hidden */}
      <div className="md:hidden w-7 h-7 rounded-full overflow-hidden flex-shrink-0 ring-1 ring-slate-200">
        <ImageWithFallback src={tcwdSeal} alt="TCWD" className="w-full h-full object-cover" />
      </div>
      <div className="flex items-center gap-1.5 text-xs text-slate-400">
        <span className="hidden sm:inline">AquaStat</span>
        <ChevronRight size={12} className="hidden sm:inline" />
        <span className="font-semibold text-slate-700">{SCREEN_LABELS[current]}</span>
      </div>
      {/* Search Bar — only shown when sidebar is collapsed/closed to eliminate redundancy */}
      {collapsed && (
        <div className="flex-1 max-w-xs hidden sm:block">
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-full relative pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100/80 text-slate-400 hover:text-slate-600 transition-all flex items-center justify-between text-left cursor-pointer group shadow-2xs"
          >
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-hover:text-slate-600 transition-colors" />
            <span className="truncate">Search zone, barangay, model...</span>
            <kbd className="hidden lg:inline-flex items-center text-[9px] font-mono font-semibold text-slate-500 bg-white border border-slate-200 px-1.5 py-0.5 rounded shadow-2xs">
              Ctrl K
            </kbd>
          </button>
        </div>
      )}
      <div className="ml-auto flex items-center gap-2">
        {/* Live Supabase PostgreSQL & Hardware Telemetry Sync Pill */}
        <button
          type="button"
          onClick={onOpenTelemetry}
          title={
            isLive
              ? `Live Supabase Connected (${zones.length} active DMAs) · Click for sensor diagnostics`
              : "Connecting to Supabase PostgreSQL..."
          }
          className="hidden lg:flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition-all cursor-pointer shadow-2xs group"
        >
          <Radio size={13} className="text-emerald-600 animate-pulse" />
          <span className="font-mono font-bold">
            {isLive ? `Supabase Live` : loading ? "Syncing..." : "Offline"}
          </span>
          {isLive && zones.length > 0 && (
            <span className="text-emerald-700 font-medium">· {zones.length} DMAs</span>
          )}
        </button>

        {/* Real-time Live Weather Widget */}
        <button
          onClick={() => onNavigate?.("weather")}
          title="Click to view full Weather & Climate Correlation Dashboard"
          className={`hidden md:flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer hover:shadow-sm ${
            isRain
              ? "bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
              : isCloud
              ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
              : "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100"
          }`}
        >
          {weather?.icon === 'storm' ? (
            <CloudLightning size={13} className="text-purple-600 animate-pulse" />
          ) : weather?.icon === 'rain' ? (
            <CloudRain size={13} className="text-blue-500 animate-bounce" />
          ) : isCloud ? (
            <Cloud size={13} className="text-slate-500" />
          ) : (
            <Sun size={13} className="text-amber-500 animate-spin-slow" />
          )}
          <span className="font-semibold">{temp}°C</span>
          <span className={isRain ? "text-blue-500 font-medium" : isCloud ? "text-slate-500 font-medium" : "text-amber-600 font-medium"}>
            Tabaco City
          </span>
        </button>

        {/* Real-time 1-Second Live Clock Widget */}
        <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-600 border border-slate-200 bg-slate-50 px-2.5 py-1.5 rounded-lg shadow-2xs">
          <Clock size={12} className="text-slate-400" />
          <span className="font-mono font-medium">
            {time.toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Manila" })} PHT
          </span>
        </div>
        {/* Mobile search button — accessible on phones / narrow screens */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="sm:hidden p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          title="Search (Ctrl + K)"
        >
          <Search size={15} />
        </button>

        {/* User initials chip in Topbar for quick verification & profile opening */}
        <button
          type="button"
          onClick={onOpenProfile}
          className="flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors text-xs text-slate-700 cursor-pointer group shadow-2xs"
          title={`Signed in as ${user.name} (${user.role}) — Click to view profile`}
        >
          <div className="w-6 h-6 rounded-full bg-[#0038A8] text-white flex items-center justify-center font-mono font-bold text-[10px] shadow-xs group-hover:scale-105 transition-transform">
            {user.avatarInitials}
          </div>
          <span className="font-semibold hidden lg:inline max-w-[120px] truncate">{user.name.split(",")[0]}</span>
        </button>
      </div>
    </header>
  )
}

