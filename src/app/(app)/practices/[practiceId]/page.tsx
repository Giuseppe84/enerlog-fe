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
import { Edit } from "lucide-react"

import { fetchPracticeById, fetchPracticeEvents } from "@/api/practices"
import type { Practice, PracticeEvent } from "@/types/practices"
import { Button } from "@/components/ui/button"
import { CTPracticeDialog } from "@/components/forms/PracticeFormModal"
import PracticeDetailPage from "./PracticeDetail"
import PracticeStatusCard, { CT_STATUS_LABELS, STATUS_LABELS } from "./PracticeStatusCard"
import PracticeTimeline from "./PracticeTimeline"

const statusColors: Record<string, string> = {
  DRAFT: "bg-gray-500",
  PENDING: "bg-yellow-500",
  APPROVED: "bg-green-500",
  REJECTED: "bg-red-500",
  // stati Conto Termico che non esistono come stato pratica
  READY_TO_SUBMIT: "bg-blue-500",
  SUBMITTED: "bg-blue-500",
  UNDER_REVIEW: "bg-yellow-500",
  PAID: "bg-green-700",
}

const typeLabels: Record<string, string> = {
  CONTO_TERMICO: "Conto Termico",
  GENERIC: "Generico",
}

export default function Page() {
  const { t } = useTranslation()
  const router = useRouter()
  const { practiceId } = useParams<{ practiceId: string }>()

  const [editOpen, setEditOpen] = useState(false)
  const [practice, setPractice] = useState<Practice | null>(null)
  const [events, setEvents] = useState<PracticeEvent[]>([])
  const [loading, setLoading] = useState(true)

  const loadPractice = useCallback(async () => {
    setPractice(await fetchPracticeById(practiceId))
  }, [practiceId])

  const loadEvents = useCallback(async () => {
    try {
      setEvents(await fetchPracticeEvents(practiceId))
    } catch (error) {
      console.error("Errore nel caricamento degli eventi:", error)
      setEvents([])
    }
  }, [practiceId])

  // Ricarica pratica ed eventi (dopo un cambio di stato il server aggiunge un evento)
  const reload = useCallback(async () => {
    await Promise.all([loadPractice(), loadEvents()])
  }, [loadPractice, loadEvents])

  useEffect(() => {
    if (!practiceId) return
    reload()
      .catch((error) => console.error("Errore nel caricamento dei dati:", error))
      .finally(() => setLoading(false))
  }, [practiceId, reload])

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <p className="text-gray-500">{t("common.loading")}</p>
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

  const mainStatus = practice.ctPractice?.status ?? practice.status
  const mainStatusLabel = practice.ctPractice
    ? CT_STATUS_LABELS[mainStatus]
    : STATUS_LABELS[mainStatus]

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
          <div className="flex justify-between items-center">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold">{practice.name}</h1>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium text-white ${statusColors[mainStatus] ?? "bg-gray-500"}`}
                >
                  {mainStatusLabel ?? mainStatus}
                </span>
                <span className="text-muted-foreground">{typeLabels[practice.type] ?? practice.type}</span>
              </div>
            </div>
            <Button onClick={() => setEditOpen(true)}>
              <Edit className="mr-2 h-4 w-4" />
              Modifica pratica
            </Button>
          </div>

          <PracticeStatusCard practice={practice} onChanged={reload} />

          <div className="grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <PracticeTimeline practice={practice} events={events} onAdded={loadEvents} />
            </div>
            <div className="lg:col-span-3">
              <PracticeDetailPage practice={practice} />
            </div>
          </div>

          <CTPracticeDialog
            isOpen={editOpen}
            setIsOpen={setEditOpen}
            initialValues={practice}
            setPractice={setPractice}
          />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}