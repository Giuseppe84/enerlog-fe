"use client"

import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import {
  Search,
  Plus,
  Briefcase,
  CheckCircle2,
  Euro,
  TrendingUp,
  Clock,
  RefreshCw,
  Tag,
} from "lucide-react"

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

import { fetchServices } from "@/api/services"
import type { Service } from "@/types/service"
import { EmptyServices } from "@/components/emptyServices"
import { ServiceModal } from "@/components/forms/ServiceFormModal"
import { ServiceItem } from "./ServiceItem"

type ServiceFilterStatus = "all" | "active" | "inactive"

// Helper sicuri nel caso i nomi delle proprietà varino leggermente nel tipo Service
function isServiceActive(service: Service): boolean {
  const s = service as Service & {
    isActive?: boolean
    active?: boolean
    status?: string
  }
  if (typeof s.isActive === "boolean") return s.isActive
  if (typeof s.active === "boolean") return s.active
  if (typeof s.status === "string") {
    const val = s.status.toLowerCase()
    return val === "active" || val === "attivo" || val === "enabled"
  }
  return true
}

function getServicePrice(service: Service): number {
  const s = service as Service & { price?: number | string | null }
  if (typeof s.price === "number") return s.price
  if (typeof s.price === "string") {
    const parsed = parseFloat(s.price.replace(",", "."))
    return isNaN(parsed) ? 0 : parsed
  }
  return 0
}

function getServiceCategory(service: Service): string {
  const s = service as Service & { category?: string | { name?: string } | null }
  if (!s.category) return "Senza categoria"
  if (typeof s.category === "string") return s.category.trim() || "Senza categoria"
  return s.category.name?.trim() || "Senza categoria"
}

function getServiceCode(service: Service): string {
  const s = service as Service & { code?: string | null }
  return s.code ?? ""
}

function getServiceCreatedAt(service: Service): string | undefined {
  const s = service as Service & { createdAt?: string }
  return s.createdAt
}

export default function Page() {
  const { t } = useTranslation()

  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [query, setQuery] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<ServiceFilterStatus>("all")

  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [editOpen, setEditOpen] = useState(false)

  const loadServices = async () => {
    setLoading(true)
    try {
      const { data, meta } = await fetchServices()
      const list = Array.isArray(data) ? data : []
      setServices(list)
      setTotalPages(meta?.totalPages ?? 1)
      setTotal(meta?.total ?? list.length)
    } catch (error) {
      console.error(t("clients.error.loadingClients"), error)
      setServices([])
    } finally {
      setLoading(false)
    }
  }

  // Debounce ricerca
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1)
      setQuery(searchTerm)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchTerm])

  useEffect(() => {
    loadServices()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, query])

  // Aggiunta immutabile corretta in React
  const addService = (newService: Service) => {
    setServices((prev) => [newService, ...prev])
    setTotal((prev) => prev + 1)
  }

  // Metriche per la dashboard
  const stats = useMemo(() => {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    let activeCount = 0
    let newThisMonth = 0
    let priceSum = 0
    let pricedCount = 0
    const categoryMap = new Map<string, number>()

    services.forEach((service) => {
      if (isServiceActive(service)) activeCount++

      const createdAt = getServiceCreatedAt(service)
      if (createdAt) {
        const created = new Date(createdAt)
        if (
          !isNaN(created.getTime()) &&
          created.getMonth() === currentMonth &&
          created.getFullYear() === currentYear
        ) {
          newThisMonth++
        }
      }

      const price = getServicePrice(service)
      if (price > 0) {
        priceSum += price
        pricedCount++
      }

      const category = getServiceCategory(service)
      categoryMap.set(category, (categoryMap.get(category) ?? 0) + 1)
    })

    const activeRate =
      services.length > 0 ? Math.round((activeCount / services.length) * 100) : 0
    const avgPrice = pricedCount > 0 ? priceSum / pricedCount : 0

    const topCategories = Array.from(categoryMap.entries())
      .map(([name, count]) => ({
        name,
        count,
        percent:
          services.length > 0 ? Math.round((count / services.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    return {
      activeCount,
      activeRate,
      newThisMonth,
      avgPrice,
      pricedCount,
      topCategories,
    }
  }, [services])

  // Ultimi 5 servizi aggiunti
  const recentServices = useMemo(() => {
    return [...services]
      .sort((a, b) => {
        const dateA = getServiceCreatedAt(a)
          ? new Date(getServiceCreatedAt(a)!).getTime()
          : 0
        const dateB = getServiceCreatedAt(b)
          ? new Date(getServiceCreatedAt(b)!).getTime()
          : 0
        return dateB - dateA
      })
      .slice(0, 5)
  }, [services])

  // Filtro combinato (testo + stato)
  const filteredServices = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()

    return services.filter((service) => {
      const active = isServiceActive(service)
      if (statusFilter === "active" && !active) return false
      if (statusFilter === "inactive" && active) return false

      if (!q) return true

      return (
        (service.name?.toLowerCase() ?? "").includes(q) ||
        getServiceCode(service).toLowerCase().includes(q) ||
        getServiceCategory(service).toLowerCase().includes(q)
      )
    })
  }, [services, searchTerm, statusFilter])

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("it-IT", {
      style: "currency",
      currency: "EUR",
    }).format(amount)

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "Data n/d"
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return "Data n/d"
    return d.toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  }

  const isTrulyEmpty = !loading && total === 0 && !searchTerm && !query

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        {/* Topbar */}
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
                  <BreadcrumbLink href="/services">Servizi</BreadcrumbLink>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        {isTrulyEmpty ? (
          <EmptyServices onClick={() => setEditOpen(true)} />
        ) : (
          <div className="space-y-6 p-5">
            {/* Header della Dashboard */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Servizi</h1>
                <p className="text-muted-foreground">
                  Catalogo prestazioni, tariffe e riepilogo per categoria
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={loadServices}
                  disabled={loading}
                >
                  <RefreshCw
                    className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
                  />
                  Aggiorna
                </Button>
                <Button onClick={() => setEditOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Aggiungi servizio
                </Button>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Totale Servizi
                  </CardTitle>
                  <Briefcase className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{total}</div>
                  <p className="text-xs text-muted-foreground">
                    {services.length} caricati nella pagina corrente
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Servizi Attivi
                  </CardTitle>
                  <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.activeCount}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats.activeRate}% del catalogo visualizzato
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Prezzo Medio
                  </CardTitle>
                  <Euro className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatCurrency(stats.avgPrice)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Calcolato su {stats.pricedCount} servizi prezzati
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Nuovi questo mese
                  </CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    +{stats.newThisMonth}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Inseriti nel mese corrente
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Layout principale: Tabella + Pannello Laterale */}
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Colonna Sinistra (2/3): Ricerca, Filtri e Tabella */}
              <div className="space-y-4 lg:col-span-2">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Cerca per nome, codice o categoria..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <div className="flex items-center gap-1 rounded-md border p-1">
                    <Button
                      variant={statusFilter === "all" ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => setStatusFilter("all")}
                    >
                      Tutti
                    </Button>
                    <Button
                      variant={statusFilter === "active" ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => setStatusFilter("active")}
                    >
                      Attivi
                    </Button>
                    <Button
                      variant={
                        statusFilter === "inactive" ? "secondary" : "ghost"
                      }
                      size="sm"
                      onClick={() => setStatusFilter("inactive")}
                    >
                      Inattivi
                    </Button>
                  </div>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Elenco Servizi</CardTitle>
                    <CardDescription>
                      {searchTerm
                        ? `Risultati per “${searchTerm}” (${filteredServices.length})`
                        : `${filteredServices.length} servizi visualizzati`}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Nome</TableHead>
                            <TableHead>Codice</TableHead>
                            <TableHead>Categoria</TableHead>
                            <TableHead>Stato</TableHead>
                            <TableHead>Data inserimento</TableHead>
                            <TableHead>Prezzo</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {loading ? (
                            <TableRow>
                              <TableCell
                                colSpan={6}
                                className="py-8 text-center text-muted-foreground"
                              >
                                Caricamento servizi in corso...
                              </TableCell>
                            </TableRow>
                          ) : filteredServices.length === 0 ? (
                            <TableRow>
                              <TableCell
                                colSpan={6}
                                className="py-8 text-center text-muted-foreground"
                              >
                                Nessun servizio trovato con i filtri attuali
                              </TableCell>
                            </TableRow>
                          ) : (
                            filteredServices.map((service) => (
                              <ServiceItem service={service} key={service.id} />
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>

                    <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
                      <div className="text-sm text-muted-foreground">
                        Totale: {total} servizi
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={page <= 1 || loading}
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
                          disabled={page >= totalPages || loading}
                          onClick={() => setPage((p) => p + 1)}
                        >
                          Successiva
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Colonna Destra (1/3): Ultimi servizi e Categorie */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      Ultimi servizi aggiunti
                    </CardTitle>
                    <CardDescription>
                      I 5 inserimenti più recenti
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {recentServices.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        Nessun servizio recente disponibile.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {recentServices.map((service) => {
                          const active = isServiceActive(service)
                          const price = getServicePrice(service)
                          const code = getServiceCode(service)
                          const category = getServiceCategory(service)

                          return (
                            <div
                              key={service.id}
                              className="flex items-start justify-between gap-3 border-b pb-3 last:border-0 last:pb-0"
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <p className="truncate text-sm font-medium leading-none">
                                  {service.name}
                                </p>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                  {code && (
                                    <span className="font-mono">{code}</span>
                                  )}
                                  <span>{category}</span>
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                  {formatDate(getServiceCreatedAt(service))}
                                </p>
                              </div>
                              <div className="flex shrink-0 flex-col items-end gap-1">
                                <span className="text-sm font-semibold">
                                  {price > 0 ? formatCurrency(price) : "—"}
                                </span>
                                <Badge
                                  variant={active ? "secondary" : "outline"}
                                  className="text-[10px]"
                                >
                                  {active ? "Attivo" : "Inattivo"}
                                </Badge>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Ripartizione per Categoria */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      Ripartizione per Categoria
                    </CardTitle>
                    <CardDescription>
                      Distribuzione sui servizi caricati
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {stats.topCategories.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        Nessuna categoria disponibile.
                      </p>
                    ) : (
                      stats.topCategories.map((cat) => (
                        <div key={cat.name} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <span className="truncate pr-2">{cat.name}</span>
                            <span className="shrink-0 font-medium">
                              {cat.count} ({cat.percent}%)
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full bg-primary transition-all"
                              style={{ width: `${cat.percent}%` }}
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}

        <ServiceModal
          isOpen={editOpen}
          setIsOpen={setEditOpen}
          service={null}
          setService={addService}
        />
      </SidebarInset>
    </SidebarProvider>
  )
}