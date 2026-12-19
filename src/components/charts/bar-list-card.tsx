"use client"

import type { ElementType } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { ChartSlice } from "./types"

interface BarListCardProps {
  title: string
  description?: string
  items: ChartSlice[]
  total?: number
  icon?: ElementType
  emptyText?: string
  defaultColor?: string
  showPercent?: boolean
}

export function BarListCard({
  title,
  description,
  items,
  total,
  icon: Icon,
  emptyText = "Nessun dato disponibile",
  defaultColor = "hsl(var(--primary))",
  showPercent = true,
}: BarListCardProps) {
  const computedTotal =
    total ?? items.reduce((acc, item) => acc + item.value, 0)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          {description && (
            <CardDescription className="text-xs">{description}</CardDescription>
          )}
        </div>
        {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
      </CardHeader>
      <CardContent className="space-y-2.5">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          items.map((item) => {
            const percent =
              computedTotal > 0
                ? Math.round((item.value / computedTotal) * 100)
                : 0
            return (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate pr-2 font-medium text-foreground">
                    {item.name}
                  </span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {showPercent ? `${item.value} (${percent}%)` : item.value}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${percent}%`,
                      backgroundColor: item.color ?? defaultColor,
                    }}
                  />
                </div>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}