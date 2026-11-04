import React, { useState } from "react"
import { toast } from "sonner"
import { User, Lock, Eye, EyeOff, ArrowRight } from "lucide-react"
import { ImageWithFallback } from "@/app/components/ui/ImageWithFallback"
import tcwdSeal from "@/imports/image-8.png"
import type { UserAccount } from "@/app/types"
import { MANAGEMENT_ACCOUNTS } from "@/app/constants/accounts"
import { Bar } from "recharts"

export function LoginScreen({ onLogin }: { onLogin: (user: UserAccount) => void }) {
  const [username, setUsername] = useState("j.reyes")
  const [password, setPassword] = useState("••••••••••••")
  const [showPw, setShowPw] = useState(false)
  const [remember, setRemember] = useState(true)

  const handleAuth = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const matched = MANAGEMENT_ACCOUNTS.find(
      u => u.username.toLowerCase() === username.trim().toLowerCase()
    ) || MANAGEMENT_ACCOUNTS[0]
    try {
      localStorage.setItem("aquastat_user_session", JSON.stringify(matched))
    } catch {}
    toast.success("Welcome back", {
      description: `Signed in as ${matched.name} (${matched.role})`
    })
    onLogin(matched)
  }

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-white selection:bg-[#0038A8] selection:text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      
      {/* ── LEFT HERO PANEL (Deep Blue Branding & Unique Fluid Background) ── */}
      <div
        className="relative w-full lg:w-[56%] xl:w-[58%] min-h-[500px] lg:min-h-screen flex flex-col justify-between p-6 sm:p-8 lg:p-10 xl:p-12 text-white overflow-hidden"
        style={{
          background: "linear-gradient(145deg, #061A45 0%, #002D80 48%, #00184A 100%)",
        }}
      >
        {/* Decorative Background Elements: Glow Orbs, Hydraulic Waves & Constellation Grid */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-gradient-to-tr from-cyan-500/15 via-blue-600/15 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-blue-400/15 rounded-full blur-2xl pointer-events-none" />

        {/* Ambient Hydraulic Wave & Topographic Isobars */}
        <svg
          className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
          viewBox="0 0 800 900"
          preserveAspectRatio="none"
        >
          <path d="M-100,520 C180,440 320,700 540,580 C700,490 760,560 900,500 L900,900 L-100,900 Z" fill="none" stroke="white" strokeWidth="1.2" />
          <path d="M-100,580 C180,500 340,760 560,640 C720,550 780,620 900,560 L900,900 L-100,900 Z" fill="none" stroke="white" strokeWidth="1" opacity="0.6" />
          <path d="M-100,640 C190,560 360,820 580,700 C740,610 800,680 900,620 L900,900 L-100,900 Z" fill="none" stroke="white" strokeWidth="0.8" opacity="0.4" />
          <path d="M-100,700 C200,620 380,880 600,760 C760,670 820,740 900,680 L900,900 L-100,900 Z" fill="none" stroke="white" strokeWidth="0.6" opacity="0.3" />
        </svg>

        {/* Subtle Waterway / Network Constellation Pattern */}
        <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none" viewBox="0 0 600 600">
          <pattern id="dotGrid" x="0" y="0" width="36" height="36" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.2" fill="white" />
          </pattern>
          <rect width="100%" height="100%" fill="url(#dotGrid)" />
        </svg>

        {/* Top Bar: System Version */}
        <div className="relative z-10 flex justify-end items-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-white/90 text-xs font-medium shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span>Tabaco City · v2.4.1</span>
          </div>
        </div>

        {/* Center: TCWD Seal & Identity (Proportionally Balanced & Never Cut Off) */}
        <div className="relative z-10 my-auto flex items-center justify-center py-6 w-full">
          <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6 lg:gap-8 max-w-2xl justify-center text-center sm:text-left">
            {/* Official Logo with no white background */}
            <div className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 lg:w-36 lg:h-36 xl:w-40 xl:h-40 flex-shrink-0 flex items-center justify-center filter drop-shadow-[0_12px_24px_rgba(0,0,0,0.4)]">
              <ImageWithFallback src={tcwdSeal} alt="Tabaco City Water District Seal" className="w-full h-full object-contain" />
            </div>

            {/* Side Text */}
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold tracking-[0.22em] uppercase text-cyan-300 mb-1">
                AquaStat
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-[32px] xl:text-[38px] font-black text-white tracking-tight leading-snug">
                Tabaco City Water District
              </h1>
              <p className="text-xs sm:text-sm lg:text-base text-blue-100/85 font-medium mt-1 tracking-normal">
                Province of Albay · Republic of the Philippines
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Spacer to maintain vertical balance */}
        <div className="relative z-10" />
      </div>

      {/* ── RIGHT PANEL (Clean, Focused Login Form) ── */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-14 xl:p-16 bg-white overflow-y-auto">
        <div /> {/* Top spacing */}

        {/* Center Form Container (max-w-[420px]) */}
        <div className="w-full max-w-[420px] mx-auto py-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0038A8] mb-1">
            SIGN IN
          </p>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
            Welcome back
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mb-7">
            Enter your TCWD credentials to access the operations console.
          </p>

          <form onSubmit={handleAuth} className="space-y-4">
            {/* Username Input */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Username
              </label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="j.reyes"
                  className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50/50 text-sm text-slate-800 focus:outline-none focus:border-[#0038A8] focus:bg-white focus:ring-2 focus:ring-[#0038A8]/10 transition-all font-medium placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => toast.info("Password Recovery", { description: "Contact TCWD MIS administrator at ext 104." })}
                  className="text-xs font-semibold text-[#0038A8] hover:underline cursor-pointer"
                >
                  Forgot?
                </button>
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-slate-200 bg-slate-50/50 text-sm text-slate-800 focus:outline-none focus:border-[#0038A8] focus:bg-white focus:ring-2 focus:ring-[#0038A8]/10 transition-all font-medium placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-1"
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Remember Device Checkbox */}
            <div className="flex items-center pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 accent-[#0038A8] cursor-pointer"
                />
                <span className="text-xs text-slate-600 font-medium">Remember this device</span>
              </label>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              onClick={handleAuth}
              className="w-full py-3 px-4 rounded-xl bg-[#0038A8] hover:bg-[#002B82] text-white font-bold text-sm shadow-md shadow-[#0038A8]/20 transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
            >
              <span>Sign In</span>
              <ArrowRight size={15} />
            </button>
          </form>

          {/* Demo Access Helper Box (matching user image) */}
          <div className="mt-5 p-3.5 bg-blue-50/80 border border-blue-100 rounded-xl text-xs text-blue-900 leading-relaxed shadow-2xs">
            <span className="font-bold text-[#0038A8]">Demo access:</span> use any username and password to enter the system. Authorized users only — all sessions are logged.
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="w-full text-center text-xs text-slate-400 space-y-1 pt-6 pb-2 border-t border-slate-100 flex-shrink-0">
          <p>© 2026 Tabaco City Water District · AquaStat v2.4.1</p>
          <p className="text-[11px] text-slate-400/80">Authorized personnel only · System activity is monitored</p>
        </div>
      </div>

    </div>
  )
}

