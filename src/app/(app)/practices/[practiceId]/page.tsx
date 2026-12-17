"use client"

import { AppSidebar } from "@/components/sidebar/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { useCallback, useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { useTranslation } from "react-i18next"
import { Edit, Plus } from "lucide-react"

import { fetchPracticeById } from "@/api/practices"
import { fetchPracticeEvents } from "@/api/events"
import type { Practice } from "@/types/practices"
import type { EventFilters, EventItem } from "@/types/event"
import { Button } from "@/components/ui/button"
import { CTPracticeDialog } from "@/components/forms/PracticeFormModal"
import { CreateEventModal } from "@/components/forms/CreateEventModal"
import PracticeDetailPage from "./PracticeDetail"
import PracticeStatusCard, { STATUS_BG, STATUS_LABELS } from "./PracticeStatusCard"
import PracticeTimeline from "./PracticeTimeline"

const typeLabels: Record<string, string> = {
  CONTO_TERMICO: "Conto Termico",
  GENERIC: "Generico",
}

export default function Page() {
  const { t } = useTranslation()
  const router = useRouter()
  const { practiceId } = useParams<{ practiceId: string }>()

  const [editOpen, setEditOpen] = useState(false)
  const [createEventOpen, setCreateEventOpen] = useState(false)
  const [practice, setPractice] = useState<Practice | null>(null)
  const [events, setEvents] = useState<EventItem[]>([])
  const [eventFilters, setEventFilters] = useState<EventFilters>({})
  const [loading, setLoading] = useState(true)
  const [eventsLoading, setEventsLoading] = useState(false)

  const loadPractice = useCallback(async () => {
    if (!practiceId) return
    setPractice(await fetchPracticeById(practiceId))
  }, [practiceId])

  const loadEvents = useCallback(
    async (customFilters?: EventFilters) => {
      if (!practiceId) return
      setEventsLoading(true)
      try {
        const activeFilters: EventFilters = {
          ...(customFilters ?? eventFilters),
          practiceId,
        }
        const data = await fetchPracticeEvents(activeFilters)
        setEvents(Array.isArray(data) ? data : [])
      } catch (error) {
        console.error("Errore nel caricamento degli eventi:", error)
        setEvents([])
      } finally {
        setEventsLoading(false)
      }
    },
    [practiceId, eventFilters]
  )

  const handleFiltersChange = useCallback(
    async (nextFilters: EventFilters) => {
      setEventFilters(nextFilters)
      await loadEvents(nextFilters)
    },
    [loadEvents]
  )

  // Ricarica pratica ed eventi (dopo un cambio di stato il server aggiunge un evento)
  const reload = useCallback(async () => {
    await Promise.all([loadPractice(), loadEvents()])
  }, [loadPractice, loadEvents])

  useEffect(() => {
    if (!practiceId) return
    let active = true
    setLoading(true)

    reload()
      .catch((error) => console.error("Errore nel caricamento dei dati:", error))
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [practiceId, reload])

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <p className="text-muted-foreground">{t("common.loading")}</p>
      </div>
    )
  }

  if (!practice) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <p className="text-lg font-medium text-red-600 mb-4">{t("clientDetail.notFound")}</p>
          <Button variant="default" onClick={() => router.back()}>
            {t("common.back")}
          </Button>
        </div>
      </div>
    )
  }

  const mainStatus = practice.status
  const mainStatusLabel = STATUS_LABELS[mainStatus]
  const practiceClientId =
    (practice as Practice & { clientId?: string; client?: { id?: string } }).clientId ??
    (practice as Practice & { client?: { id?: string } }).client?.id ??
    ""

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/practices">Pratiche</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>{practice.name}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="space-y-6 p-5">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold">{practice.name}</h1>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium text-white ${
                    STATUS_BG[mainStatus] ?? "bg-gray-500"
                  }`}
                >
                  {mainStatusLabel ?? mainStatus}
                </span>
                <span className="text-muted-foreground">
                  {typeLabels[practice.type] ?? practice.type}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => setCreateEventOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Aggiungi evento
              </Button>
              <Button onClick={() => setEditOpen(true)}>
                <Edit className="mr-2 h-4 w-4" />
                Modifica pratica
              </Button>
            </div>
          </div>

          <PracticeStatusCard practice={practice} onChanged={reload} />

          <div className="grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <PracticeTimeline
                practice={practice}
                events={events}
                loading={eventsLoading}
                filters={eventFilters}
                onFiltersChange={handleFiltersChange}
                onAdded={() => loadEvents()}
                onOpenCreateEvent={() => setCreateEventOpen(true)}
              />
            </div>
            <div className="lg:col-span-3">
              <PracticeDetailPage practice={practice} />
            </div>
          </div>

          <CTPracticeDialog
            isOpen={editOpen}
            setIsOpen={setEditOpen}
            initialValues={practice}
            setPractice={(updated) => {
              setPractice(updated)
              loadEvents()
            }}
          />

          <CreateEventModal
            open={createEventOpen}
            onOpenChange={setCreateEventOpen}
            practiceId={practice.id}
            clientId={practiceClientId}
            onCreated={() => loadEvents()}
          />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}