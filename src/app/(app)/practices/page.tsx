"use client"

import { AppSidebar } from "@/components/sidebar/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { fetchPractices } from "@/api/practices"
import type { Practice, PracticesFilter } from "@/types/practices"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  UserPlus,
  Layers,
  PlayCircle,
  Hourglass,
  Flag,
  BarChart3,
} from "lucide-react"

import { PracticesRow } from "./PracticeItem"
import SearchWithPracticeFilters from "./PracticesSearchFilters"

import {
  AreaChartCard,
  BarListCard,
  PieChartCard,
  type AreaChartDatum,
  type ChartSeriesConfig,
} from "@/components/charts"

/* ------------------------------------------------------------------ */
/*  CONFIGURAZIONE                                                     */
/* ------------------------------------------------------------------ */

const PRACTICE_STATUSES = [
  "DRAFT",
  "PLANNED",
  "IN_PROGRESS",
  "SUSPENDED",
  "COMPLETED",
  "CANCELLED",
] as const

type PracticeStatus = (typeof PRACTICE_STATUSES)[number]

const areaSeries: ChartSeriesConfig[] = [
  { key: "CONTO_TERMICO", label: "Conto Termico", color: "#2563eb" },
  { key: "GENERIC", label: "Generico", color: "#f97316" },
]

const STATUS_LABELS: Record<PracticeStatus, string> = {
  DRAFT: "Bozza",
  PLANNED: "Pianificata",
  IN_PROGRESS: "In corso",
  SUSPENDED: "Sospesa",
  COMPLETED: "Completata",
  CANCELLED: "Annullata",
}

const STATUS_COLORS: Record<PracticeStatus, string> = {
  DRAFT: "#6b7280",
  PLANNED: "#3b82f6",
  IN_PROGRESS: "#eab308",
  SUSPENDED: "#f97316",
  COMPLETED: "#22c55e",
  CANCELLED: "#ef4444",
}

const TYPE_LABELS: Record<string, string> = {
  CONTO_TERMICO: "Conto Termico",
  GENERIC: "Generico",
}

const MAX_CLIENT_SLICES = 6

type Phase = "daCominciare" | "inCorso" | "daConcludere" | "conclusa"

const CT_PHASE: Record<string, Phase> = {
  DRAFT: "daCominciare",
  READY_TO_SUBMIT: "inCorso",
  SUBMITTED: "inCorso",
  UNDER_REVIEW: "inCorso",
  APPROVED: "daConcludere",
  PAID: "conclusa",
  REJECTED: "conclusa",
}

const STATUS_PHASE: Record<PracticeStatus, Phase> = {
  DRAFT: "daCominciare",
  PLANNED: "daCominciare",
  IN_PROGRESS: "inCorso",
  SUSPENDED: "inCorso",
  COMPLETED: "conclusa",
  CANCELLED: "conclusa",
}

const getPhase = (p: Practice): Phase =>
  (p.ctPractice ? CT_PHASE[p.ctPractice.status] : undefined) ??
  STATUS_PHASE[p.status as PracticeStatus] ??
  "inCorso"

/* ------------------------------------------------------------------ */
/*  PERIODI                                                            */
/* ------------------------------------------------------------------ */

type PeriodKey = "month" | "3m" | "6m" | "1y" | "3y" | "all" | "custom"

const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: "month", label: "Mese corrente" },
  { key: "3m", label: "3 mesi" },
  { key: "6m", label: "6 mesi" },
  { key: "1y", label: "1 anno" },
  { key: "3y", label: "3 anni" },
  { key: "all", label: "Tutti" },
  { key: "custom", label: "Personalizzato" },
]

const toISO = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function getRange(period: PeriodKey, customFrom: string, customTo: string) {
  if (period === "custom") {
    return { valueFromDate: customFrom, valueToDate: customTo }
  }
  if (period === "all") {
    return { valueFromDate: "", valueToDate: "" }
  }
  const today = new Date()
  const from = new Date(today)
  switch (period) {
    case "month":
      from.setDate(1)
      break
    case "3m":
      from.setMonth(from.getMonth() - 3)
      break
    case "6m":
      from.setMonth(from.getMonth() - 6)
      break
    case "1y":
      from.setFullYear(from.getFullYear() - 1)
      break
    case "3y":
      from.setFullYear(from.getFullYear() - 3)
      break
  }
  return { valueFromDate: toISO(from), valueToDate: toISO(today) }
}

/* ------------------------------------------------------------------ */
/*  HELPER DATI                                                        */
/* ------------------------------------------------------------------ */

type Slice = { name: string; value: number; color?: string }

const getSubjectName = (p: Practice): string => {
  const s = p.subject
  if (!s) return "Senza soggetto"
  if (s.companyName) return s.companyName
  const full = `${s.firstName ?? ""} ${s.lastName ?? ""}`.trim()
  return full || "Senza soggetto"
}

function countBy(
  items: Practice[],
  keyFn: (p: Practice) => string,
  labelFn?: (k: string) => string,
  colorFn?: (k: string) => string | undefined
): Slice[] {
  const map = new Map<string, number>()
  items.forEach((p) => {
    const k = keyFn(p)
    map.set(k, (map.get(k) ?? 0) + 1)
  })
  return Array.from(map.entries())
    .map(([k, value]) => ({
      name: labelFn ? labelFn(k) : k,
      value,
      color: colorFn?.(k),
    }))
    .sort((a, b) => b.value - a.value)
}

async function fetchAllPractices(base: PracticesFilter): Promise<Practice[]> {
  const PAGE_SIZE = 100
  const MAX_PAGES = 20
  const first = await fetchPractices({ ...base, page: 1, limit: PAGE_SIZE })
  const pages = Math.min(first.meta?.pages ?? 1, MAX_PAGES)
  const firstData = Array.isArray(first.data) ? first.data : []
  if (pages <= 1) return firstData
  const rest = await Promise.all(
    Array.from({ length: pages - 1 }, (_, i) =>
      fetchPractices({ ...base, page: i + 2, limit: PAGE_SIZE })
    )
  )
  return [...firstData, ...rest.flatMap((r) => (Array.isArray(r.data) ? r.data : []))]
}

function StatCard({
  title,
  value,
  hint,
  icon: Icon,
}: {
  title: string
  value: number
  hint: string
  icon: React.ElementType
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/*  PAGINA                                                             */
/* ------------------------------------------------------------------ */

export default function Page() {
  const { t } = useTranslation()

  // Tabella (paginata lato server)
  const [practices, setPractices] = useState<Practice[]>([])
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [searchTerm, setSearchTerm] = useState("")
  const [, setEditOpen] = useState(false)

  // Dashboard (tutte le pratiche del periodo)
  const [allPractices, setAllPractices] = useState<Practice[]>([])

  // Periodo
  const [period, setPeriod] = useState<PeriodKey>("month")
  const [customFrom, setCustomFrom] = useState("")
  const [customTo, setCustomTo] = useState("")

  const [filters, setFilters] = useState<PracticesFilter>({
    query: "",
    clientId: "",
    subjectId: "",
    interventionTypeId: "",
    practiceCode: "",
    type: "",
    status: "",
    ctStatus: "",
    fromDate: "",
    toDate: "",
    submittedFromDate: "",
    submittedToDate: "",
    approvedFromDate: "",
    approvedToDate: "",
    valueFromDate: "",
    valueToDate: "",
  })

  const range = useMemo(
    () => getRange(period, customFrom, customTo),
    [period, customFrom, customTo]
  )
  const customIncomplete = period === "custom" && (!customFrom || !customTo)

  useEffect(() => {
    setPage(1)
  }, [filters, range])

  // Statistiche: tutte le pratiche del periodo
  useEffect(() => {
    if (customIncomplete) return
    let cancelled = false
    fetchAllPractices({ ...filters, ...range })
      .then((all) => !cancelled && setAllPractices(all))
      .catch((error) => {
        console.error(t("clients.error.loadingOrder"), error)
        if (!cancelled) setAllPractices([])
      })
    return () => {
      cancelled = true
    }
  }, [filters, range, customIncomplete, t])

  // Tabella: una pagina alla volta
  useEffect(() => {
    if (customIncomplete) return
    let cancelled = false
    fetchPractices({ ...filters, ...range, page, limit })
      .then((res) => {
        if (cancelled) return
        setPractices(Array.isArray(res.data) ? res.data : [])
        setTotalPages(res.meta?.pages ?? 1)
        setTotal(res.meta?.total ?? 0)
      })
      .catch((error) => {
        console.error(t("clients.error.loadingOrder"), error)
        if (!cancelled) setPractices([])
      })
    return () => {
      cancelled = true
    }
  }, [filters, range, page, limit, customIncomplete, t])

  /* ---------------------- aggregazioni dashboard ---------------------- */

  const phaseCount = useMemo(() => {
    const c = { daCominciare: 0, inCorso: 0, daConcludere: 0, conclusa: 0 }
    allPractices.forEach((p) => c[getPhase(p)]++)
    return c
  }, [allPractices])

  const statusCounts = useMemo(() => {
    const counts: Record<PracticeStatus, number> = {
      DRAFT: 0,
      PLANNED: 0,
      IN_PROGRESS: 0,
      SUSPENDED: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    }
    allPractices.forEach((p) => {
      const st = p.status as PracticeStatus
      if (st in counts) counts[st]++
    })
    return counts
  }, [allPractices])

  const statusBarItems = useMemo(
    () =>
      PRACTICE_STATUSES.map((status) => ({
        name: STATUS_LABELS[status],
        value: statusCounts[status] ?? 0,
        color: STATUS_COLORS[status],
      })),
    [statusCounts]
  )

  const areaData = useMemo<AreaChartDatum[]>(
    () =>
      allPractices
        .map((p) => {
          const raw =
            (p as Practice & { createdAt?: string; date?: string }).createdAt ??
            p.date
          return raw ? { date: raw, [p.type || "GENERIC"]: 1 } : null
        })
        .filter((x): x is AreaChartDatum => x !== null),
    [allPractices]
  )

  const byType = useMemo(
    () => countBy(allPractices, (p) => p.type, (k) => TYPE_LABELS[k] ?? k),
    [allPractices]
  )
  const byStatus = useMemo(
    () =>
      countBy(
        allPractices,
        (p) => p.status,
        (k) => STATUS_LABELS[k as PracticeStatus] ?? k,
        (k) => STATUS_COLORS[k as PracticeStatus]
      ),
    [allPractices]
  )
  const byClient = useMemo(
    () => countBy(allPractices, getSubjectName),
    [allPractices]
  )

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/practices">Pratiche</BreadcrumbLink>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="space-y-6 p-5">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold">Pratiche</h1>
            <Button onClick={() => setEditOpen(true)}>
              <UserPlus className="mr-2 h-4 w-4" />
              Aggiungi pratica
            </Button>
          </div>

          {/* Selettore periodo */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {PERIODS.map((p) => (
                <Button
                  key={p.key}
                  size="sm"
                  variant={period === p.key ? "default" : "outline"}
                  onClick={() => setPeriod(p.key)}
                >
                  {p.label}
                </Button>
              ))}
            </div>
            {period === "custom" && (
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="date"
                  className="w-44"
                  value={customFrom}
                  max={customTo || undefined}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  aria-label="Data iniziale"
                />
                <span className="text-sm text-muted-foreground">fino al</span>
                <Input
                  type="date"
                  className="w-44"
                  value={customTo}
                  min={customFrom || undefined}
                  onChange={(e) => setCustomTo(e.target.value)}
                  aria-label="Data finale"
                />
              </div>
            )}
          </div>

          {/* Area Chart per tipologia */}
          <AreaChartCard
            title="Pratiche per tipologia"
            data={areaData}
            series={areaSeries}
            range={{
              fromDate: range.valueFromDate,
              toDate: range.valueToDate,
              label: PERIODS.find((p) => p.key === period)?.label,
            }}
          />

          {/* Barre per stato + KPI fasi */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <BarListCard
                title="Stato pratiche"
                description="Distribuzione per stato nel periodo"
                items={statusBarItems}
                total={allPractices.length}
                icon={BarChart3}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
              <StatCard
                title="Da cominciare"
                value={phaseCount.daCominciare}
                hint="Bozze o pianificate"
                icon={PlayCircle}
              />
              <StatCard
                title="In corso"
                value={phaseCount.inCorso}
                hint="In lavorazione o sospese"
                icon={Hourglass}
              />
              <StatCard
                title="Da concludere"
                value={phaseCount.daConcludere}
                hint="Approvate, da chiudere"
                icon={Flag}
              />
            </div>
          </div>

          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Layers className="h-4 w-4" />
            {allPractices.length} pratiche nel periodo, di cui {phaseCount.conclusa} concluse
          </p>

          {/* Grafici a torta */}
          <div className="grid gap-4 lg:grid-cols-3">
            <PieChartCard
              title="Per tipologia"
              description="Percentuale per tipo di pratica"
              data={byType}
            />
            <PieChartCard
              title="Per stato"
              description="Percentuale per stato"
              data={byStatus}
            />
            <PieChartCard
              title="Per cliente"
              description={`Primi ${MAX_CLIENT_SLICES} soggetti, gli altri in “Altri”`}
              data={byClient}
              maxSlices={MAX_CLIENT_SLICES}
            />
          </div>

          {/* Ricerca */}
          <div className="relative">
            <SearchWithPracticeFilters
              filters={filters}
              setFilters={setFilters}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
            />
          </div>

          {/* Elenco */}
          <Card>
            <CardHeader>
              <CardTitle>Elenco pratiche</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome Pratica</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Soggetto</TableHead>
                      <TableHead>Contributori</TableHead>
                      <TableHead>Proprietà</TableHead>
                      <TableHead>Data Creazione</TableHead>
                      <TableHead className="text-right">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {practices.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="text-center text-muted-foreground"
                        >
                          Nessuna pratica trovata
                        </TableCell>
                      </TableRow>
                    ) : (
                      practices.map((practice) => (
                        <PracticesRow practice={practice} key={practice.id} />
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              <div className="flex justify-between items-center mt-4">
                <div className="text-sm text-muted-foreground">
                  Totale: {total} pratiche
                </div>
                {searchTerm && (
                  <p className="text-sm text-muted-foreground">
                    Risultati per “{searchTerm}”
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Precedente
                  </Button>
                  <span className="text-sm">
                    Pagina {page} di {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Successiva
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}