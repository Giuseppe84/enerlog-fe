"use client"

import { useMemo } from "react"
import {
  EVENT_SEVERITY_LABELS,
  EVENT_SEVERITY_VALUES,

  type EventFilters,
  type EventItem,
  type EventSeverity,

} from "@/types/event"
import type { Practice } from "@/types/practices"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Calendar, Clock, Filter, Plus, Search, X } from "lucide-react"

interface PracticeTimelineProps {
  practice?: Practice
  events: EventItem[]
  loading?: boolean
  filters?: EventFilters
  onFiltersChange?: (next: EventFilters) => void
  onAdded?: () => void
  onOpenCreateEvent?: () => void
}

const SEVERITY_BADGE_CLASSES: Record<EventSeverity, string> = {
  INFO: "bg-slate-100 text-slate-800 border-slate-300",
  WARNING: "bg-amber-100 text-amber-900 border-amber-300",
  CRITICAL: "bg-red-100 text-red-900 border-red-300",
  SUCCESS: "bg-emerald-100 text-emerald-900 border-emerald-300",
}

const SEVERITY_DOT_CLASSES: Record<EventSeverity, string> = {
  INFO: "bg-slate-500 ring-slate-200",
  WARNING: "bg-amber-500 ring-amber-200",
  CRITICAL: "bg-red-500 ring-red-200",
  SUCCESS: "bg-emerald-500 ring-emerald-200",
}



function formatEventDate(isoDate: string): string {
  const d = new Date(isoDate)
  if (Number.isNaN(d.getTime())) return isoDate
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d)
}

export default function PracticeTimeline({
  events,
  loading = false,
  filters = {},
  onFiltersChange,
  onOpenCreateEvent,
}: PracticeTimelineProps) {
  const toggleSeverity = (sev: EventSeverity) => {
    if (!onFiltersChange) return
    onFiltersChange({
      ...filters,
      severity: filters.severity === sev ? undefined : sev,
    })
  }


  const handleNameChange = (value: string) => {
    if (!onFiltersChange) return
    onFiltersChange({
      ...filters,
      name: value.trim() ? value : undefined,
    })
  }

  const hasActiveFilters = useMemo(() => {
    return Object.entries(filters).some(([key, val]) => {
      if (key === "practiceId") return false
      return val !== undefined && val !== null && String(val).trim() !== ""
    })
  }, [filters])

  const handleResetFilters = () => {
    if (!onFiltersChange) return
    onFiltersChange(filters.practiceId ? { practiceId: filters.practiceId } : {})
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          Cronologia eventi ({events.length})
        </CardTitle>
        {onOpenCreateEvent && (
          <Button size="sm" variant="outline" onClick={onOpenCreateEvent}>
            <Plus className="h-4 w-4 mr-1" />
            Nuovo evento
          </Button>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {onFiltersChange && (
          <div className="space-y-2.5 border-b pb-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Filter className="h-3.5 w-3.5" />
                Filtri rapidi
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 underline hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                  Reset filtri
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
              <Input
                value={filters.name ?? ""}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Cerca evento per nome..."
                className="h-8 pl-8 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {EVENT_SEVERITY_VALUES.map((sev) => {
                const active = filters.severity === sev
                return (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => toggleSeverity(sev)}
                    className={`rounded-full border px-2 py-0.5 text-xs transition ${
                      active
                        ? "ring-2 ring-primary font-medium " + SEVERITY_BADGE_CLASSES[sev]
                        : "opacity-80 hover:opacity-100 " + SEVERITY_BADGE_CLASSES[sev]
                    }`}
                  >
                    {EVENT_SEVERITY_LABELS[sev]}
                  </button>
                )
              })}
            </div>

          </div>
        )}

        {loading ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Caricamento eventi...
          </p>
        ) : events.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Nessun evento registrato per questa pratica.
          </p>
        ) : (
          <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-[2px] before:bg-border">
            {events.map((ev) => (
              <div key={ev.id} className="relative">
                <span
                  className={`absolute -left-6 top-1.5 h-3 w-3 rounded-full ring-4 ${
                    SEVERITY_DOT_CLASSES[ev.severity] ?? SEVERITY_DOT_CLASSES.INFO
                  }`}
                />

                <div className="rounded-lg border p-3 space-y-1.5 bg-card">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="font-medium text-sm leading-snug">{ev.name}</div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{formatEventDate(ev.date)}</span>
                    </div>
                  </div>

                  {ev.description && (
                    <p className="text-xs text-muted-foreground whitespace-pre-line">
                      {ev.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <Badge
                      variant="outline"
                      className={`text-[11px] font-normal ${
                        SEVERITY_BADGE_CLASSES[ev.severity] ?? ""
                      }`}
                    >
                      {EVENT_SEVERITY_LABELS[ev.severity] ?? ev.severity}
                    </Badge>

                

                    {ev.eventType ? (
                      <Badge
                        variant="outline"
                        className="text-[11px] font-normal"
                        style={
                          ev.eventType.color
                            ? {
                                borderColor: ev.eventType.color,
                                color: ev.eventType.color,
                              }
                            : undefined
                        }
                      >
                        {ev.eventType.name}
                      </Badge>
                    ) : (
                      ev.type && (
                        <Badge variant="secondary" className="text-[11px] font-normal">
                          {ev.type}
                        </Badge>
                      )
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
