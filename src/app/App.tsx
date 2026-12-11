import React, { Component, useState, useEffect, type ReactNode } from "react"
import { Toaster, toast } from "sonner"
import { motion } from "motion/react"
import { AlertCircle } from "lucide-react"
import { Analytics } from "@vercel/analytics/react"

import type { ScreenId, UserAccount } from "./types"
import { MANAGEMENT_ACCOUNTS } from "./constants/accounts"
import { DashboardProvider } from "./context/DashboardContext"

import { LoginScreen } from "./screens/Login/LoginScreen"
import { Sidebar } from "./components/layout/Sidebar"
import { Topbar } from "./components/layout/Topbar"
import { SearchPaletteModal } from "./components/modals/GlobalSearchModal"
import { UserProfileModal, LogoutConfirmationModal } from "./components/modals/AuthModals"
import { TelemetryDiagnosticModal } from "./components/modals/TelemetryDiagnosticModal"

import { DashboardScreen } from "./screens/Dashboard/DashboardScreen"
import { DescriptiveScreen } from "./screens/Descriptive/DescriptiveScreen"
import { PredictiveScreen } from "./screens/Predictive/PredictiveScreen"
import { ShortageScreen } from "./screens/Shortage/ShortageScreen"
import { WeatherScreen } from "./screens/Weather/WeatherScreen"
import { NRWScreen } from "./screens/NRWMap/NRWMapScreen"
import { ZonesScreen } from "./screens/Zones/ZonesScreen"
import { OptimizationScreen } from "./screens/Optimization/OptimizationScreen"
import { AlertsScreen } from "./screens/Alerts/AlertsScreen"
import { ExportScreen } from "./screens/Export/ExportScreen"


// ── MAIN APP ───────────────────────────────────────────────────────────────
export default function App() {
  return (
    <DashboardProvider>
      <AppContent />
      <Analytics />
    </DashboardProvider>
  )
}

interface ErrorBoundaryProps {
  children: ReactNode
  screenKey: string
}
interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}
class ScreenErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }
  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }
  componentDidCatch(error: Error, info: any) {
    console.error("Screen crashed:", error, info)
  }
  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (prevProps.screenKey !== this.props.screenKey && this.state.hasError) {
      this.setState({ hasError: false, error: null })
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 max-w-lg mx-auto my-12 bg-white rounded-2xl border border-red-200 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <AlertCircle size={24} />
          </div>
          <h2 className="text-base font-bold text-slate-800">Screen Render Notice</h2>
          <p className="text-xs text-slate-500 font-mono bg-slate-50 p-3 rounded-lg border border-slate-200 text-left overflow-auto max-h-32">
            {this.state.error?.message || "An issue occurred rendering this view."}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="px-4 py-2 bg-[#0038A8] text-white text-xs font-semibold rounded-lg hover:bg-blue-800 transition-all cursor-pointer"
          >
            Retry View
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

function AppContent() {
  const [currentUser, setCurrentUser] = useState<UserAccount>(() => {
    try {
      const saved = localStorage.getItem("aquastat_user_session")
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed?.name === "Engr. Noel Bien" && parsed?.role === "General Manager") return parsed
      }
    } catch {
      // ignore
    }
    // Default General Manager: Engr. Noel Bien
    try {
      localStorage.setItem("aquastat_user_session", JSON.stringify(MANAGEMENT_ACCOUNTS[0]))
    } catch {}
    return MANAGEMENT_ACCOUNTS[0]
  })

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => Boolean(localStorage.getItem("aquastat_user_session")))

  const [currentScreen, setCurrentScreen] = useState<ScreenId>("dashboard")
  const [collapsed, setCollapsed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [searchPaletteOpen, setSearchPaletteOpen] = useState(false)
  const [targetZoneId, setTargetZoneId] = useState<number | null>(null)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false)
  const [isTelemetryModalOpen, setIsTelemetryModalOpen] = useState(false)

  useEffect(() => {
    if (currentUser?.name !== "Engr. Noel Bien" || currentUser?.role !== "General Manager") {
      setCurrentUser(MANAGEMENT_ACCOUNTS[0])
      try {
        localStorage.setItem("aquastat_user_session", JSON.stringify(MANAGEMENT_ACCOUNTS[0]))
      } catch {}
    }
  }, [currentUser])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setSearchPaletteOpen(prev => !prev)
      }
      if (e.key === "Escape") {
        setSearchPaletteOpen(false)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  const handleLogin = (user: UserAccount) => {
    setCurrentUser(user)
    setIsAuthenticated(true)
  }

  const handleConfirmLogout = () => {
    localStorage.removeItem("aquastat_user_session")
    setIsAuthenticated(false)
    setIsLogoutConfirmOpen(false)
    setIsProfileOpen(false)
    toast.info("Signed Out Successfully", {
      description: "Secure executive session terminated."
    })
  }

  if (!isAuthenticated) {
    return (
      <div style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }} className="h-screen">
        <Toaster position="bottom-right" richColors />
        <LoginScreen onLogin={handleLogin} />
      </div>
    )
  }

  const handleNavigate = (s: ScreenId, zoneId?: number) => {
    setCurrentScreen(s)
    setMobileNavOpen(false)
    if (zoneId !== undefined) {
      setTargetZoneId(zoneId)
    }
  }

  const renderScreen = () => {
    switch (currentScreen) {
      case "dashboard":    return <DashboardScreen onNavigate={handleNavigate} />
      case "descriptive":  return <DescriptiveScreen />
      case "predictive":   return <PredictiveScreen />
      case "shortage":     return <ShortageScreen />
      case "weather":      return <WeatherScreen />
      case "nrw":          return <NRWScreen />
      case "zones":        return <ZonesScreen initialZoneId={targetZoneId} onClearInitialZone={() => setTargetZoneId(null)} />
      case "optimization": return <OptimizationScreen />
      case "alerts":       return <AlertsScreen />
      case "export":       return <ExportScreen />
    }
  }

  return (
    <div className="h-screen flex overflow-hidden bg-[#F8FAFC]" style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}>
      <Toaster position="bottom-right" richColors />
      {/* Mobile backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Global Search & Command Palette Modal */}
      <SearchPaletteModal
        isOpen={searchPaletteOpen}
        onClose={() => setSearchPaletteOpen(false)}
        onSelectScreen={handleNavigate}
      />

      {/* Executive User Profile Modal */}
      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        user={currentUser}
      />

      {/* Sign Out Confirmation Modal */}
      <LogoutConfirmationModal
        isOpen={isLogoutConfirmOpen}
        onClose={() => setIsLogoutConfirmOpen(false)}
        onConfirmLogout={handleConfirmLogout}
        userName={currentUser.name}
      />

      {/* Telemetry Confidence & Sensor Gap Diagnostics Modal (§3.4 SCADA Architecture) */}
      <TelemetryDiagnosticModal
        isOpen={isTelemetryModalOpen}
        onClose={() => setIsTelemetryModalOpen(false)}
      />

      {/* Sidebar — drawer on mobile, static on desktop */}
      <div className={`fixed inset-y-0 left-0 z-50 md:relative md:z-auto md:translate-x-0 transition-transform duration-300 ease-in-out ${mobileNavOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
        <Sidebar
          current={currentScreen}
          onNavigate={handleNavigate}
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
          onOpenSearch={() => setSearchPaletteOpen(true)}
          user={currentUser}
          onOpenProfile={() => setIsProfileOpen(true)}
          onInitiateLogout={() => setIsLogoutConfirmOpen(true)}
        />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar
          current={currentScreen}
          onMenuClick={() => setMobileNavOpen(true)}
          onNavigate={handleNavigate}
          onOpenSearch={() => setSearchPaletteOpen(true)}
          onOpenTelemetry={() => setIsTelemetryModalOpen(true)}
          user={currentUser}
          onOpenProfile={() => setIsProfileOpen(true)}
          collapsed={collapsed}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <motion.div
            key={currentScreen}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
          >
            <ScreenErrorBoundary screenKey={currentScreen}>
              {renderScreen()}
            </ScreenErrorBoundary>
          </motion.div>
        </main>
      </div>
    </div>
  )
}
