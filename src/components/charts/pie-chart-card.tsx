"use client"

import { useMemo } from "react"
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { ChartSlice } from "./types"

const DEFAULT_PALETTE = [
  "#2563eb",
  "#f97316",
  "#14b8a6",
  "#a855f7",
  "#ec4899",
  "#84cc16",
  "#0ea5e9",
]

interface PieChartCardProps {
  title: string
  description?: string
  data: ChartSlice[]
  maxSlices?: number
  othersLabel?: string
  innerRadius?: number
  outerRadius?: number
  height?: number
  emptyText?: string
}

export function PieChartCard({
  title,
  description,
  data,
  maxSlices,
  othersLabel = "Altri",
  innerRadius = 48,
  outerRadius = 84,
  height = 288,
  emptyText = "Nessun dato nel periodo selezionato",
}: PieChartCardProps) {
  const { slices, total } = useMemo(() => {
    const sorted = [...data].sort((a, b) => b.value - a.value)
    const normalized =
      maxSlices && sorted.length > maxSlices
        ? [
            ...sorted.slice(0, maxSlices),
            {
              name: othersLabel,
              value: sorted
                .slice(maxSlices)
                .reduce((sum, item) => sum + item.value, 0),
              color: "#9ca3af",
            },
          ]
        : sorted

    const sum = normalized.reduce((acc, item) => acc + item.value, 0)
    return { slices: normalized, total: sum }
  }, [data, maxSlices, othersLabel])

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div
            className="flex items-center justify-center text-sm text-muted-foreground"
            style={{ height: height - 32 }}
          >
            {emptyText}
          </div>
        ) : (
          <div style={{ height }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={innerRadius}
                  outerRadius={outerRadius}
                  paddingAngle={2}
                  label={({ percent }) =>
                    `${Math.round((percent ?? 0) * 100)}%`
                  }
                  labelLine={false}
                >
                  {slices.map((d, i) => (
                    <Cell
                      key={d.name}
                      fill={d.color ?? DEFAULT_PALETTE[i % DEFAULT_PALETTE.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [
                    `${value} (${((value / total) * 100).toFixed(1)}%)`,
                    name,
                  ]}
                />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  wrapperStyle={{ fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}