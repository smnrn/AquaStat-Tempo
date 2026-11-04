import React, { useState, useEffect, useRef } from "react"
import { motion } from "motion/react"
import { Search, Database, ArrowRight } from "lucide-react"
import { toast } from "sonner"
import type { ScreenId } from "../../types"
import { SCREEN_LABELS, SEARCH_REGISTRY, type SearchItem } from "../../constants/navigation"
import { Bar } from "recharts"

export function SearchPaletteModal({
  isOpen,
  onClose,
  onSelectScreen
}: {
  isOpen: boolean
  onClose: () => void
  onSelectScreen: (s: ScreenId, zoneId?: number) => void
}) {
  const [query, setQuery] = useState("")
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setQuery("")
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  if (!isOpen) return null

  const trimmed = query.trim().toLowerCase()
  const filtered = trimmed === ""
    ? SEARCH_REGISTRY.slice(0, 10)
    : SEARCH_REGISTRY.filter(item =>
        item.title.toLowerCase().includes(trimmed) ||
        item.subtitle.toLowerCase().includes(trimmed) ||
        item.category.toLowerCase().includes(trimmed) ||
        (item.badge && item.badge.toLowerCase().includes(trimmed))
      )

  const handleSelect = (item: SearchItem) => {
    onSelectScreen(item.screen, item.zoneId)
    onClose()
    toast.info(`Navigated to ${SCREEN_LABELS[item.screen]}`, {
      description: item.title
    })
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIndex(prev => (filtered.length > 0 ? (prev + 1) % filtered.length : 0))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIndex(prev => (filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0))
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (filtered[selectedIndex]) {
        handleSelect(filtered[selectedIndex])
      }
    }
  }

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-start justify-center pt-16 md:pt-24 px-4 transition-all"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: -12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -12 }}
        transition={{ duration: 0.15 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[75vh]"
      >
        {/* Search Input Bar */}
        <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-50/50">
          <Search size={18} className="text-[#0038A8] flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => {
              setQuery(e.target.value)
              setSelectedIndex(0)
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type zone, barangay (e.g. Panal, Tagas), module, or algorithm…"
            className="w-full text-sm bg-transparent border-none focus:outline-none text-slate-800 placeholder-slate-400 font-medium"
          />
          {query ? (
            <button
              onClick={() => {
                setQuery("")
                setSelectedIndex(0)
              }}
              className="text-xs text-slate-400 hover:text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded cursor-pointer"
            >
              Clear
            </button>
          ) : (
            <kbd className="text-[10px] font-mono text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded shadow-2xs">
              ESC
            </kbd>
          )}
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2 divide-y divide-slate-50 space-y-0.5">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <Database className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p className="font-semibold text-slate-600">No matching records found</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Try searching &quot;Panal&quot;, &quot;Optimization&quot;, &quot;LSTM&quot;, or &quot;Zone 1&quot;</p>
            </div>
          ) : (
            filtered.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => handleSelect(item)}
                onMouseEnter={() => setSelectedIndex(idx)}
                className={`p-3 rounded-xl transition-all cursor-pointer flex items-center justify-between gap-3 group border ${
                  selectedIndex === idx
                    ? "bg-blue-50/90 border-blue-200/80 shadow-2xs"
                    : "border-transparent hover:bg-slate-50"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold transition-colors truncate ${
                      selectedIndex === idx ? "text-[#0038A8]" : "text-slate-800 group-hover:text-[#0038A8]"
                    }`}>
                      {item.title}
                    </span>
                    {item.badge && (
                      <span className="text-[9px] font-semibold px-2 py-0.2 rounded-full bg-slate-100 text-slate-600 group-hover:bg-blue-100 group-hover:text-blue-800 transition-colors flex-shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 group-hover:text-slate-600 mt-0.5 truncate">
                    {item.subtitle}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">
                    {item.category}
                  </span>
                  <ArrowRight size={13} className={`transition-all ${
                    selectedIndex === idx ? "text-[#0038A8] translate-x-0.5" : "text-slate-300 group-hover:text-[#0038A8]"
                  }`} />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <span>Use <kbd className="font-mono bg-white border px-1 rounded shadow-2xs text-[10px] text-slate-600">↑</kbd> <kbd className="font-mono bg-white border px-1 rounded shadow-2xs text-[10px] text-slate-600">↓</kbd> to navigate</span>
            <span><kbd className="font-mono bg-white border px-1 rounded shadow-2xs text-[10px] text-slate-600">Enter</kbd> to select</span>
            <span><kbd className="font-mono bg-white border px-1 rounded shadow-2xs text-[10px] text-slate-600">Esc</kbd> to close</span>
          </div>
          <span className="font-mono text-slate-500">{filtered.length} entries available</span>
        </div>
      </motion.div>
    </div>
  )
}

