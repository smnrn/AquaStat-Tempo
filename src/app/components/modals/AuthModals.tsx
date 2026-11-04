import React from "react"
import { motion } from "motion/react"
import { X, LogOut, AlertTriangle } from "lucide-react"
import type { UserAccount } from "@/app/types"

export function UserProfileModal({
  isOpen,
  onClose,
  user
}: {
  isOpen: boolean
  onClose: () => void
  user: UserAccount
}) {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 transition-all"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.18 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header background with avatar badge */}
        <div className="relative p-6 bg-gradient-to-br from-[#0038A8] via-[#002D80] to-[#001A5C] text-white overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-32 h-32 rounded-full bg-white/5 pointer-events-none" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
          <div className="flex items-center gap-3.5">
            <div className="relative w-14 h-14 rounded-2xl bg-white/15 border-2 border-white/30 backdrop-blur-xs flex items-center justify-center text-xl font-bold font-mono text-white shadow-lg">
              {user.avatarInitials}
              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-[#002D80] shadow-sm" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-white/20 text-blue-100 uppercase tracking-wider mb-1">
                {user.role}
              </span>
              <h3 className="text-base font-bold text-white leading-tight truncate">
                {user.name}
              </h3>
              <p className="text-xs text-blue-200/80 truncate mt-0.5">
                {user.designation}
              </p>
            </div>
          </div>
        </div>

        {/* Profile Details List */}
        <div className="p-6 space-y-3.5 divide-y divide-slate-100">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Employee ID</p>
              <p className="font-mono font-semibold text-slate-800 mt-0.5">{user.employeeId}</p>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Security Tier</p>
              <p className="font-semibold text-emerald-600 mt-0.5 truncate">{user.clearanceLevel.split("·")[0]}</p>
            </div>
          </div>

          <div className="pt-3 space-y-2.5 text-xs">
            <div className="flex items-start justify-between gap-3">
              <span className="text-slate-500 flex-shrink-0">Department</span>
              <span className="font-medium text-slate-800 text-right">{user.department}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 flex-shrink-0">Official Email</span>
              <span className="font-mono text-slate-800 truncate">{user.email}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 flex-shrink-0">Clearance Scope</span>
              <span className="font-semibold text-slate-700">{user.clearanceLevel}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 flex-shrink-0">Active Session</span>
              <span className="font-mono text-emerald-600 font-semibold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                TLS 1.3 · Verified Online
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions — Close only */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer shadow-2xs"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  )
}

export function LogoutConfirmationModal({
  isOpen,
  onClose,
  onConfirmLogout,
  userName
}: {
  isOpen: boolean
  onClose: () => void
  onConfirmLogout: () => void
  userName: string
}) {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 transition-all"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 14 }}
        transition={{ duration: 0.16 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 text-center space-y-4"
      >
        <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto shadow-inner">
          <AlertTriangle size={24} />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900">Sign out of session?</h3>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            You are currently signed in as <strong className="text-slate-700">{userName}</strong>. All unsaved operational parameters will remain in local cache.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            onClick={onClose}
            className="py-2.5 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onConfirmLogout}
            className="py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-sm shadow-red-600/20 flex items-center justify-center gap-1.5"
          >
            <LogOut size={13} />
            <span>Sign Out</span>
          </button>
        </div>
      </motion.div>
    </div>
  )
}

