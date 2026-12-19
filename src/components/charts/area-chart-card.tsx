"use client"

import { useMemo } from "react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { ChartPeriodRange, ChartSeriesConfig } from "./types"

const DEFAULT_PALETTE = [
  "#2563eb",
  "#f97316",
  "#14b8a6",
  "#a855f7",
  "#ec4899",
  "#84cc16",
  "#0ea5e9",
]

export interface AreaChartDatum {
  date: string
  [seriesKey: string]: string | number
}

interface AreaChartCardProps {
  title: string
  description?: string
  data: AreaChartDatum[]
  series: ChartSeriesConfig[]
  range?: ChartPeriodRange
  stacked?: boolean
  height?: number
  emptyText?: string
  valueFormatter?: (value: number, seriesLabel: string) => string
  bucketMode?: "auto" | "day" | "month"
}

function parseDateSafe(raw: string): Date | null {
  if (/^\d{4}-\d{2}$/.test(raw)) {
    const [y, m] = raw.split("-").map(Number)
    return new Date(y, m - 1, 1)
  }
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00` : raw
  const d = new Date(normalized)
  return isNaN(d.getTime()) ? null : d
}

function toDayKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function toMonthKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  return `${y}-${m}`
}

export function AreaChartCard({
  title,
  description,
  data,
  series,
  range,
  stacked = true,
  height = 280,
  emptyText = "Nessun dato nel periodo selezionato",
  valueFormatter,
  bucketMode = "auto",
}: AreaChartCardProps) {
  const { rows, isMonthly, resolvedSeries } = useMemo(() => {
    const seriesKeys = series.map((s) => s.key)
    const seriesMap = new Map(series.map((s) => [s.key, s]))

    const parsedItems = data
      .map((item) => {
        const d = parseDateSafe(item.date)
        return d ? { dateObj: d, item } : null
      })
      .filter((x): x is { dateObj: Date; item: AreaChartDatum } => x !== null)
      .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())

    const fromObj = range?.fromDate ? parseDateSafe(range.fromDate) : null
    const toObj = range?.toDate ? parseDateSafe(range.toDate) : null

    const start =
      fromObj ?? (parsedItems.length > 0 ? parsedItems[0].dateObj : null)
    const end =
      toObj ??
      (parsedItems.length > 0
        ? parsedItems[parsedItems.length - 1].dateObj
        : null)

    let monthly = bucketMode === "month"
    if (bucketMode === "auto" && start && end) {
      const diffDays = Math.ceil(
        (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
      )
      monthly = diffDays > 95
    }

    const extraKeys = new Set<string>()
    const buckets = new Map<string, Record<string, number>>()

    if (start && end && start <= end) {
      const cursor = new Date(start)
      if (monthly) {
        cursor.setDate(1)
        const endMonth = new Date(end.getFullYear(), end.getMonth(), 1)
        while (cursor <= endMonth) {
          buckets.set(toMonthKey(cursor), {})
          cursor.setMonth(cursor.getMonth() + 1)
        }
      } else {
        while (cursor <= end) {
          buckets.set(toDayKey(cursor), {})
          cursor.setDate(cursor.getDate() + 1)
        }
      }
    }

    for (const { dateObj, item } of parsedItems) {
      if (start && dateObj < start) continue
      if (end && dateObj > end) continue

      const key = monthly ? toMonthKey(dateObj) : toDayKey(dateObj)
      const current = buckets.get(key) ?? {}

      for (const [k, v] of Object.entries(item)) {
        if (k === "date") continue
        const num = typeof v === "number" ? v : Number(v)
        if (!Number.isFinite(num)) continue
        if (!seriesMap.has(k)) extraKeys.add(k)
        current[k] = (current[k] ?? 0) + num
      }
      buckets.set(key, current)
    }

    const allSeries: ChartSeriesConfig[] = [
      ...series.map((s, idx) => ({
        ...s,
        color: s.color ?? DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length],
      })),
      ...Array.from(extraKeys).map((k, idx) => ({
        key: k,
        label: k,
        color:
          DEFAULT_PALETTE[(series.length + idx) % DEFAULT_PALETTE.length],
      })),
    ]

    const allKeys = Array.from(new Set([...seriesKeys, ...extraKeys]))
    const builtRows: AreaChartDatum[] = Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, counts]) => {
        const row: AreaChartDatum = { date }
        for (const k of allKeys) {
          row[k] = counts[k] ?? 0
        }
        return row
      })

    return {
      rows: builtRows,
      isMonthly: monthly,
      resolvedSeries: allSeries,
    }
  }, [data, series, range?.fromDate, range?.toDate, bucketMode])

  const formatAxisDate = (value: string) => {
    const d = parseDateSafe(value)
    if (!d) return value
    return isMonthly
      ? d.toLocaleDateString("it-IT", { month: "short", year: "2-digit" })
      : d.toLocaleDateString("it-IT", { day: "2-digit", month: "short" })
  }

  const labelMap = useMemo(
    () => new Map(resolvedSeries.map((s) => [s.key, s.label])),
    [resolvedSeries]
  )

  const composedDescription = useMemo(() => {
    const modeHint = isMonthly ? "per mese" : "per giorno"
    if (range?.label) return `${range.label} · raggruppato ${modeHint}`
    return description
  }, [description, isMonthly, range?.label])

  return (
    <Card>
      <CardHeader className="border-b pb-4">
        <CardTitle>{title}</CardTitle>
        {composedDescription && (
          <CardDescription>{composedDescription}</CardDescription>
        )}
      </CardHeader>
      <CardContent className="pt-6">
        {rows.length === 0 ? (
          <div
            className="flex items-center justify-center text-sm text-muted-foreground"
            style={{ height }}
          >
            {emptyText}
          </div>
        ) : (
          <div style={{ height }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={rows}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  {resolvedSeries.map((s, idx) => {
                    const color =
                      s.color ?? DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]
                    const safeId = `area-grad-${s.key.replace(/[^a-zA-Z0-9_-]/g, "_")}`
                    return (
                      <linearGradient
                        key={s.key}
                        id={safeId}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor={color}
                          stopOpacity={0.65}
                        />
                        <stop
                          offset="95%"
                          stopColor={color}
                          stopOpacity={0.05}
                        />
                      </linearGradient>
                    )
                  })}
                </defs>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="3 3"
                  className="stroke-muted"
                />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={24}
                  tickFormatter={formatAxisDate}
                  className="text-xs"
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  className="text-xs"
                />
                <Tooltip
                  labelFormatter={(label) => formatAxisDate(String(label))}
                  formatter={(value: number, name: string) => {
                    const label = labelMap.get(name) ?? name
                    return [
                      valueFormatter ? valueFormatter(value, label) : value,
                      label,
                    ]
                  }}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid hsl(var(--border))",
                    backgroundColor: "hsl(var(--popover))",
                    color: "hsl(var(--popover-foreground))",
                    fontSize: 12,
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  formatter={(value: string) => labelMap.get(value) ?? value}
                  wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                />
                {resolvedSeries.map((s, idx) => {
                  const color =
                    s.color ?? DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]
                  const safeId = `area-grad-${s.key.replace(/[^a-zA-Z0-9_-]/g, "_")}`
                  return (
                    <Area
                      key={s.key}
                      type="natural"
                      dataKey={s.key}
                      stackId={stacked ? "series" : undefined}
                      stroke={color}
                      fill={`url(#${safeId})`}
                      strokeWidth={2}
                    />
                  )
                })}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}