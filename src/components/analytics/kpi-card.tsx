import type { LucideIcon } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

type Tone = "primary" | "success" | "warning" | "violet"

const TONE_CLASSES: Record<Tone, string> = {
  primary: "bg-primary/12 text-primary",
  success: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  warning: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
  violet: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
}

interface KpiCardProps {
  title: string
  value: string
  delta: string
  deltaPositive?: boolean
  icon: LucideIcon
  tone?: Tone
}

export function KpiCard({
  title,
  value,
  delta,
  deltaPositive = true,
  icon: Icon,
  tone = "primary",
}: KpiCardProps) {
  return (
    <Card className="border-border/80 shadow-[0_1px_2px_0_rgb(15_23_42/0.04)]">
      <CardContent className="flex items-start justify-between gap-4 p-5">
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {title}
          </p>
          <p className="text-2xl font-bold tracking-tight tabular-nums">{value}</p>
          <div className="flex items-center gap-2">
            <Badge
              variant="secondary"
              className={cn(
                "rounded-md px-1.5 py-0.5 text-[11px] font-medium",
                deltaPositive
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "bg-rose-500/10 text-rose-700 dark:text-rose-400",
              )}
            >
              {delta}
            </Badge>
            <span className="text-xs text-muted-foreground">vs mese scorso</span>
          </div>
        </div>

        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
            TONE_CLASSES[tone],
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  )
}