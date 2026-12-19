"use client"

import type { ReactNode } from "react"
import { ChevronRight } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PieChartCard } from "./pie-chart-card"
import type { ChartSlice } from "./types"

export interface TrendRow {
  label: string
  dot: string // classe Tailwind bg-*
  value: string
  hint?: string
  onClick: () => void
}

interface TrendCardProps {
  title: string
  description: string
  slices: ChartSlice[]
  emptyText?: string
  summary: string
  rows: TrendRow[]
  innerRadius?: number
  outerRadius?: number
  chartHeight?: number
}

/** Card con donut riutilizzabile, riepilogo e righe cliccabili. */
export function TrendCard({
  title,
  description,
  slices,
  emptyText = "Nessun dato nel periodo",
  summary,
  rows,
  innerRadius = 62,
  outerRadius = 84,
  chartHeight = 210,
}: TrendCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <p className="text-sm text-muted-foreground">{description}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="mx-auto w-full max-w-xs">
          <PieChartCard
            title=""
            data={slices}
            innerRadius={innerRadius}
            outerRadius={outerRadius}
            height={chartHeight}
            emptyText={emptyText}
          />
        </div>
        <p className="text-center text-sm text-muted-foreground">{summary}</p>
        <div className="space-y-2">
          {rows.map((row) => (
            <button
              key={row.label}
              type="button"
              onClick={row.onClick}
              className="group flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${row.dot}`}
                />
                <span className="font-medium">{row.label}</span>
                {row.hint && (
                  <span className="truncate text-xs text-muted-foreground">
                    {row.hint}
                  </span>
                )}
              </span>
              <span className="flex shrink-0 items-center gap-1 font-semibold">
                {row.value}
                <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}