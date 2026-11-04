import { useState, useEffect } from "react"

export interface LiveCurrent {
  temperature: number
  heatIndex: number
  humidity: number
  windSpeedKph: number
  windDirection: string
  rainfallToday: number
  visibilityKm: number
  pressureHpa: number
  condition: string
  icon: string
  fetchedAt: string
}

export interface LiveForecast {
  day: string
  date: string
  icon: string
  condition: string
  low: number
  high: number
  precipPct: number
  rainMm: number
}

export interface WeatherCorrelationData {
  summary?: {
    rSquared: number
    regressionEquation: string
    pearsonR: number
  }
  temperatureScatter?: Array<{ temp: number; demand: number; date: string; condition: string }>
  rainfallDualAxis?: Array<{ month: string; rainfall: number; nrw: number }>
}

export function useWeatherData() {
  const [current, setCurrent] = useState<LiveCurrent | null>(null)
  const [forecast, setForecast] = useState<LiveForecast[]>([])
  const [correlation, setCorrelation] = useState<WeatherCorrelationData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)

  const load = async () => {
    try {
      const [cRes, fRes, corrRes] = await Promise.all([
        fetch('/api/v1/weather/current'),
        fetch('/api/v1/weather/forecast'),
        fetch('/api/v1/weather-correlation').catch(() => null),
      ])
      if (!cRes.ok || !fRes.ok) throw new Error('API error')
      const [cJson, fJson] = await Promise.all([cRes.json(), fRes.json()])
      setCurrent(cJson.data)
      setForecast(fJson.data)
      if (corrRes && corrRes.ok) {
        try {
          const corrJson = await corrRes.json()
          if (corrJson.success && corrJson.data) {
            setCorrelation({
              summary: corrJson.data.summary,
              temperatureScatter: corrJson.data.temperatureScatter?.map((s: any) => ({
                temp: s.tempCelsius,
                demand: s.dailyDemandM3,
                date: s.date,
                condition: s.condition,
              })),
              rainfallDualAxis: corrJson.data.rainfallDualAxis?.map((r: any) => ({
                month: r.month,
                rainfall: r.rainfallMm,
                nrw: r.nrwPercentage,
              })),
            })
          }
        } catch {}
      }
      setLastRefresh(new Date())
      setError(null)
    } catch {
      setError('Could not reach weather service — showing last known data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    const timer = setInterval(() => void load(), 15 * 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  return { current, forecast, correlation, loading, error, lastRefresh, refresh: load }
}

export function calcDemandDelta(tempC: number, rainMm: number): number {
  const tempDelta = Math.max(0, tempC - 28) * 192
  const rainDelta = -(rainMm / 10) * 85
  return Math.round(tempDelta + rainDelta)
}

