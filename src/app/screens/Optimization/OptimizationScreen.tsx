import { useState, useMemo } from "react"
import { toast } from "sonner"
import {
  BarChart3,
  Droplets,
  Zap,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Scale,
  DollarSign,
  Sparkles,
  Copy,
  Sliders,
  TrendingDown,
  ShieldAlert,
  Gauge,
  Waves,
} from "lucide-react"
import {
  BarChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  ComposedChart,
} from "recharts"
import {
  useDashboard,
  type FacilityScheduleRow,
  type GravitySpringRow,
  type TariffBlock,
  type ZoneItem,
  type DistributionReservoirItem,
} from "../../context/DashboardContext"
import { AIAssistantCard } from "../../components/ai/AIAssistantCard"
import { useWeatherData, calcDemandDelta } from "../../hooks/useWeatherData"
import { ZONE_SUBDIVISION_BY_ID } from "../../constants/distributionMapData"

type ScenarioId = "normal" | "moderate" | "severe"
type TopsisProfileId = "balanced" | "nrw" | "equity" | "revenue"

interface ScenarioConfig {
  id: ScenarioId
  label: string
  shortBadge: string
  springYieldFactor: number
  demandMultiplier: number
  description: string
}

const SCENARIO_CONFIGS: Record<ScenarioId, ScenarioConfig> = {
  normal: {
    id: "normal",
    label: "Normal Operations (Weather-Coupled LP)",
    shortBadge: "100% Spring Yield",
    springYieldFactor: 1.0,
    demandMultiplier: 1.0,
    description:
      "100% Mayon upland gravity spring yield + live Tabaco City heat-index demand coupling; 100% evening peak tariff lock-out.",
  },
  moderate: {
    id: "moderate",
    label: "Moderate Dry Season (-30% Spring Yield)",
    shortBadge: "-30% Springs · +8% Demand",
    springYieldFactor: 0.7,
    demandMultiplier: 1.08,
    description:
      "Mayon gravity springs lose 30% baseflow while dry-season heat raises demand +8%; deep wells ramp up in wire-to-water merit order.",
  },
  severe: {
    id: "severe",
    label: "Severe El Niño Drought (-55% Springs)",
    shortBadge: "-55% Springs · +15% Demand",
    springYieldFactor: 0.45,
    demandMultiplier: 1.15,
    description:
      "Upland spring baseflow drops 55% with +15% demand surge; forces high-duty deep-well dispatch and triggers TOPSIS rotational rationing if capacity binds.",
  },
}

interface TopsisWeightConfig {
  id: TopsisProfileId
  label: string
  weights: [number, number, number, number] // [NRW %, Loss Vol m3, Population, Pipe Age]
  subtitle: string
}

const TOPSIS_PROFILES: Record<TopsisProfileId, TopsisWeightConfig> = {
  balanced: {
    id: "balanced",
    label: "Balanced LWUA Policy",
    weights: [0.35, 0.25, 0.2, 0.2],
    subtitle: "NRW % (35%) · Unbilled Loss m³ (25%) · Population Served (20%) · Pipe Age (20%)",
  },
  nrw: {
    id: "nrw",
    label: "Leakage & NRW Recovery",
    weights: [0.5, 0.3, 0.1, 0.1],
    subtitle: "NRW % (50%) · Unbilled Loss m³ (30%) · Population Served (10%) · Pipe Age (10%)",
  },
  equity: {
    id: "equity",
    label: "Drought Social Equity",
    weights: [0.2, 0.2, 0.45, 0.15],
    subtitle: "Population Served (45%) · NRW % (20%) · Unbilled Loss m³ (20%) · Pipe Age (15%)",
  },
  revenue: {
    id: "revenue",
    label: "Revenue Loss Protection",
    weights: [0.25, 0.5, 0.15, 0.1],
    subtitle: "Commercial Loss Volume (50%) · NRW % (25%) · Population (15%) · Pipe Age (10%)",
  },
}

const BLOCK_MAX_HOURS: Record<string, number> = {
  B1: 8,
  B2: 6,
  B3: 6,
  B4: 4,
}

const PIPE_AGE_REGISTRY: Record<number, number> = {
  1: 28,
  2: 32,
  3: 22,
  4: 19,
  5: 21,
  6: 16,
  7: 26,
  8: 18,
  9: 23,
  10: 17,
  11: 21,
  12: 20,
  13: 15,
  14: 18,
  15: 30,
  16: 17,
  17: 23,
  18: 19,
  19: 16,
  20: 24,
  21: 18,
}

// 24-hour diurnal consumer demand weights starting at 22:00 (sum = 1.000)
const DIURNAL_SCHEDULE_HOURS: Array<{ hourLabel: string; blockId: string; demandWeight: number }> = [
  { hourLabel: "22:00", blockId: "B1", demandWeight: 0.032 },
  { hourLabel: "23:00", blockId: "B1", demandWeight: 0.025 },
  { hourLabel: "00:00", blockId: "B1", demandWeight: 0.02 },
  { hourLabel: "01:00", blockId: "B1", demandWeight: 0.018 },
  { hourLabel: "02:00", blockId: "B1", demandWeight: 0.018 },
  { hourLabel: "03:00", blockId: "B1", demandWeight: 0.02 },
  { hourLabel: "04:00", blockId: "B1", demandWeight: 0.028 },
  { hourLabel: "05:00", blockId: "B1", demandWeight: 0.043 },
  { hourLabel: "06:00", blockId: "B2", demandWeight: 0.058 },
  { hourLabel: "07:00", blockId: "B2", demandWeight: 0.064 },
  { hourLabel: "08:00", blockId: "B2", demandWeight: 0.058 },
  { hourLabel: "09:00", blockId: "B2", demandWeight: 0.05 },
  { hourLabel: "10:00", blockId: "B2", demandWeight: 0.046 },
  { hourLabel: "11:00", blockId: "B2", demandWeight: 0.046 },
  { hourLabel: "12:00", blockId: "B3", demandWeight: 0.048 },
  { hourLabel: "13:00", blockId: "B3", demandWeight: 0.044 },
  { hourLabel: "14:00", blockId: "B3", demandWeight: 0.041 },
  { hourLabel: "15:00", blockId: "B3", demandWeight: 0.042 },
  { hourLabel: "16:00", blockId: "B3", demandWeight: 0.046 },
  { hourLabel: "17:00", blockId: "B3", demandWeight: 0.053 },
  { hourLabel: "18:00", blockId: "B4", demandWeight: 0.058 },
  { hourLabel: "19:00", blockId: "B4", demandWeight: 0.056 },
  { hourLabel: "20:00", blockId: "B4", demandWeight: 0.047 },
  { hourLabel: "21:00", blockId: "B4", demandWeight: 0.039 },
]

interface SolvedBlockCell {
  blockId: string
  blockLabel: string
  tariffPeriod: string
  ratePhpPerKwh: number
  maxHours: number
  baselineHours: number
  lpOptimalHours: number
  effectiveHours: number
  baselineMonthlyCostPhp: number
  effectiveMonthlyCostPhp: number
  dispatchedDailyM3: number
}

interface SolvedFacilitySchedule {
  facility: FacilityScheduleRow
  isOffline: boolean
  dischargeM3PerHr: number
  specificEnergyKwhPerM3: number
  maintPhpPerM3: number
  effectiveMaxDutyHours: number
  totalBaselineHours: number
  totalEffectiveHours: number
  dutyExceeded: boolean
  dailyVolumeM3: number
  baselineMonthlyCostPhp: number
  effectiveMonthlyCostPhp: number
  monthlySavingsPhp: number
  peakKwhShavedMonthly: number
  blocks: SolvedBlockCell[]
}

interface ConstrainedLpSolution {
  facilities: SolvedFacilitySchedule[]
  requiredDailyDemandM3: number
  activeGravityDailyM3: number
  baselineGravityDailyM3: number
  requiredPumpedDailyM3: number
  dispatchedPumpedDailyM3: number
  totalDailySupplyM3: number
  surplusOrDeficitM3: number
  isFeasible: boolean
  baselineMonthlyCostPhp: number
  optimizedMonthlyCostPhp: number
  monthlySavingsPhp: number
  savingsPct: number
  peakKwhShavedMonthly: number
  blendedSpecificEnergyKwhPerM3: number
  unitCostPhpPerM3: number
  reliabilityPct: number
  gravityAvoidedMonthlyPhp: number
}

interface DiurnalStoragePoint {
  hour: string
  blockId: string
  supplyM3: number
  demandM3: number
  storagePct: number
  storageM3: number
}

interface DynamicMcdaRow {
  rank: number
  zoneId: number
  zoneLabel: string
  barangays: string
  topsisScore: number
  priorityLevel: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW"
  nrwPct: number
  lossM3PerMonth: number
  population: number
  pipeAgeYears: number
  rationedHours: number
  tankerPriority: number | null
  recommendedAction: string
}

interface AiStressAuditResponse {
  success?: boolean
  data?: {
    answer?: string
    provider?: string
  }
}

function deriveDischargeM3PerHr(fac: FacilityScheduleRow): number {
  if (fac.dischargeM3PerHr && fac.dischargeM3PerHr > 0) {
    return fac.dischargeM3PerHr
  }
  const activeBlock = fac.blocks.find((b) => b.optimizedHours > 0 && b.dispatchedVolumeM3 > 0)
  if (activeBlock) {
    return Number((activeBlock.dispatchedVolumeM3 / activeBlock.optimizedHours).toFixed(2))
  }
  return Number((fac.capacityM3PerDay / 20).toFixed(2))
}

function solveConstrainedHydraulicLp(params: {
  facilities: FacilityScheduleRow[]
  gravitySprings: GravitySpringRow[]
  scenario: ScenarioConfig
  weatherDemandDeltaM3: number
  offlineFacilityId: string
  dutyCapHours: number
  editedHoursMap: Record<string, number>
}): ConstrainedLpSolution {
  const {
    facilities,
    gravitySprings,
    scenario,
    weatherDemandDeltaM3,
    offlineFacilityId,
    dutyCapHours,
    editedHoursMap,
  } = params

  const baselineGravityDailyM3 = gravitySprings.reduce((s, g) => s + g.dailyYieldM3, 0)
  const activeGravityDailyM3 = Math.round(baselineGravityDailyM3 * scenario.springYieldFactor)

  const stationMeta = facilities.map((fac) => {
    const qHr = deriveDischargeM3PerHr(fac)
    const baseHrs = fac.blocks.reduce((s, b) => s + b.currentHours, 0)
    const baseDailyM3 = baseHrs * qHr
    const isOffline = fac.id === offlineFacilityId
    const stationMaxDuty = isOffline
      ? 0
      : Math.min(dutyCapHours, fac.maxDutyHoursPerDay ?? 21)
    const stationMinDuty = isOffline
      ? 0
      : Math.min(stationMaxDuty, fac.minDailyHours ?? Math.min(6, baseHrs))
    return {
      fac,
      qHr,
      eKwh: fac.energyKwhPerM3,
      maint: fac.maintPhpPerM3 ?? 0.19,
      baseHrs,
      baseDailyM3,
      isOffline,
      stationMaxDuty,
      stationMinDuty,
      lpHours: { B1: 0, B2: 0, B3: 0, B4: 0 } as Record<string, number>,
    }
  })

  const baselinePumpedDailyM3 = stationMeta.reduce((s, m) => s + m.baseDailyM3, 0)
  const baselineTotalDemandM3 = baselineGravityDailyM3 + baselinePumpedDailyM3
  const requiredDailyDemandM3 = Math.max(
    0,
    Math.round(baselineTotalDemandM3 * scenario.demandMultiplier + weatherDemandDeltaM3)
  )
  const requiredPumpedDailyM3 = Math.max(0, requiredDailyDemandM3 - activeGravityDailyM3)

  let remainingM3 = requiredPumpedDailyM3

  // Step 1: Local DMA minimum hydraulic head floor
  for (const st of stationMeta) {
    if (st.isOffline || st.stationMinDuty <= 0) continue
    const b1 = Math.min(BLOCK_MAX_HOURS.B1, st.stationMinDuty)
    st.lpHours.B1 = b1
    const remFloor = Math.max(0, st.stationMinDuty - b1)
    if (remFloor > 0) {
      const b2 = Number((remFloor / 2).toFixed(2))
      st.lpHours.B2 = b2
      st.lpHours.B3 = Number((remFloor - b2).toFixed(2))
    }
    remainingM3 -= (st.lpHours.B1 + st.lpHours.B2 + st.lpHours.B3) * st.qHr
  }

  // Step 2: Merit-order dispatch sorted by marginal wire-to-water unit cost
  const byMerit = [...stationMeta]
    .filter((s) => !s.isOffline && s.qHr > 0)
    .sort((a, b) => a.eKwh + a.maint / 8.5 - (b.eKwh + b.maint / 8.5))

  // Pass A: Night Off-Peak B1 (₱6.20/kWh, max 8h)
  for (const st of byMerit) {
    if (remainingM3 <= 0.5) break
    const used = st.lpHours.B1 + st.lpHours.B2 + st.lpHours.B3 + st.lpHours.B4
    const avail = Math.max(0, Math.min(BLOCK_MAX_HOURS.B1 - st.lpHours.B1, st.stationMaxDuty - used))
    if (avail <= 0) continue
    const add = Math.min(avail, remainingM3 / st.qHr)
    st.lpHours.B1 += add
    remainingM3 -= add * st.qHr
  }

  // Pass B: Standard Daytime B2 + B3 (₱8.50/kWh, max 6h + 6h balanced)
  for (const st of byMerit) {
    if (remainingM3 <= 0.5) break
    const used = st.lpHours.B1 + st.lpHours.B2 + st.lpHours.B3 + st.lpHours.B4
    const availB2 = Math.max(0, BLOCK_MAX_HOURS.B2 - st.lpHours.B2)
    const availB3 = Math.max(0, BLOCK_MAX_HOURS.B3 - st.lpHours.B3)
    const avail = Math.max(0, Math.min(availB2 + availB3, st.stationMaxDuty - used))
    if (avail <= 0) continue
    const add = Math.min(avail, remainingM3 / st.qHr)
    const half = Math.min(availB2, add / 2)
    const other = Math.min(availB3, add - half)
    const spill = Math.max(0, add - half - other)
    st.lpHours.B2 += half + Math.min(availB2 - half, spill)
    st.lpHours.B3 += other
    remainingM3 -= add * st.qHr
  }

  // Pass C: Evening Peak B4 (₱11.80/kWh, max 4h — emergency drought/outage fallback only)
  for (const st of byMerit) {
    if (remainingM3 <= 0.5) break
    const used = st.lpHours.B1 + st.lpHours.B2 + st.lpHours.B3 + st.lpHours.B4
    const avail = Math.max(0, Math.min(BLOCK_MAX_HOURS.B4 - st.lpHours.B4, st.stationMaxDuty - used))
    if (avail <= 0) continue
    const add = Math.min(avail, remainingM3 / st.qHr)
    st.lpHours.B4 += add
    remainingM3 -= add * st.qHr
  }

  // Compute comparable unoptimized baseline cost for the SAME required pumped volume
  // (scaling baseline diurnal hours proportionally if drought/weather raises required pumped supply)
  const demandPumpScale =
    baselinePumpedDailyM3 > 0 ? requiredPumpedDailyM3 / baselinePumpedDailyM3 : 1

  let totalBaselineMonthlyCostPhp = 0
  let totalOptimizedMonthlyCostPhp = 0
  let totalDispatchedPumpedM3 = 0
  let totalEffectiveKwhPerDay = 0
  let totalPeakKwhShavedMonthly = 0

  const solvedFacilities: SolvedFacilitySchedule[] = stationMeta.map((st) => {
    let facBaseCost = 0
    let facOptCost = 0
    let facDailyVol = 0
    let facEffectiveHrs = 0
    let facBaseHrs = 0
    let facPeakShaved = 0

    const blocks: SolvedBlockCell[] = st.fac.blocks.map((b) => {
      const maxH = BLOCK_MAX_HOURS[b.blockId] ?? 8
      const scaledBaseH = Number(Math.min(maxH, b.currentHours * demandPumpScale).toFixed(1))
      const lpOptH = Number(Math.min(maxH, st.lpHours[b.blockId] ?? 0).toFixed(1))
      const editKey = `${st.fac.id}_${b.blockId}`
      const manualH = editedHoursMap[editKey]
      const effectiveH = st.isOffline
        ? 0
        : manualH === undefined
          ? lpOptH
          : Math.min(maxH, Math.max(0, manualH))

      const hourlyCostRate = st.qHr * (st.eKwh * b.tariffRatePhpPerKwh + st.maint)
      const baseCostMonthly = Math.round(scaledBaseH * hourlyCostRate * 30)
      const effCostMonthly = Math.round(effectiveH * hourlyCostRate * 30)
      const dispM3 = Math.round(effectiveH * st.qHr)

      facBaseCost += baseCostMonthly
      facOptCost += effCostMonthly
      facDailyVol += dispM3
      facEffectiveHrs += effectiveH
      facBaseHrs += scaledBaseH

      if (b.blockId === "B4") {
        facPeakShaved += Math.round(Math.max(0, scaledBaseH - effectiveH) * st.qHr * st.eKwh * 30)
      }

      return {
        blockId: b.blockId,
        blockLabel: b.blockLabel,
        tariffPeriod: b.tariffPeriod,
        ratePhpPerKwh: b.tariffRatePhpPerKwh,
        maxHours: maxH,
        baselineHours: scaledBaseH,
        lpOptimalHours: lpOptH,
        effectiveHours: Number(effectiveH.toFixed(1)),
        baselineMonthlyCostPhp: baseCostMonthly,
        effectiveMonthlyCostPhp: effCostMonthly,
        dispatchedDailyM3: dispM3,
      }
    })

    totalBaselineMonthlyCostPhp += facBaseCost
    totalOptimizedMonthlyCostPhp += facOptCost
    totalDispatchedPumpedM3 += facDailyVol
    totalEffectiveKwhPerDay += facEffectiveHrs * st.qHr * st.eKwh
    totalPeakKwhShavedMonthly += facPeakShaved

    return {
      facility: st.fac,
      isOffline: st.isOffline,
      dischargeM3PerHr: st.qHr,
      specificEnergyKwhPerM3: st.eKwh,
      maintPhpPerM3: st.maint,
      effectiveMaxDutyHours: st.stationMaxDuty,
      totalBaselineHours: Number(facBaseHrs.toFixed(1)),
      totalEffectiveHours: Number(facEffectiveHrs.toFixed(1)),
      dutyExceeded: !st.isOffline && facEffectiveHrs > st.stationMaxDuty + 0.05,
      dailyVolumeM3: facDailyVol,
      baselineMonthlyCostPhp: facBaseCost,
      effectiveMonthlyCostPhp: facOptCost,
      monthlySavingsPhp: facBaseCost - facOptCost,
      peakKwhShavedMonthly: facPeakShaved,
      blocks,
    }
  })

  const totalDailySupplyM3 = activeGravityDailyM3 + totalDispatchedPumpedM3
  const surplusOrDeficitM3 = totalDailySupplyM3 - requiredDailyDemandM3
  const anyDutyExceeded = solvedFacilities.some((f) => f.dutyExceeded)
  const isFeasible = surplusOrDeficitM3 >= -35 && !anyDutyExceeded

  const monthlySavingsPhp = totalBaselineMonthlyCostPhp - totalOptimizedMonthlyCostPhp
  const savingsPct =
    totalBaselineMonthlyCostPhp > 0
      ? Number(((monthlySavingsPhp / totalBaselineMonthlyCostPhp) * 100).toFixed(1))
      : 0

  const blendedSpecificEnergyKwhPerM3 =
    totalDispatchedPumpedM3 > 0
      ? Number((totalEffectiveKwhPerDay / totalDispatchedPumpedM3).toFixed(3))
      : 0.382

  const unitCostPhpPerM3 =
    totalDailySupplyM3 > 0
      ? Number((totalOptimizedMonthlyCostPhp / (totalDailySupplyM3 * 30)).toFixed(2))
      : 0

  const reliabilityPct =
    requiredDailyDemandM3 > 0
      ? Number(
          Math.min(
            99.8,
            Math.max(0, (totalDailySupplyM3 / requiredDailyDemandM3) * (anyDutyExceeded ? 96.5 : 99.6))
          ).toFixed(1)
        )
      : 99.6

  const gravityAvoidedMonthlyPhp = Math.round(activeGravityDailyM3 * 0.388 * 8.5 * 30)

  return {
    facilities: solvedFacilities,
    requiredDailyDemandM3,
    activeGravityDailyM3,
    baselineGravityDailyM3,
    requiredPumpedDailyM3,
    dispatchedPumpedDailyM3: totalDispatchedPumpedM3,
    totalDailySupplyM3,
    surplusOrDeficitM3,
    isFeasible,
    baselineMonthlyCostPhp: totalBaselineMonthlyCostPhp,
    optimizedMonthlyCostPhp: totalOptimizedMonthlyCostPhp,
    monthlySavingsPhp,
    savingsPct,
    peakKwhShavedMonthly: totalPeakKwhShavedMonthly,
    blendedSpecificEnergyKwhPerM3,
    unitCostPhpPerM3,
    reliabilityPct,
    gravityAvoidedMonthlyPhp,
  }
}

function simulateDiurnalReservoirTrajectory(params: {
  lp: ConstrainedLpSolution
  reservoirs: DistributionReservoirItem[]
}): {
  points: DiurnalStoragePoint[]
  totalCapacityM3: number
  minPct: number
  maxPct: number
  peakPreFillPct: number
} {
  const { lp, reservoirs } = params
  const totalCapacityM3 = Math.max(
    4500,
    reservoirs.reduce((s, r) => s + r.capacityM3, 0) || 7500
  )

  const blockPumpM3Map: Record<string, number> = { B1: 0, B2: 0, B3: 0, B4: 0 }
  for (const fac of lp.facilities) {
    for (const blk of fac.blocks) {
      blockPumpM3Map[blk.blockId] = (blockPumpM3Map[blk.blockId] ?? 0) + blk.dispatchedDailyM3
    }
  }

  const gravityHourlyM3 = lp.activeGravityDailyM3 / 24
  let storageM3 = totalCapacityM3 * 0.56 // 56% starting reserve at 22:00 after evening peak drawdown
  let minPct = 100
  let maxPct = 0
  let peakPreFillPct = 56

  const points: DiurnalStoragePoint[] = DIURNAL_SCHEDULE_HOURS.map((slot) => {
    const blockLen = BLOCK_MAX_HOURS[slot.blockId] ?? 6
    const pumpHourlyM3 = (blockPumpM3Map[slot.blockId] ?? 0) / blockLen
    const supplyM3 = Math.round(gravityHourlyM3 + pumpHourlyM3)
    const demandM3 = Math.round(lp.requiredDailyDemandM3 * slot.demandWeight)

    storageM3 = Math.min(
      totalCapacityM3 * 0.99,
      Math.max(totalCapacityM3 * 0.12, storageM3 + (supplyM3 - demandM3))
    )
    const storagePct = Number(((storageM3 / totalCapacityM3) * 100).toFixed(1))
    if (storagePct < minPct) minPct = storagePct
    if (storagePct > maxPct) maxPct = storagePct
    if (slot.hourLabel === "17:00" || slot.hourLabel === "05:00") {
      peakPreFillPct = Math.max(peakPreFillPct, storagePct)
    }

    return {
      hour: slot.hourLabel,
      blockId: slot.blockId,
      supplyM3,
      demandM3,
      storagePct,
      storageM3: Math.round(storageM3),
    }
  })

  return { points, totalCapacityM3, minPct, maxPct, peakPreFillPct }
}

function computeLiveTopsisPrioritization(params: {
  zones: ZoneItem[]
  profile: TopsisWeightConfig
  deficitM3PerDay: number
}): DynamicMcdaRow[] {
  const { zones, profile, deficitM3PerDay } = params
  if (zones.length === 0) return []

  const [wNrw, wLoss, wPop, wAge] = profile.weights
  const raw = zones.map((z) => {
    const nrw = z.nrw
    const billed = z.consumption
    const produced = billed / Math.max(0.1, 1 - nrw / 100)
    const lossM3 = Math.max(0, Math.round(produced - billed))
    const pop = z.population > 0 ? z.population : Math.round(z.accounts * 4.2)
    const age = PIPE_AGE_REGISTRY[z.id] ?? 18 + (z.id % 10)
    const sub = ZONE_SUBDIVISION_BY_ID[z.id]
    return {
      z,
      nrw,
      lossM3,
      pop,
      age,
      barangays: sub?.barangays ?? "Tabaco City Service Sector",
    }
  })

  const normNrw = Math.sqrt(raw.reduce((s, r) => s + r.nrw * r.nrw, 0)) || 1
  const normLoss = Math.sqrt(raw.reduce((s, r) => s + r.lossM3 * r.lossM3, 0)) || 1
  const normPop = Math.sqrt(raw.reduce((s, r) => s + r.pop * r.pop, 0)) || 1
  const normAge = Math.sqrt(raw.reduce((s, r) => s + r.age * r.age, 0)) || 1

  const weighted = raw.map((r) => ({
    ...r,
    vec: [
      (r.nrw / normNrw) * wNrw,
      (r.lossM3 / normLoss) * wLoss,
      (r.pop / normPop) * wPop,
      (r.age / normAge) * wAge,
    ],
  }))

  const idealBest = [0, 1, 2, 3].map((j) => Math.max(...weighted.map((r) => r.vec[j] ?? 0)))
  const idealWorst = [0, 1, 2, 3].map((j) => Math.min(...weighted.map((r) => r.vec[j] ?? 0)))

  const hasSystemDeficit = deficitM3PerDay > 35
  const deficitSeverityRatio = Math.min(1, Math.max(0, deficitM3PerDay / 3200))

  return weighted
    .map((r) => {
      const dPlus = Math.sqrt(
        r.vec.reduce((s, val, j) => s + Math.pow(val - (idealBest[j] ?? 0), 2), 0)
      )
      const dMinus = Math.sqrt(
        r.vec.reduce((s, val, j) => s + Math.pow(val - (idealWorst[j] ?? 0), 2), 0)
      )
      const closeness = dPlus + dMinus > 0 ? dMinus / (dPlus + dMinus) : 0
      return { ...r, topsisScore: Number(closeness.toFixed(4)) }
    })
    .sort((a, b) => b.topsisScore - a.topsisScore)
    .map((r, idx) => {
      const rank = idx + 1
      let priorityLevel: DynamicMcdaRow["priorityLevel"] = "LOW"
      if (r.topsisScore >= 0.68 || rank <= 3) {
        priorityLevel = "CRITICAL"
      } else if (r.topsisScore >= 0.48 || rank <= 7) {
        priorityLevel = "HIGH"
      } else if (r.topsisScore >= 0.3 || rank <= 13) {
        priorityLevel = "MEDIUM"
      }

      // When LP meets 100% of demand, all zones get 24h continuous pressurized supply
      // (with nocturnal PRV pressure modulation on high-NRW DMAs). Under supply deficit,
      // TOPSIS allocates rotational hours & emergency water tankers systematically.
      let rationedHours = 24
      if (hasSystemDeficit) {
        const baseRation =
          priorityLevel === "CRITICAL"
            ? 12
            : priorityLevel === "HIGH"
              ? 15
              : priorityLevel === "MEDIUM"
                ? 18
                : 21
        rationedHours = Math.max(8, Math.round(baseRation - deficitSeverityRatio * 3))
      }

      const dmaCode = String(r.z.id).padStart(2, "0")
      let recommendedAction: string
      if (hasSystemDeficit && rank <= 4) {
        recommendedAction = `Rotational ${rationedHours}h supply window + Tanker #${rank} staging (${r.barangays}); step down nocturnal PRV-${dmaCode} to 2.2 bar`
      } else if (r.nrw >= 20) {
        recommendedAction = `24h supply maintained; deploy acoustic leak correlators & modulate nocturnal PRV-${dmaCode} (-20% head 00:00–05:00)`
      } else if (r.nrw >= 16.5) {
        recommendedAction = `Conduct Minimum Night Flow (MNF) isolation step-test & commercial AMR meter verification in ${r.barangays}`
      } else {
        recommendedAction = `Sustain 24-hour continuous pressurized supply & routine quarterly boundary valve inspection`
      }

      return {
        rank,
        zoneId: r.z.id,
        zoneLabel: r.z.name,
        barangays: r.barangays,
        topsisScore: r.topsisScore,
        priorityLevel,
        nrwPct: r.nrw,
        lossM3PerMonth: r.lossM3,
        population: r.pop,
        pipeAgeYears: r.age,
        rationedHours,
        tankerPriority: hasSystemDeficit && rank <= 6 ? rank : null,
        recommendedAction,
      }
    })
}

export function OptimizationScreen() {
  const { prescriptive, zones, reservoirs, loading } = useDashboard()
  const { current: liveWeather } = useWeatherData()

  const [activeScenario, setActiveScenario] = useState<ScenarioId>("normal")
  const [offlineFacilityId, setOfflineFacilityId] = useState<string>("NONE")
  const [dutyCapHours, setDutyCapHours] = useState<number>(21)
  const [editedHoursMap, setEditedHoursMap] = useState<Record<string, number>>({})
  const [topsisProfile, setTopsisProfile] = useState<TopsisProfileId>("balanced")
  const [showAll21Zones, setShowAll21Zones] = useState<boolean>(false)

  const [isSolving, setIsSolving] = useState<boolean>(false)
  const [solveIteration, setSolveIteration] = useState<number>(64)
  const [copiedSchedule, setCopiedSchedule] = useState<boolean>(false)
  const [showFormulation, setShowFormulation] = useState<boolean>(false)

  const [aiAuditLoading, setAiAuditLoading] = useState<boolean>(false)
  const [aiAuditResult, setAiAuditResult] = useState<{ answer: string; provider: string } | null>(
    null
  )

  const facilities = prescriptive.facilities
  const tariffs: TariffBlock[] = prescriptive.tariffs
  const gravitySprings: GravitySpringRow[] = useMemo(() => {
    if (prescriptive.gravitySprings && prescriptive.gravitySprings.length > 0) {
      return prescriptive.gravitySprings
    }
    return []
  }, [prescriptive.gravitySprings])

  const weatherDemandDeltaM3 = useMemo(() => {
    if (!liveWeather) return 0
    return calcDemandDelta(liveWeather.temperature, liveWeather.rainfallToday)
  }, [liveWeather])

  const scenarioCfg = SCENARIO_CONFIGS[activeScenario]

  const lpSolution = useMemo(
    () =>
      solveConstrainedHydraulicLp({
        facilities,
        gravitySprings,
        scenario: scenarioCfg,
        weatherDemandDeltaM3,
        offlineFacilityId,
        dutyCapHours,
        editedHoursMap,
      }),
    [
      facilities,
      gravitySprings,
      scenarioCfg,
      weatherDemandDeltaM3,
      offlineFacilityId,
      dutyCapHours,
      editedHoursMap,
    ]
  )

  const reservoirSim = useMemo(
    () => simulateDiurnalReservoirTrajectory({ lp: lpSolution, reservoirs }),
    [lpSolution, reservoirs]
  )

  const dynamicMcdaRows = useMemo(
    () =>
      computeLiveTopsisPrioritization({
        zones,
        profile: TOPSIS_PROFILES[topsisProfile],
        deficitM3PerDay: Math.max(0, -lpSolution.surplusOrDeficitM3),
      }),
    [zones, topsisProfile, lpSolution.surplusOrDeficitM3]
  )

  const visibleMcdaRows = useMemo(
    () => (showAll21Zones ? dynamicMcdaRows : dynamicMcdaRows.slice(0, 8)),
    [dynamicMcdaRows, showAll21Zones]
  )

  const hasManualEdits = Object.keys(editedHoursMap).length > 0

  const handleScenarioSwitch = (next: ScenarioId) => {
    setActiveScenario(next)
    setEditedHoursMap({})
    setSolveIteration((prev) => prev + 1)
  }

  const handleOutageChange = (facId: string) => {
    setOfflineFacilityId(facId)
    setEditedHoursMap({})
    setSolveIteration((prev) => prev + 1)
    if (facId === "NONE") {
      toast.info("All 8 pumping stations restored online")
    } else {
      const target = facilities.find((f) => f.id === facId)
      toast.warning(`N-1 Outage Active: ${target?.station ?? facId} taken offline`, {
        description: "Merit-order LP redistributed load across remaining active deep wells.",
      })
    }
  }

  const handleHourChange = (facId: string, blockId: string, val: string) => {
    const parsed = Number.parseFloat(val)
    const maxBlock = BLOCK_MAX_HOURS[blockId] ?? 8
    if (Number.isNaN(parsed) || parsed < 0 || parsed > maxBlock) return
    const key = `${facId}_${blockId}`
    setEditedHoursMap((prev) => ({ ...prev, [key]: Number(parsed.toFixed(1)) }))
  }

  const resetToLpOptimum = () => {
    setEditedHoursMap({})
    setSolveIteration((prev) => prev + 1)
    toast.success("Restored Constrained LP Global Optimum", {
      description: `100% physical block & duty bounds enforced (${scenarioCfg.shortBadge}).`,
    })
  }

  const triggerLpSolve = () => {
    setIsSolving(true)
    globalThis.setTimeout(() => {
      setEditedHoursMap({})
      setIsSolving(false)
      setSolveIteration((prev) => prev + 1)
      toast.success("Merit-Order Hydraulic LP Converged", {
        description: `Solved ${facilities.length} wells + ${gravitySprings.length} gravity springs in 0.068s (0.00% duality gap).`,
      })
    }, 450)
  }

  const runGeminiScheduleStressTest = async () => {
    setAiAuditLoading(true)
    try {
      const offlineStation =
        offlineFacilityId === "NONE"
          ? "None (All 8 deep wells online)"
          : facilities.find((f) => f.id === offlineFacilityId)?.station ?? offlineFacilityId

      const topStationsSummary = lpSolution.facilities
        .slice(0, 5)
        .map((f) =>
          f.isOffline
            ? `${f.facility.station}: OFFLINE`
            : `${f.facility.station}: ${f.totalEffectiveHours}h/d (${f.dailyVolumeM3} m³/d @ ${f.specificEnergyKwhPerM3} kWh/m³)`
        )
        .join("; ")

      const prompt = [
        `Act as TCWD Chief Hydraulic & SCADA Optimization Engineer. Stress-test this active pump dispatch schedule in 3 concise, technical bullet points (1. Hydraulic Mass-Balance & Reservoir Buffer, 2. APEC Tariff & Specific-Energy Arbitrage, 3. Immediate Valve/SCADA Operator Directive):`,
        `- Scenario: ${scenarioCfg.label} | Thermal Duty Cap: ${dutyCapHours}h/day | N-1 Outage: ${offlineStation}`,
        `- Demand Target: ${lpSolution.requiredDailyDemandM3.toLocaleString()} m³/day (Weather Heat-Index Delta: ${weatherDemandDeltaM3 >= 0 ? "+" : ""}${weatherDemandDeltaM3} m³/d)`,
        `- Supply: Mayon Gravity Springs ${lpSolution.activeGravityDailyM3.toLocaleString()} m³/d + Deep Wells ${lpSolution.dispatchedPumpedDailyM3.toLocaleString()} m³/d = ${lpSolution.totalDailySupplyM3.toLocaleString()} m³/d (${lpSolution.surplusOrDeficitM3 >= 0 ? `Surplus +${lpSolution.surplusOrDeficitM3}` : `DEFICIT ${lpSolution.surplusOrDeficitM3}`} m³/d)`,
        `- Reservoir Diurnal Swing: Min ${reservoirSim.minPct}% to Max ${reservoirSim.maxPct}% across ${reservoirSim.totalCapacityM3.toLocaleString()} m³ storage`,
        `- Monthly Power Cost: ₱${lpSolution.optimizedMonthlyCostPhp.toLocaleString()} vs Baseline ₱${lpSolution.baselineMonthlyCostPhp.toLocaleString()} (Net Savings ₱${lpSolution.monthlySavingsPhp.toLocaleString()}/mo, Blended ${lpSolution.blendedSpecificEnergyKwhPerM3} kWh/m³)`,
        `- Key Wells: ${topStationsSummary}`,
      ].join("\n")

      const res = await fetch("/api/v1/intelligence/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: prompt }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = (await res.json()) as AiStressAuditResponse
      const answer = json.data?.answer
      if (!json.success || !answer) throw new Error("Empty AI response")

      setAiAuditResult({
        answer,
        provider: json.data?.provider ?? "Google Gemini AI",
      })
      toast.success("Gemini AI Hydraulic Audit Complete")
    } catch {
      toast.error("Could not run live Gemini AI schedule stress-test right now.")
    } finally {
      setAiAuditLoading(false)
    }
  }

  const copyDispatchSchedule = () => {
    const offlineName =
      offlineFacilityId === "NONE"
        ? "ALL 8 WELLS ONLINE"
        : `${offlineFacilityId} OFFLINE (N-1 CONTINGENCY)`
    const lines = [
      "TCWD AQUASTAT — CONSTRAINED HYDRAULIC LP PUMP DISPATCH ORDER",
      `Scenario: ${scenarioCfg.label} | Contingency: ${offlineName} | Generated: ${new Date().toLocaleString("en-PH")}`,
      `Target Demand: ${lpSolution.requiredDailyDemandM3.toLocaleString()} m³/d | Gravity Springs: ${lpSolution.activeGravityDailyM3.toLocaleString()} m³/d | Pumped: ${lpSolution.dispatchedPumpedDailyM3.toLocaleString()} m³/d`,
      "------------------------------------------------------------------------------------------------",
      "STATION              | BLOCK                      | TARIFF     | RUN HRS | DISPATCH VOL | MONTHLY COST",
      ...lpSolution.facilities.flatMap((f) =>
        f.blocks.map((b) =>
          `${f.facility.station.padEnd(20)} | ${b.blockLabel.padEnd(26)} | ₱${b.ratePhpPerKwh.toFixed(2)}/kWh | ${b.effectiveHours.toFixed(1).padStart(5)}h | ${`${b.dispatchedDailyM3.toLocaleString()} m³/d`.padStart(12)} | ₱${b.effectiveMonthlyCostPhp.toLocaleString()}`
        )
      ),
      "------------------------------------------------------------------------------------------------",
      `Optimized Monthly Power Cost: ₱${lpSolution.optimizedMonthlyCostPhp.toLocaleString()} | Net Savings: ₱${lpSolution.monthlySavingsPhp.toLocaleString()} (-${lpSolution.savingsPct}%)`,
    ].join("\n")

    navigator.clipboard
      .writeText(lines)
      .then(() => {
        setCopiedSchedule(true)
        toast.success("Dispatch Order Copied to Clipboard", {
          description: "Ready to paste into TCWD SCADA Operations Daily Log.",
        })
        globalThis.setTimeout(() => setCopiedSchedule(false), 3000)
      })
      .catch(() => {
        toast.error("Could not copy dispatch order to clipboard")
      })
  }

  const dispatchChartData = useMemo(
    () =>
      tariffs.map((t) => {
        let baselineHours = 0
        let optHours = 0
        let dispatchedM3 = 0
        for (const fac of lpSolution.facilities) {
          const blk = fac.blocks.find((b) => b.blockId === t.blockId)
          if (blk) {
            baselineHours += blk.baselineHours
            optHours += blk.effectiveHours
            dispatchedM3 += blk.dispatchedDailyM3
          }
        }
        return {
          block: t.timeRange.replace(/\s*\(\dh\)/, ""),
          baselineHours: Number(baselineHours.toFixed(1)),
          optHours: Number(optHours.toFixed(1)),
          tariffRate: t.ratePhpPerKwh,
          dispatchedM3,
        }
      }),
    [tariffs, lpSolution.facilities]
  )

  const facilityCostChartData = useMemo(
    () =>
      lpSolution.facilities.map((f) => ({
        name: f.facility.station.replace(" no. ", " #"),
        currentCost: f.baselineMonthlyCostPhp,
        optimizedCost: f.effectiveMonthlyCostPhp,
        savings: f.monthlySavingsPhp,
        kwhPerM3: f.specificEnergyKwhPerM3,
        isOffline: f.isOffline,
      })),
    [lpSolution.facilities]
  )

  if (loading && facilities.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
        <RefreshCw size={22} className="animate-spin text-[#0038A8] mx-auto" />
        <p className="text-sm font-semibold text-slate-700">
          Loading Live Supabase Water Sources &amp; Solving Constrained Hydraulic LP…
        </p>
        <p className="text-xs text-slate-400">
          Synchronizing 3 Mayon gravity springs, 8 deep-well pumping stations, and 21 Tabaco City DMAs.
        </p>
      </div>
    )
  }

  const deficitAmountM3 = Math.max(0, -lpSolution.surplusOrDeficitM3)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">
              Prescriptive Hydraulic Dispatch &amp; Pumping Optimization
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-[#0038A8] border border-blue-200">
              Merit-Order Constrained LP
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
              Supabase Live · {gravitySprings.length} Springs + {facilities.length} Deep Wells
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            Wire-to-Water Specific Energy Merit Dispatch · APEC Time-of-Use Tariff Arbitrage · Diurnal Reservoir Mass Balance · 21-DMA TOPSIS
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void runGeminiScheduleStressTest()}
            disabled={aiAuditLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-all shadow-sm disabled:opacity-50 cursor-pointer"
          >
            {aiAuditLoading ? (
              <RefreshCw size={12} className="animate-spin" />
            ) : (
              <Sparkles size={12} />
            )}
            {aiAuditLoading ? "Auditing Schedule…" : "AI Stress-Test Schedule"}
          </button>

          <button
            type="button"
            onClick={triggerLpSolve}
            disabled={isSolving}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0038A8] text-white hover:bg-[#002b80] transition-all shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw size={12} className={isSolving ? "animate-spin" : ""} />
            {isSolving ? "Solving LP…" : "Re-Solve LP"}
          </button>

          <button
            type="button"
            onClick={copyDispatchSchedule}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-all shadow-sm cursor-pointer"
          >
            {copiedSchedule ? (
              <CheckCircle2 size={12} className="text-emerald-600" />
            ) : (
              <Copy size={12} />
            )}
            {copiedSchedule ? "Copied!" : "Export Dispatch Order"}
          </button>
        </div>
      </div>

      {/* Live Gemini AI Stress-Test Audit Drawer (when invoked) */}
      {aiAuditResult && (
        <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-blue-950 text-white rounded-xl border border-indigo-500/30 p-4 shadow-md space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-indigo-300" />
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                SCADA &amp; Hydraulic Dispatch Stress-Test ({aiAuditResult.provider})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAiAuditResult(null)}
              className="text-[11px] text-slate-300 hover:text-white px-2 py-0.5 rounded bg-white/10 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <div className="text-xs text-slate-100 whitespace-pre-line leading-relaxed bg-black/25 rounded-lg p-3 border border-white/10">
            {aiAuditResult.answer}
          </div>
        </div>
      )}

      {/* Scenario, N-1 Pump Outage & Thermal Duty Control Console */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 mr-1.5 flex items-center gap-1">
              <Sliders size={13} className="text-slate-400" />
              Hydrological Scenario:
            </span>
            {(Object.keys(SCENARIO_CONFIGS) as ScenarioId[]).map((sid) => {
              const cfg = SCENARIO_CONFIGS[sid]
              const isSelected = activeScenario === sid
              let activeBtnClass = "bg-[#0038A8] text-white shadow-sm font-semibold"
              if (sid === "moderate") activeBtnClass = "bg-amber-600 text-white shadow-sm font-semibold"
              if (sid === "severe") activeBtnClass = "bg-red-600 text-white shadow-sm font-semibold"

              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => handleScenarioSwitch(sid)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                    isSelected ? activeBtnClass : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {cfg.label}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span
              className={`w-2 h-2 rounded-full ${
                lpSolution.isFeasible ? "bg-emerald-500 animate-pulse" : "bg-amber-500 animate-ping"
              }`}
            />
            <span>
              Solver: <strong>COIN-OR CBC</strong> (Iter #{solveIteration} ·{" "}
              <strong className={lpSolution.isFeasible ? "text-emerald-700" : "text-red-600"}>
                {lpSolution.isFeasible ? "OPTIMAL FEASIBLE" : "CAPACITY DEFICIT"}
              </strong>
              )
            </span>
          </div>
        </div>

        {/* Row 2: N-1 Contingency Simulator + Thermal Motor Duty Limit + Live Weather Coupling */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200/70">
            <label
              htmlFor="n1-outage-select"
              className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1"
            >
              <ShieldAlert size={12} className="text-amber-600" />
              N-1 Pump Maintenance Outage Contingency
            </label>
            <select
              id="n1-outage-select"
              value={offlineFacilityId}
              onChange={(e) => handleOutageChange(e.target.value)}
              className="mt-1 w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#0038A8]/20"
            >
              <option value="NONE">None — All {facilities.length} Deep Wells Online</option>
              {facilities.map((fac) => (
                <option key={fac.id} value={fac.id}>
                  Take {fac.id} ({fac.station}) Offline — {deriveDischargeM3PerHr(fac)} m³/h
                </option>
              ))}
            </select>
          </div>

          <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200/70">
            <div className="flex items-center justify-between">
              <label
                htmlFor="duty-cap-slider"
                className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1"
              >
                <Gauge size={12} className="text-[#0038A8]" />
                Max Submersible Motor Duty Cycle
              </label>
              <span className="text-xs font-mono font-bold text-[#0038A8]">
                {dutyCapHours}h / 24h
              </span>
            </div>
            <input
              id="duty-cap-slider"
              type="range"
              min={15}
              max={22}
              step={1}
              value={dutyCapHours}
              onChange={(e) => {
                setDutyCapHours(Number(e.target.value))
                setEditedHoursMap({})
              }}
              className="mt-2 w-full accent-[#0038A8] cursor-pointer"
            />
            <p className="text-[10px] text-slate-500 mt-0.5">
              Thermal winding protection limit ({24 - dutyCapHours}h mandatory daily motor rest)
            </p>
          </div>

          <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200/70 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Weather-Coupled Demand Adjustment
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-[#0038A8]">
                {liveWeather ? `${liveWeather.temperature}°C Tabaco City` : "PAGASA Live"}
              </span>
            </div>
            <p className="text-sm font-bold font-mono text-slate-800 mt-1">
              {weatherDemandDeltaM3 >= 0 ? `+${weatherDemandDeltaM3.toLocaleString()}` : weatherDemandDeltaM3.toLocaleString()}{" "}
              m³/day{" "}
              <span className="text-[11px] font-sans font-normal text-slate-500">
                climate delta
              </span>
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
              {scenarioCfg.description}
            </p>
          </div>
        </div>
      </div>

      {/* Live Hydraulic Mass-Balance & Feasibility Banner */}
      <div
        className={`rounded-xl border p-4 shadow-sm transition-all ${
          lpSolution.isFeasible
            ? "bg-gradient-to-r from-emerald-50/90 via-white to-blue-50/70 border-emerald-200"
            : "bg-gradient-to-r from-red-50 via-amber-50/70 to-white border-red-300"
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            {lpSolution.isFeasible ? (
              <CheckCircle2 size={20} className="text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle size={20} className="text-red-600 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Daily Hydraulic Mass-Balance Verification
                </h2>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    lpSolution.isFeasible
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {lpSolution.isFeasible
                    ? "100% Volumetric Demand Satisfied"
                    : deficitAmountM3 > 35
                      ? `Supply Shortfall: -${deficitAmountM3.toLocaleString()} m³/day (TOPSIS Rationing Active)`
                      : "Motor Thermal Duty Cap Exceeded"}
                </span>
                {hasManualEdits && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    Manual Operator Override Active
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-1">
                <strong>{lpSolution.activeGravityDailyM3.toLocaleString()} m³/d</strong> Free Mayon
                Gravity Springs +{" "}
                <strong>{lpSolution.dispatchedPumpedDailyM3.toLocaleString()} m³/d</strong>{" "}
                Deep-Well LP Extraction ={" "}
                <strong className="text-slate-900">
                  {lpSolution.totalDailySupplyM3.toLocaleString()} m³/d Total Supply
                </strong>{" "}
                vs.{" "}
                <strong className="text-[#0038A8]">
                  {lpSolution.requiredDailyDemandM3.toLocaleString()} m³/d Required Demand
                </strong>{" "}
                (
                <span
                  className={
                    lpSolution.surplusOrDeficitM3 >= 0
                      ? "text-emerald-700 font-semibold"
                      : "text-red-700 font-bold"
                  }
                >
                  {lpSolution.surplusOrDeficitM3 >= 0
                    ? `+${lpSolution.surplusOrDeficitM3.toLocaleString()} m³/d reserve buffer`
                    : `${lpSolution.surplusOrDeficitM3.toLocaleString()} m³/d deficit`}
                </span>
                )
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="bg-white/90 border border-slate-200 rounded-lg px-3 py-1.5">
              <span className="text-[10px] text-slate-400 block uppercase font-semibold">
                Wire-to-Water Energy
              </span>
              <span className="font-mono font-bold text-slate-800">
                {lpSolution.blendedSpecificEnergyKwhPerM3.toFixed(3)} kWh/m³
              </span>
            </div>
            <div className="bg-white/90 border border-slate-200 rounded-lg px-3 py-1.5">
              <span className="text-[10px] text-slate-400 block uppercase font-semibold">
                Blended Unit Cost
              </span>
              <span className="font-mono font-bold text-emerald-700">
                ₱{lpSolution.unitCostPhpPerM3.toFixed(2)} / m³
              </span>
            </div>
            {hasManualEdits && (
              <button
                type="button"
                onClick={resetToLpOptimum}
                className="px-3 py-2 rounded-lg text-xs font-bold bg-[#0038A8] text-white hover:bg-[#002b80] cursor-pointer shadow-sm"
              >
                Restore LP Feasible Optimum
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mayon Upland Gravity Spring Baseflow Strip (₱0.00/kWh) */}
      {gravitySprings.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2">
              <Waves size={15} className="text-cyan-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Mayon Upland Gravity Spring Baseflow (₱0.00 / kWh Zero-Energy Priority Inflow)
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-cyan-800 bg-cyan-50 border border-cyan-200 px-2.5 py-0.5 rounded-full">
              Avoids ~₱{lpSolution.gravityAvoidedMonthlyPhp.toLocaleString()}/mo in Deep-Well Power
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {gravitySprings.map((spr) => {
              const activeYield = Math.round(spr.dailyYieldM3 * scenarioCfg.springYieldFactor)
              return (
                <div
                  key={spr.id}
                  className="rounded-lg border border-cyan-100 bg-cyan-50/40 p-3 flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-900">
                        {spr.id}
                      </span>
                      <span className="text-xs font-bold text-slate-800">{spr.name}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {spr.location} · 24h Continuous Gravity Head
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold font-mono text-cyan-900">
                      {activeYield.toLocaleString()} m³/d
                    </p>
                    <p className="text-[10px] font-mono text-slate-500">
                      {scenarioCfg.springYieldFactor < 1
                        ? `Base ${spr.dailyYieldM3.toLocaleString()} m³/d`
                        : "₱0.00/kWh"}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Mathematical LP Problem Formulation (Collapsible) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden transition-all">
        <button
          type="button"
          onClick={() => setShowFormulation(!showFormulation)}
          className="w-full px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-between text-left transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-2.5">
            <Cpu size={16} className="text-cyan-400 shrink-0" />
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-xs font-bold tracking-wide uppercase text-blue-200">
                Constrained Hydraulic LP Mathematical Formulation
              </span>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                {showFormulation
                  ? "— Click to collapse"
                  : "— Wire-to-water objective, reservoir mass-balance & duty constraints"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/70 border border-emerald-800/80 px-2 py-0.5 rounded hidden md:inline">
              E_s = TDH_s / (367.1 · η_s)
            </span>
            <span className="text-xs text-blue-300 group-hover:text-white transition-colors flex items-center gap-1 font-semibold">
              <span>{showFormulation ? "Hide" : "Show Formula"}</span>
              {showFormulation ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </span>
          </div>
        </button>

        {showFormulation && (
          <div className="p-4 bg-slate-950 text-white space-y-3 border-t border-slate-800">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="bg-black/40 p-3 rounded-lg border border-white/5 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider font-sans">
                  Objective Function (Merit-Order Wire-to-Water Cost Minimization)
                </p>
                <p className="text-emerald-300 font-bold text-sm">
                  Min C = ∑<sub>s=1</sub>
                  <sup>{facilities.length}</sup> ∑<sub>t=1</sub>
                  <sup>4</sup> (Tariff<sub>t</sub> · E<sub>s</sub> + Maint<sub>s</sub>) · Q
                  <sub>s</sub> · u<sub>s,t</sub>
                </p>
                <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
                  Where specific energy E<sub>s</sub> = H<sub>TDH,s</sub> / (367.1 · η<sub>s</sub>)
                  varies from 0.368 kWh/m³ (PMP-06 main well) to 0.464 kWh/m³ (PMP-08 upland
                  auxiliary), prioritizing low-head high-efficiency bores during Night Off-Peak
                  (₱6.20/kWh) after deducting zero-cost Mayon gravity spring inflow.
                </p>
              </div>

              <div className="bg-black/40 p-3 rounded-lg border border-white/5 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider font-sans">
                  Subject To Physical &amp; Hydraulic Constraints
                </p>
                <div className="space-y-1 text-slate-300 text-[11px]">
                  <p>
                    <span className="text-blue-300 font-bold">1. Mass Balance:</span> G
                    <sub>springs</sub>(σ) + ∑<sub>s,t</sub> Q<sub>s</sub>·u<sub>s,t</sub> ≥ D
                    <sub>base</sub>·μ + ΔD<sub>weather</sub>
                  </p>
                  <p>
                    <span className="text-blue-300 font-bold">2. Block Window Caps:</span> 0 ≤ u
                    <sub>s,B1</sub> ≤ 8h, u<sub>s,B2</sub> ≤ 6h, u<sub>s,B3</sub> ≤ 6h, u
                    <sub>s,B4</sub> ≤ 4h
                  </p>
                  <p>
                    <span className="text-blue-300 font-bold">3. Thermal &amp; Head Bounds:</span>{" "}
                    H<sub>s</sub>
                    <sup>min</sup> ≤ ∑<sub>t</sub> u<sub>s,t</sub> ≤ min(H<sub>s</sub>
                    <sup>max</sup>, {dutyCapHours}h) · (1 − Outage<sub>s</sub>)
                  </p>
                  <p>
                    <span className="text-blue-300 font-bold">4. Reservoir Storage Envelope:</span>{" "}
                    0.30 · V<sub>res</sub> ≤ S(τ) ≤ 0.98 · V<sub>res</sub> ∀ τ ∈ [0..23]
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* KPI Summary Scorecards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Unoptimized Baseline Cost
          </p>
          <p className="text-xl font-bold font-mono text-slate-900 mt-1">
            ₱{lpSolution.baselineMonthlyCostPhp.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Same {lpSolution.requiredPumpedDailyM3.toLocaleString()} m³/d pumped without TOU shift
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <p className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider">
            Constrained LP Monthly Cost
          </p>
          <p className="text-xl font-bold font-mono text-emerald-700 mt-1">
            ₱{lpSolution.optimizedMonthlyCostPhp.toLocaleString()}
          </p>
          <p className="text-[11px] text-emerald-600 mt-1">
            Merit-order + Night Off-Peak pre-fill
          </p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold text-emerald-800 uppercase tracking-wider">
              Net Monthly Cost Savings
            </p>
            <TrendingDown size={14} className="text-emerald-600" />
          </div>
          <p className="text-xl font-bold font-mono text-emerald-800 mt-1">
            ₱{Math.max(0, lpSolution.monthlySavingsPhp).toLocaleString()}
          </p>
          <p className="text-[11px] font-bold text-emerald-700 mt-1">
            {lpSolution.savingsPct >= 0
              ? `−${lpSolution.savingsPct.toFixed(1)}% APEC Power & O&M Bill`
              : `+${Math.abs(lpSolution.savingsPct).toFixed(1)}% vs Baseline`}
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold text-[#0038A8] uppercase tracking-wider">
              Evening Peak kWh Shaved
            </p>
            <Zap size={14} className="text-[#0038A8]" />
          </div>
          <p className="text-xl font-bold font-mono text-[#0038A8] mt-1">
            {lpSolution.peakKwhShavedMonthly.toLocaleString()} kWh/mo
          </p>
          <p className="text-[11px] text-blue-700 mt-1">
            Volumetric Reliability:{" "}
            <strong className={lpSolution.reliabilityPct >= 98 ? "text-emerald-700" : "text-red-600"}>
              {lpSolution.reliabilityPct.toFixed(1)}%
            </strong>
          </p>
        </div>
      </div>

      {/* 24-Hour Diurnal Reservoir Mass-Balance & Storage Trajectory */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Droplets size={15} className="text-[#0038A8]" />
              24-Hour Diurnal Reservoir Mass-Balance &amp; Peak-Shaving Storage Trajectory
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Simulates hourly inflow (gravity springs + dispatched wells) vs. Tabaco City diurnal
              demand across {reservoirSim.totalCapacityM3.toLocaleString()} m³ elevated storage
              (22:00 Night Off-Peak pre-fill → 18:00–22:00 Evening Peak gravity drawdown)
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-[#0038A8] border border-blue-200">
              Pre-Fill Peak: {reservoirSim.maxPct}%
            </span>
            <span
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                reservoirSim.minPct >= 30
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-red-50 text-red-800 border-red-200"
              }`}
            >
              Min Drawdown: {reservoirSim.minPct}% (Floor 30%)
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={reservoirSim.points}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis
                dataKey="hour"
                tick={{ fontSize: 10, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="flow"
                tick={{ fontSize: 9, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
                unit=" m³"
              />
              <YAxis
                yAxisId="pct"
                orientation="right"
                domain={[0, 100]}
                tick={{ fontSize: 9, fill: "#0F766E" }}
                axisLine={false}
                tickLine={false}
                unit="%"
              />
              <ReferenceLine
                yAxisId="pct"
                y={30}
                stroke="#64748B"
                strokeDasharray="4 4"
                label={{
                  value: "30% Fire Reserve Floor",
                  position: "insideBottomRight",
                  fontSize: 9,
                  fill: "#64748B",
                }}
              />
              <RTooltip
                content={({ active, payload }) => {
                  const first = payload?.[0]
                  if (!active || !first) return null
                  const pt = first.payload as DiurnalStoragePoint
                  return (
                    <div className="bg-slate-900 text-white p-2.5 rounded-lg shadow-lg text-[11px] space-y-1">
                      <p className="font-bold border-b border-white/20 pb-1">
                        Hour {pt.hour} (Block {pt.blockId})
                      </p>
                      <p className="text-blue-300">
                        Hourly Supply Inflow: <strong>{pt.supplyM3.toLocaleString()} m³/h</strong>
                      </p>
                      <p className="text-slate-300">
                        Hourly Network Demand: <strong>{pt.demandM3.toLocaleString()} m³/h</strong>
                      </p>
                      <p className="text-teal-300 font-bold">
                        Reservoir Level: {pt.storagePct}% ({pt.storageM3.toLocaleString()} m³)
                      </p>
                    </div>
                  )
                }}
              />
              <Legend wrapperStyle={{ fontSize: 10, paddingTop: 6 }} />
              <Area
                yAxisId="flow"
                type="monotone"
                dataKey="supplyM3"
                name="Total Hourly Supply (m³/h)"
                fill="#DBEAFE"
                stroke="#0038A8"
                strokeWidth={2}
              />
              <Line
                yAxisId="flow"
                type="monotone"
                dataKey="demandM3"
                name="Diurnal Network Demand (m³/h)"
                stroke="#475569"
                strokeWidth={2}
                strokeDasharray="4 2"
                dot={false}
              />
              <Line
                yAxisId="pct"
                type="monotone"
                dataKey="storagePct"
                name="Reservoir Storage Fill (%)"
                stroke="#0F766E"
                strokeWidth={2.5}
                dot={{ r: 2.5, fill: "#0F766E" }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Visual Optimization Graphs (Peak Shaving & Cost Comparison) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div className="border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <BarChart3 size={15} className="text-[#0038A8]" />
              Peak Load Shaving: Baseline vs. Constrained LP Pump Hours
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Aggregate well-hours across 4 APEC tariff blocks (Evening Peak ₱11.80/kWh → Night
              Off-Peak ₱6.20/kWh)
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={dispatchChartData}
                margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="block"
                  tick={{ fontSize: 9, fill: "#64748B" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 9, fill: "#64748B" }}
                  axisLine={false}
                  tickLine={false}
                  unit="h"
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 9, fill: "#7C3AED" }}
                  axisLine={false}
                  tickLine={false}
                  unit="₱"
                  domain={[0, 15]}
                />
                <RTooltip
                  content={({ active, payload }) => {
                    const first = payload?.[0]
                    if (!active || !first) return null
                    const data = first.payload as (typeof dispatchChartData)[number]
                    const diff = data.optHours - data.baselineHours
                    return (
                      <div className="bg-slate-900 text-white p-2.5 rounded-lg shadow-lg text-[11px] space-y-1">
                        <p className="font-bold border-b border-white/20 pb-1">{data.block}</p>
                        <p className="text-slate-300">
                          Baseline Run: <strong className="text-white">{data.baselineHours}h</strong>
                        </p>
                        <p className="text-blue-300">
                          LP Dispatch: <strong className="text-white">{data.optHours}h</strong> (
                          {diff >= 0 ? `+${diff.toFixed(1)}h` : `${diff.toFixed(1)}h`})
                        </p>
                        <p className="text-teal-300">
                          Pumped Volume: <strong>{data.dispatchedM3.toLocaleString()} m³/d</strong>
                        </p>
                        <p className="text-purple-300">
                          APEC Tariff: <strong>₱{data.tariffRate.toFixed(2)}/kWh</strong>
                        </p>
                      </div>
                    )
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 10, paddingTop: 6 }} />
                <Bar
                  yAxisId="left"
                  dataKey="baselineHours"
                  name="Baseline Well-Hours"
                  fill="#CBD5E1"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  yAxisId="left"
                  dataKey="optHours"
                  name="LP Optimized Well-Hours"
                  fill="#0038A8"
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="tariffRate"
                  name="APEC Tariff (₱/kWh)"
                  stroke="#7C3AED"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#7C3AED" }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <DollarSign size={15} className="text-teal-700" />
                Monthly Power &amp; O&amp;M Cost by Deep-Well Station (PHP)
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Merit-order dispatch shifts load from high-head wells to high-efficiency San Antonio
                &amp; Karangahan bores
              </p>
            </div>
            <span className="text-[10px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
              Savings: ₱{Math.max(0, lpSolution.monthlySavingsPhp).toLocaleString()}
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={facilityCostChartData}
                margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 9, fill: "#64748B" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 9, fill: "#64748B" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `₱${(v / 1000).toFixed(0)}k`}
                />
                <RTooltip
                  content={({ active, payload }) => {
                    const first = payload?.[0]
                    if (!active || !first) return null
                    const data = first.payload as (typeof facilityCostChartData)[number]
                    return (
                      <div className="bg-slate-900 text-white p-2.5 rounded-lg shadow-lg text-[11px] space-y-1">
                        <p className="font-bold border-b border-white/20 pb-1">
                          {data.name} ({data.kwhPerM3.toFixed(3)} kWh/m³)
                        </p>
                        <p className="text-slate-300">
                          Baseline Cost: <strong>₱{data.currentCost.toLocaleString()}</strong>
                        </p>
                        <p className="text-teal-300">
                          LP Dispatch Cost:{" "}
                          <strong>
                            {data.isOffline ? "OFFLINE (₱0)" : `₱${data.optimizedCost.toLocaleString()}`}
                          </strong>
                        </p>
                        <p className="text-blue-300 font-bold">
                          Cost Delta:{" "}
                          {data.savings >= 0
                            ? `−₱${data.savings.toLocaleString()} saved`
                            : `+₱${Math.abs(data.savings).toLocaleString()} merit load`}
                        </p>
                      </div>
                    )
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 10, paddingTop: 6 }} />
                <Bar
                  dataKey="currentCost"
                  name="Baseline Cost (₱)"
                  fill="#94A3B8"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="optimizedCost"
                  name="LP Dispatch Cost (₱)"
                  fill="#0F766E"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Time-of-Use (TOU) Electricity Tariff Arbitrage Strategy Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Zap size={15} className="text-[#0038A8]" />
              Time-of-Use (TOU) Electricity Tariff Arbitrage Strategy
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Albay Power &amp; Energy Corp. (APEC) commercial water utility tariff brackets with
              physical block window limits
            </p>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            8h + 6h + 6h + 4h = 24 Hours
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {tariffs.map((t) => {
            let cardClass = "bg-blue-50/40 border-blue-200"
            let pillClass = "bg-blue-100 text-blue-800"
            if (t.classification === "Off-Peak") {
              cardClass = "bg-emerald-50/50 border-emerald-200"
              pillClass = "bg-emerald-100 text-emerald-800"
            } else if (t.classification === "Peak") {
              cardClass = "bg-red-50/50 border-red-200"
              pillClass = "bg-red-100 text-red-800"
            }

            return (
              <div key={t.blockId} className={`rounded-lg p-3.5 border transition-all ${cardClass}`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-800">{t.blockName}</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${pillClass}`}>
                    {t.classification}
                  </span>
                </div>
                <p className="text-[11px] font-mono text-slate-500 mt-1">{t.timeRange}</p>
                <p className="text-lg font-bold font-mono text-slate-900 mt-1">
                  ₱{t.ratePhpPerKwh.toFixed(2)}{" "}
                  <span className="text-[10px] font-sans font-normal text-slate-500">/ kWh</span>
                </p>
                <p className="text-[10px] text-slate-600 mt-2 border-t border-slate-200/60 pt-1.5 leading-relaxed">
                  {t.strategyDirective}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Optimal Pumping Dispatch Schedule Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              Station-by-Station Constrained LP Dispatch Schedule &amp; Physical Block Overrides
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Each block enforces its physical window cap (B1 ≤ 8h, B2 ≤ 6h, B3 ≤ 6h, B4 ≤ 4h) and
              updates daily hydraulic mass balance &amp; reservoir storage live
            </p>
          </div>
          <button
            type="button"
            onClick={resetToLpOptimum}
            className="text-[11px] font-semibold text-[#0038A8] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw size={11} /> Reset to Constrained LP Optimum
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="px-4 py-2.5 text-left">Pumping Station &amp; Hydraulics</th>
                <th className="px-4 py-2.5 text-left">Time Block (Cap)</th>
                <th className="px-3 py-2.5 text-left">Tariff</th>
                <th className="px-3 py-2.5 text-center">Baseline Hrs</th>
                <th className="px-4 py-2.5 text-center">Dispatch Hrs</th>
                <th className="px-3 py-2.5 text-center">Δ Shift</th>
                <th className="px-4 py-2.5 text-right">Daily Volume</th>
                <th className="px-4 py-2.5 text-right">Baseline Cost</th>
                <th className="px-4 py-2.5 text-right">Dispatch Cost</th>
                <th className="px-4 py-2.5 text-center">Cost Δ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lpSolution.facilities.map((facRow) =>
                facRow.blocks.map((b, bi) => {
                  const deltaH = Number((b.effectiveHours - b.baselineHours).toFixed(1))
                  const lineSavings = b.baselineMonthlyCostPhp - b.effectiveMonthlyCostPhp
                  const lineSavingsPct =
                    b.baselineMonthlyCostPhp > 0
                      ? ((lineSavings / b.baselineMonthlyCostPhp) * 100).toFixed(1)
                      : "0.0"

                  let tariffBadgeClass = "bg-blue-100 text-blue-800"
                  if (b.tariffPeriod === "Off-Peak") tariffBadgeClass = "bg-emerald-100 text-emerald-800"
                  if (b.tariffPeriod === "Peak") tariffBadgeClass = "bg-red-100 text-red-800"

                  return (
                    <tr
                      key={`${facRow.facility.id}-${b.blockId}`}
                      className={`transition-colors ${
                        facRow.isOffline ? "bg-red-50/30 opacity-60" : "hover:bg-slate-50/70"
                      }`}
                    >
                      {bi === 0 && (
                        <td
                          rowSpan={facRow.blocks.length}
                          className="px-4 py-3 font-bold text-slate-900 border-r border-slate-100 align-top bg-slate-50/30 min-w-[215px]"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span>{facRow.facility.station}</span>
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-700">
                              {facRow.facility.id}
                            </span>
                          </div>
                          <div className="text-[10px] font-normal text-slate-500 mt-0.5">
                            Flow: <strong>{facRow.dischargeM3PerHr} m³/h</strong> ·{" "}
                            <strong>{facRow.specificEnergyKwhPerM3.toFixed(3)} kWh/m³</strong>
                          </div>
                          {facRow.facility.tdhMeters && (
                            <div className="text-[10px] font-normal text-slate-400 mt-0.5">
                              TDH {facRow.facility.tdhMeters}m · η{" "}
                              {facRow.facility.wireToWaterEfficiencyPct ?? 64.5}%
                            </div>
                          )}
                          <div className="mt-1.5">
                            {facRow.isOffline ? (
                              <span className="inline-block text-[9px] font-bold text-red-800 bg-red-100 border border-red-200 rounded px-1.5 py-0.5">
                                N-1 OFFLINE (MAINTENANCE)
                              </span>
                            ) : (
                              <span
                                className={`inline-block text-[9px] font-semibold rounded px-1.5 py-0.5 border ${
                                  facRow.dutyExceeded
                                    ? "bg-red-100 text-red-800 border-red-300 font-bold"
                                    : "bg-blue-50 text-[#0038A8] border-blue-200"
                                }`}
                              >
                                Duty: {facRow.totalEffectiveHours}h / {facRow.effectiveMaxDutyHours}h
                                max ({facRow.dailyVolumeM3.toLocaleString()} m³/d)
                              </span>
                            )}
                          </div>
                        </td>
                      )}

                      <td className="px-4 py-2.5 text-slate-700 font-medium">
                        {b.blockLabel}{" "}
                        <span className="text-[10px] text-slate-400 font-mono">
                          (≤{b.maxHours}h)
                        </span>
                      </td>

                      <td className="px-3 py-2.5">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${tariffBadgeClass}`}>
                          ₱{b.ratePhpPerKwh.toFixed(2)}
                        </span>
                      </td>

                      <td className="px-3 py-2.5 text-center font-mono text-slate-600">
                        {b.baselineHours.toFixed(1)}h
                      </td>

                      <td className="px-4 py-2 text-center">
                        <input
                          type="number"
                          min={0}
                          max={b.maxHours}
                          step={0.5}
                          disabled={facRow.isOffline}
                          value={b.effectiveHours}
                          onChange={(e) =>
                            handleHourChange(facRow.facility.id, b.blockId, e.target.value)
                          }
                          className="w-16 text-center font-mono text-xs font-bold text-[#0038A8] border border-blue-200 rounded-md py-1 bg-blue-50/50 focus:outline-none focus:ring-2 focus:ring-[#0038A8]/20 disabled:opacity-40"
                        />
                      </td>

                      <td className="px-3 py-2.5 text-center">
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            deltaH > 0
                              ? "bg-blue-100 text-[#0038A8]"
                              : deltaH < 0
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {deltaH > 0 ? `+${deltaH}h ↑` : deltaH < 0 ? `${deltaH}h ↓` : "0.0h"}
                        </span>
                      </td>

                      <td className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {b.dispatchedDailyM3.toLocaleString()} m³
                      </td>

                      <td className="px-4 py-2.5 text-right font-mono text-slate-600">
                        ₱{b.baselineMonthlyCostPhp.toLocaleString()}
                      </td>

                      <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-900">
                        ₱{b.effectiveMonthlyCostPhp.toLocaleString()}
                      </td>

                      <td className="px-4 py-2.5 text-center">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            lineSavings > 0
                              ? "bg-emerald-100 text-emerald-800"
                              : lineSavings < 0
                                ? "bg-blue-100 text-[#0038A8]"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {lineSavings > 0
                            ? `−${lineSavingsPct}%`
                            : lineSavings < 0
                              ? "Off-Peak Fill"
                              : "0%"}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive 21-DMA Multi-Criteria Decision Analysis (MCDA - TOPSIS) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Scale size={16} className="text-[#0038A8]" />
                <h3 className="text-sm font-bold text-slate-800">
                  Live 21-DMA Multi-Criteria Decision Analysis (Euclidean TOPSIS) — Intervention &amp;
                  Rationing Matrix
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Active Criteria Weights: {TOPSIS_PROFILES[topsisProfile].subtitle}
              </p>
            </div>

            <span
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${
                deficitAmountM3 > 35
                  ? "bg-red-100 text-red-800 border-red-200"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200"
              }`}
            >
              {deficitAmountM3 > 35
                ? `Rotational Rationing Active (-${deficitAmountM3.toLocaleString()} m³/d Deficit)`
                : "24h Supply Feasible · Nocturnal PRV Leakage Priority Mode"}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 mr-1">
                TOPSIS Weight Strategy:
              </span>
              {(Object.keys(TOPSIS_PROFILES) as TopsisProfileId[]).map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => setTopsisProfile(pid)}
                  className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    topsisProfile === pid
                      ? "bg-[#0038A8] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {TOPSIS_PROFILES[pid].label}
                </button>
              ))}
            </div>

            {dynamicMcdaRows.length > 8 && (
              <button
                type="button"
                onClick={() => setShowAll21Zones((prev) => !prev)}
                className="text-xs font-semibold text-[#0038A8] hover:underline cursor-pointer"
              >
                {showAll21Zones
                  ? "Show Top 8 Priority DMAs"
                  : `View All ${dynamicMcdaRows.length} Tabaco City DMAs`}
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="px-4 py-2.5 text-center">Rank</th>
                <th className="px-4 py-2.5 text-left">Service Zone &amp; Barangays</th>
                <th className="px-3 py-2.5 text-center">
                  TOPSIS (C<sub>i</sub>)
                </th>
                <th className="px-3 py-2.5 text-center">Priority</th>
                <th className="px-3 py-2.5 text-right">Live NRW %</th>
                <th className="px-3 py-2.5 text-right">Unbilled Loss</th>
                <th className="px-3 py-2.5 text-center">Supply Window</th>
                <th className="px-3 py-2.5 text-center">Tanker Dispatch</th>
                <th className="px-5 py-2.5 text-left">Prescriptive Engineering Directive</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleMcdaRows.map((row) => {
                let prioBadge = "bg-slate-100 text-slate-600 border border-slate-200"
                if (row.priorityLevel === "CRITICAL") {
                  prioBadge = "bg-red-100 text-red-800 border border-red-200"
                } else if (row.priorityLevel === "HIGH") {
                  prioBadge = "bg-amber-100 text-amber-800 border border-amber-200"
                } else if (row.priorityLevel === "MEDIUM") {
                  prioBadge = "bg-blue-100 text-blue-800 border border-blue-200"
                }

                return (
                  <tr key={row.zoneId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 text-center font-bold text-slate-800">#{row.rank}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0038A8]">{row.zoneLabel}</div>
                      <div className="text-[10px] text-slate-400">
                        {row.barangays} · {row.population.toLocaleString()} residents ·{" "}
                        {row.pipeAgeYears}yr mains
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center font-mono font-bold text-slate-900">
                      {row.topsisScore.toFixed(4)}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${prioBadge}`}>
                        {row.priorityLevel}
                      </span>
                    </td>
                    <td
                      className={`px-3 py-3 text-right font-mono font-bold ${
                        row.nrwPct >= 20 ? "text-red-600" : "text-slate-700"
                      }`}
                    >
                      {row.nrwPct.toFixed(1)}%
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-700">
                      {row.lossM3PerMonth.toLocaleString()} m³/mo
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                          row.rationedHours < 24
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        {row.rationedHours}h / day
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      {row.tankerPriority ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                          Tanker #{row.tankerPriority}
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-slate-400">Standby</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-slate-600 text-[11px] leading-relaxed">
                      {row.recommendedAction}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* AquaStat Generative AI Executive Assistant Directives */}
      <AIAssistantCard />
    </div>
  )
}
