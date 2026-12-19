"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

export interface MonthBucket {
  key: number // anno * 12 + mese
  date: string // primo giorno del mese (ISO)
  completed: number
  toComplete: number
  total: number
}

interface MonthlyBarsCardProps {
  data: MonthBucket[]
  periodLabel: string
  title?: string
  descriptionPrefix?: string
  emptyText?: string
  primaryLabel?: string
  secondaryLabel?: string
  primaryColor?: string
  secondaryColor?: string
  locale?: string
}

/** Barre impilate: conteggio mensile diviso in due serie (es. completate + da completare). */
export function MonthlyBarsCard({
  data,
  periodLabel,
  title = "Pratiche per mese",
  descriptionPrefix = "Pratiche create ogni mese",
  emptyText = "Nessuna pratica nel periodo selezionato.",
  primaryLabel = "Completate",
  secondaryLabel = "Da completare",
  primaryColor = "#10b981",
  secondaryColor = "#fbbf24",
  locale = "it-IT",
}: MonthlyBarsCardProps) {
  const total = data.reduce((acc, m) => acc + m.total, 0)
  const long = data.length > 12

  const chartConfig = {
    completed: { label: primaryLabel, color: primaryColor },
    toComplete: { label: secondaryLabel, color: secondaryColor },
  } satisfies ChartConfig

  const shortFmt = new Intl.DateTimeFormat(locale, { month: "short" })
  const longFmt = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  })

  const chartData = data.map((m) => {
    const d = new Date(m.date)
    return {
      label: long
        ? `${shortFmt.format(d)} ${String(d.getFullYear()).slice(2)}`
        : shortFmt.format(d),
      fullLabel: longFmt.format(d),
      completed: m.completed,
      toComplete: m.toComplete,
    }
  })

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {descriptionPrefix} ({periodLabel}) · {total} in totale
        </p>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {emptyText}
          </p>
        ) : (
          <ChartContainer config={chartConfig} className="h-64 w-full">
            <BarChart accessibilityLayer data={chartData}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={12}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                width={28}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullLabel ?? ""
                    }
                  />
                }
              />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar
                dataKey="completed"
                stackId="a"
                fill="var(--color-completed)"
                maxBarSize={32}
              />
              <Bar
                dataKey="toComplete"
                stackId="a"
                fill="var(--color-toComplete)"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
              />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}