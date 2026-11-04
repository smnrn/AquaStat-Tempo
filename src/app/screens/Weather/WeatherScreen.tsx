import React, { useState, useEffect, useRef, useMemo, type ReactNode } from "react"
import { motion, AnimatePresence } from "motion/react"
import { toast } from "sonner"
import {
  LayoutDashboard, BarChart3, TrendingUp, Droplets, CloudSun, Map,
  Grid3x3, Zap, Bell, Download, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Search, Menu,
  RefreshCw, Eye, EyeOff, AlertTriangle, Info, Clock, User, Lock,
  Shield, ArrowUpRight, ArrowDownRight, CheckCircle2, AlertCircle,
  Filter, Calendar, FileText, Database,
  Sun, Cloud, CloudRain, CloudLightning, MapPin, Activity,
  CheckCheck, Cpu, X, Scale, ArrowRight, DollarSign, Users, Sparkles, HelpCircle,
  Copy, Sliders, TrendingDown, Layers, MessageSquare, PenTool, LogOut
} from "lucide-react"
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  Legend, ResponsiveContainer, ReferenceLine, ReferenceArea, ComposedChart
} from "recharts"
import type { ScreenId, ZoneStatus } from "../../types"
import { useDashboard } from "../../context/DashboardContext"
import {
  KPICard, ChartCard, ChartTip, StatusBadge, SeverityBadge, MiniSparkline, NRWGauge, useCountUp
} from "../../components/common/CommonUI"
import {
  ZONES, TOP10_ZONES, ANNUAL_TREND, FORECAST_DATA, SUPPLY_DEMAND,
  CUSTOMER_CLASS, ALERTS_DATA, PUMP_SCHEDULE, WEATHER_FORECAST,
  TEMP_DEMAND, TYPHOON_LOG, HEATMAP_MONTHS, HEATMAP_DATA,
  TOP_ACCOUNTS, ALLOC_DIRECTIVES, ZONE_BARANGAY_MAP
} from "../../constants/mockData"
import { CustomerClassDrilldownModal } from "../../components/modals/CustomerClassDrilldownModal"
import { useWeatherData, calcDemandDelta } from "../../hooks/useWeatherData"

export function WeatherScreen() {
  const { current, forecast, correlation, loading, error, lastRefresh, refresh } = useWeatherData()
  const [selectedDay, setSelectedDay] = useState<number>(0)

  const WeatherIcon = ({ icon, size = 20 }: { icon: string; size?: number }) => {
    const map: Record<string, ReactNode> = {
      'sun':           <Sun size={size} className="text-amber-400" />,
      'partly-cloudy': <div className="relative inline-flex"><Sun size={size} className="text-amber-400" /><Cloud size={Math.round(size * 0.7)} className="text-slate-300 absolute -bottom-1 -right-1" /></div>,
      'cloud':         <Cloud size={size} className="text-slate-400" />,
      'rain':          <CloudRain size={size} className="text-blue-400" />,
      'storm':         <CloudLightning size={size} className="text-purple-500" />,
    }
    return <>{map[icon] ?? <Sun size={size} className="text-amber-400" />}</>
  }

  // Fallback to static data while loading
  const cur = current ?? {
    temperature: 33, heatIndex: 38, humidity: 78,
    windSpeedKph: 18, windDirection: 'NE', rainfallToday: 0,
    visibilityKm: 9.4, pressureHpa: 1010,
    condition: 'Partly Cloudy · Tabaco City', icon: 'partly-cloudy', fetchedAt: '',
  }
  const days = forecast.length > 0 ? forecast : WEATHER_FORECAST.map(d => ({
    day: d.day, date: d.date, icon: d.icon, condition: '', low: d.low, high: d.high, precipPct: d.precip, rainMm: 0,
  }))

  const selDay   = days[selectedDay]
  const demandΔ  = selDay ? calcDemandDelta(selDay.high, selDay.rainMm) : 0
  const adjDemand = 6400 + demandΔ

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Weather &amp; Climate Correlation</h1>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${error ? 'bg-amber-400' : 'bg-emerald-400'} animate-pulse`} />
              <p className="text-sm text-slate-500">PAGASA Legazpi/Tabaco Doppler · Station ID: PTAS-08 · Live</p>
            </span>
            {lastRefresh && (
              <span className="text-[10px] text-slate-400">
                · Updated {lastRefresh.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            <button
              onClick={() => { void refresh() }}
              className="ml-1 text-[10px] text-[#0038A8] hover:underline flex items-center gap-0.5"
              title="Force refresh weather data"
            >
              <RefreshCw size={10} />
              Refresh
            </button>
          </div>
          {error && <p className="text-[11px] text-amber-600 mt-0.5">{error}</p>}
        </div>
        {loading && (
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <RefreshCw size={12} className="animate-spin" />
            Fetching live data…
          </div>
        )}
      </div>

      {/* Current Weather Banner */}
      <div className="bg-gradient-to-r from-[#0038A8] to-[#0284C7] rounded-xl p-5 text-white relative overflow-hidden">
        {/* subtle radial glow */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_50%,rgba(255,255,255,0.07),transparent_60%)]" />
        <div className="relative flex items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <WeatherIcon icon={cur.icon} size={52} />
              {loading && <RefreshCw size={10} className="absolute -top-1 -right-1 animate-spin text-white/60" />}
            </div>
            <div>
              <p className="text-4xl font-bold font-mono tracking-tight">{cur.temperature}°C</p>
              <p className="text-blue-100 text-sm mt-0.5">{cur.condition}</p>
            </div>
          </div>
          <div className="h-16 w-px bg-white/20" />
          <div className="grid grid-cols-3 gap-x-8 gap-y-3 text-sm">
            <div>
              <p className="text-blue-200/70 text-xs uppercase tracking-wide mb-0.5">Heat Index</p>
              <p className="font-semibold">{cur.heatIndex}°C</p>
            </div>
            <div>
              <p className="text-blue-200/70 text-xs uppercase tracking-wide mb-0.5">Humidity</p>
              <p className="font-semibold">{cur.humidity}%</p>
            </div>
            <div>
              <p className="text-blue-200/70 text-xs uppercase tracking-wide mb-0.5">Wind</p>
              <p className="font-semibold">{cur.windSpeedKph} kph {cur.windDirection}</p>
            </div>
            <div>
              <p className="text-blue-200/70 text-xs uppercase tracking-wide mb-0.5">Rainfall Today</p>
              <p className="font-semibold">{cur.rainfallToday} mm</p>
            </div>
            <div>
              <p className="text-blue-200/70 text-xs uppercase tracking-wide mb-0.5">Visibility</p>
              <p className="font-semibold">{cur.visibilityKm} km</p>
            </div>
            <div>
              <p className="text-blue-200/70 text-xs uppercase tracking-wide mb-0.5">Pressure</p>
              <p className="font-semibold">{cur.pressureHpa} hPa</p>
            </div>
          </div>
          {/* ML demand badge driven by live current data */}
          <div className="ml-auto text-right">
            <p className="text-blue-200/70 text-[10px] uppercase tracking-wide mb-1">LSTM Demand Adjust</p>
            <p className={`font-mono font-bold text-lg ${calcDemandDelta(cur.temperature, cur.rainfallToday) >= 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
              {calcDemandDelta(cur.temperature, cur.rainfallToday) >= 0 ? '+' : ''}{calcDemandDelta(cur.temperature, cur.rainfallToday).toLocaleString()} m³/day
            </p>
            <p className="text-blue-100/60 text-[10px]">vs. 28°C baseline · X<sub>t</sub> injected</p>
          </div>
        </div>
      </div>

      {/* 10-Day Forecast */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-800">10-Day Forecast — Tabaco City, Albay</h3>
          <p className="text-[10px] text-slate-400">Click a day to see weather-adjusted demand projection</p>
        </div>
        <div
          className="flex gap-2 overflow-x-auto pb-1"
          style={{ scrollbarWidth: 'none', scrollSnapType: 'x mandatory' }}
        >
          {days.map((d, i) => (
            <motion.div
              key={i}
              onClick={() => setSelectedDay(i)}
              whileHover={{ y: -2, boxShadow: '0 4px 12px -2px rgba(0,0,0,0.08)' }}
              transition={{ duration: 0.15 }}
              style={{ scrollSnapAlign: 'start' }}
              className={`flex-shrink-0 w-[88px] flex flex-col items-center p-3 rounded-xl text-center cursor-pointer border transition-all ${
                selectedDay === i
                  ? 'bg-[#0038A8] border-[#0038A8] shadow-md shadow-blue-200'
                  : i === 0
                  ? 'bg-[#0038A8]/6 border-[#0038A8]/15 hover:bg-slate-50 hover:border-slate-200'
                  : 'border-transparent hover:bg-slate-50 hover:border-slate-200'
              }`}
            >
              <p className={`text-[11px] font-bold ${selectedDay === i ? 'text-white' : 'text-slate-700'}`}>{d.day}</p>
              <p className={`text-[9px] mb-2 ${selectedDay === i ? 'text-blue-200' : 'text-slate-400'}`}>{d.date}</p>
              <WeatherIcon icon={d.icon} size={24} />
              <div className="mt-2 w-full">
                <div className="h-1 bg-slate-100 rounded-full overflow-hidden mb-1" style={{ background: selectedDay === i ? 'rgba(255,255,255,0.2)' : '' }}>
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-300 to-orange-400"
                    style={{ width: `${Math.min(100, ((d.high - 24) / 14) * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[9px]">
                  <span className={selectedDay === i ? 'text-blue-200' : 'text-slate-400'}>{d.low}°</span>
                  <span className={`font-bold ${selectedDay === i ? 'text-white' : 'text-slate-800'}`}>{d.high}°</span>
                </div>
              </div>
              <div className="mt-1.5 flex items-center gap-0.5">
                <Droplets size={9} className={selectedDay === i ? 'text-blue-200' : 'text-blue-400'} />
                <p className={`text-[9px] font-semibold ${selectedDay === i ? 'text-blue-100' : 'text-blue-500'}`}>{d.precipPct}%</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Selected-day demand projection banner */}
        {selDay && (
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedDay}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
              className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-3 flex items-center gap-6 text-xs"
            >
              <div className="flex items-center gap-2 text-slate-700">
                <WeatherIcon icon={selDay.icon} size={16} />
                <span className="font-semibold">{selDay.day}, {selDay.date}</span>
                <span className="text-slate-400">{selDay.condition || 'Forecast'}</span>
              </div>
              <div className="h-4 w-px bg-slate-200" />
              <div className="text-slate-600">High <span className="font-bold text-slate-800">{selDay.high}°C</span> · Low <span className="font-bold text-slate-800">{selDay.low}°C</span></div>
              <div className="text-slate-600">Rain <span className="font-bold text-blue-600">{selDay.rainMm} mm</span> ({selDay.precipPct}% chance)</div>
              <div className="h-4 w-px bg-slate-200" />
              <div className="text-slate-600">
                LSTM Adjusted Demand:&nbsp;
                <span className="font-mono font-bold text-slate-800">{adjDemand.toLocaleString()} m³/day</span>
              </div>
              <div className={`ml-auto flex items-center gap-1 font-semibold ${demandΔ >= 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                {demandΔ >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                {demandΔ >= 0 ? '+' : ''}{demandΔ.toLocaleString()} m³
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Correlation Charts */}
      <div className="grid grid-cols-2 gap-4">
        {/* Scatter: Temp vs Demand */}
        <ChartCard title="Temperature vs. Daily Water Demand (2017–2025)">
          <ResponsiveContainer width="100%" height={240}>
            <ScatterChart syncId="weather-sync" margin={{ left: 4, right: 8, top: 4, bottom: 4 }}>
              <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis key="xaxis" dataKey="temp" name="Temperature" unit="°C"
                tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false}
                label={{ value: 'Temperature (°C)', position: 'insideBottom', offset: -4, fontSize: 10, fill: '#94A3B8' }} />
              <YAxis key="yaxis" dataKey="demand" name="Demand"
                tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false}
                tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
              <RTooltip key="tooltip" content={(p: any) => {
                if (!p.active || !p.payload?.length) return null
                const d = p.payload[0].payload
                return (
                  <div className="bg-white/95 backdrop-blur border border-slate-200 rounded-lg p-2.5 shadow-lg text-xs">
                    <p className="text-slate-500">Temp: <span className="font-bold text-slate-800">{d.temp}°C</span></p>
                    <p className="text-slate-500">Demand: <span className="font-bold text-slate-800">{d.demand.toLocaleString()} m³/day</span></p>
                  </div>
                )
              }} />
              <Legend
                key="legend"
                verticalAlign="bottom"
                content={() => (
                  <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100 mt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#0038A8] inline-block shadow-xs" />
                      <span className="font-medium text-slate-700">Historical Demand</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] inline-block shadow-xs" />
                      <span className="font-medium text-slate-700">Live Reading {current ? `(${current.temperature}°C)` : ''}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-4 border-b-2 border-dashed border-[#D32F2F] inline-block" />
                      <span className="font-medium text-slate-700">Regression Line <span className="text-slate-400 font-normal">(r² = 0.72)</span></span>
                    </span>
                  </div>
                )}
              />
              <Scatter key="scatter-temp" name="Historical Demand" data={correlation?.temperatureScatter && correlation.temperatureScatter.length > 0 ? correlation.temperatureScatter : TEMP_DEMAND} fill="#0038A8" opacity={0.7} />
              {/* Live current point */}
              {current && (
                <Scatter key="scatter-live" name="Current Live" data={[{ temp: current.temperature, demand: adjDemand }]} fill="#EF4444" r={6} />
              )}
              <ReferenceLine key="refline-r" stroke="#D32F2F" strokeDasharray="4 3"
                segment={[{ x: 25, y: 5200 }, { x: 36, y: 10600 }]} strokeWidth={1.5}
                label={{ value: correlation?.summary?.rSquared ? `r² = ${correlation.summary.rSquared}` : 'r² = 0.72', fill: '#D32F2F', fontSize: 9, position: 'insideTopRight' }} />
            </ScatterChart>
          </ResponsiveContainer>
          <p className="text-[10px] text-slate-400 mt-1">{correlation?.summary?.regressionEquation ? `${correlation.summary.regressionEquation} (R² = ${correlation.summary.rSquared}) · Live Supabase dim_weather telemetry` : "Regression: D = 192T − 1,576 (R² = 0.72) · Telemetry correlation window: 2017–2025"}</p>
        </ChartCard>

        {/* Dual-axis: Rainfall vs NRW */}
        <ChartCard title="Rainfall vs. NRW Seasonal Pattern">
          <ResponsiveContainer width="100%" height={240}>
            <ComposedChart syncId="weather-sync" data={correlation?.rainfallDualAxis && correlation.rainfallDualAxis.length > 0 ? correlation.rainfallDualAxis : [
              { month: 'Oct', rainfall: 180, nrw: 27.4 }, { month: 'Nov', rainfall: 220, nrw: 28.1 },
              { month: 'Dec', rainfall: 160, nrw: 27.8 }, { month: 'Jan', rainfall: 40,  nrw: 26.4 },
              { month: 'Feb', rainfall: 20,  nrw: 25.8 }, { month: 'Mar', rainfall: 15,  nrw: 26.2 },
              { month: 'Apr', rainfall: 12,  nrw: 27.0 }, { month: 'May', rainfall: 85,  nrw: 27.6 },
              { month: 'Jun', rainfall: 148, nrw: 28.2 }, { month: 'Jul', rainfall: 195, nrw: 28.8 },
              { month: 'Aug', rainfall: current ? Math.round(current.rainfallToday * 30) || 210 : 210, nrw: 29.1 },
              { month: 'Sep', rainfall: 175, nrw: 28.0 },
            ]} margin={{ left: 4, right: 8, top: 4, bottom: 4 }}>
              <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis key="xaxis" dataKey="month" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <YAxis key="yaxis-rain" yAxisId="rain" orientation="left"
                tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <YAxis key="yaxis-nrw"  yAxisId="nrw"  orientation="right" domain={[24, 30]}
                tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <RTooltip key="tooltip" content={(p: any) => <ChartTip {...p} />} />
              <Legend key="legend" wrapperStyle={{ fontSize: 10, paddingTop: 4 }} />
              <Bar key="bar-rainfall" yAxisId="rain" dataKey="rainfall" name="Rainfall mm" fill="#93C5FD" radius={[3, 3, 0, 0]} maxBarSize={24} />
              <Line key="line-nrw" yAxisId="nrw" type="monotone" dataKey="nrw" name="NRW %" stroke="#F59E0B" strokeWidth={2}
                dot={{ fill: '#F59E0B', r: 2.5, strokeWidth: 0 }} activeDot={false} />
            </ComposedChart>
          </ResponsiveContainer>
          <p className="text-[10px] text-slate-400 mt-1">Aug bar adjusted from live rainfall telemetry · Dual-axis: mm (L) · % (R)</p>
        </ChartCard>
      </div>

      {/* Typhoon Log */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-800">Historical Typhoon &amp; Extreme Weather Events — Albay Province</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              {['Event Name', 'Date', 'Peak Rainfall', 'Category', 'Recovery Time', 'Estimated NRW Loss'].map(h => (
                <th key={h} className="text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wide px-5 py-2.5">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {TYPHOON_LOG.map((t, i) => (
              <tr key={i} className="hover:bg-slate-50 transition-colors">
                <td className="px-5 py-3 text-xs font-semibold text-slate-800">{t.name}</td>
                <td className="px-5 py-3 text-xs text-slate-600">{t.date}</td>
                <td className="px-5 py-3 font-mono text-xs text-blue-600 font-semibold">{t.rainfall}</td>
                <td className="px-5 py-3"><span className="bg-red-50 text-red-600 border border-red-200 text-[10px] font-bold px-1.5 py-0.5 rounded">{t.category}</span></td>
                <td className="px-5 py-3 font-mono text-xs text-amber-600">{t.recovery}</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-700">{t.loss}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}