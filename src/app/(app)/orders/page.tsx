"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslation } from "react-i18next"
import {
  FilePlus2,
  ShoppingCart,
  Euro,
  AlertCircle,
  TrendingUp,
  Clock,
  RefreshCw,
  PieChart,
} from "lucide-react"

import { AppSidebar } from "@/components/sidebar/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
} from "@/components/ui/breadcrumb"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

import { fetchOrders } from "@/api/orders"
import type { Order } from "@/types/order"
import { OrderWizardModal } from "./OrderWizardModal"
import OrderCard from "./OrderItem"
import SearchWithFilters from "./OrderSearchFilters"

// Helper sicuri nel caso i nomi dei campi nel tipo Order varino leggermente
function getOrderTotal(order: Order): number {
  const o = order as Order & {
    totalAmount?: number | string | null
    total?: number | string | null
    amount?: number | string | null
  }
  const raw = o.totalAmount ?? o.total ?? o.amount ?? 0
  const parsed = typeof raw === "string" ? parseFloat(raw.replace(",", ".")) : raw
  return typeof parsed === "number" && !isNaN(parsed) ? parsed : 0
}

function getOrderRemaining(order: Order): number {
  const o = order as Order & {
    remainingAmount?: number | string | null
    balanceDue?: number | string | null
    unpaidAmount?: number | string | null
    paidAmount?: number | string | null
  }
  const explicit = o.remainingAmount ?? o.balanceDue ?? o.unpaidAmount
  if (explicit !== undefined && explicit !== null) {
    const parsed =
      typeof explicit === "string" ? parseFloat(explicit.replace(",", ".")) : explicit
    return typeof parsed === "number" && !isNaN(parsed) ? Math.max(0, parsed) : 0
  }
  if (o.paidAmount !== undefined && o.paidAmount !== null) {
    const paid =
      typeof o.paidAmount === "string"
        ? parseFloat(o.paidAmount.replace(",", "."))
        : o.paidAmount
    if (typeof paid === "number" && !isNaN(paid)) {
      return Math.max(0, getOrderTotal(order) - paid)
    }
  }
  return 0
}

function getOrderClientName(order: Order): string {
  const o = order as Order & {
    client?: {
      firstName?: string | null
      lastName?: string | null
      companyName?: string | null
      name?: string | null
    } | null
    clientName?: string | null
  }
  if (o.clientName) return o.clientName
  if (o.client) {
    if (o.client.companyName) return o.client.companyName
    if (o.client.name) return o.client.name
    const full = `${o.client.firstName ?? ""} ${o.client.lastName ?? ""}`.trim()
    if (full) return full
  }
  return "Cliente n/d"
}

function getOrderStatusLabel(status?: string | null): string {
  if (!status) return "Non definito"
  const s = status.toUpperCase()
  const labels: Record<string, string> = {
    DRAFT: "Bozza",
    PENDING: "In attesa",
    IN_PROGRESS: "In corso",
    OPEN: "Aperto",
    COMPLETED: "Completato",
    CLOSED: "Chiuso",
    CANCELLED: "Annullato",
    CANCELED: "Annullato",
    PAID: "Pagato",
  }
  return labels[s] ?? status
}

function getOrderCreatedAt(order: Order): string | undefined {
  const o = order as Order & { createdAt?: string }
  return o.createdAt
}

export default function Page() {
  const { t } = useTranslation()
  const router = useRouter()

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [searchTerm, setSearchTerm] = useState("")
  const [editOpen, setEditOpen] = useState(false)

  const [filters, setFilters] = useState({
    query: "",
    clientId: "",
    status: "",
    unpaidOnly: false,
    createdAfter: "",
    createdBefore: "",
  })

  const loadOrders = async (activeFilters = filters) => {
    setLoading(true)
    try {
      const { data, meta } = await fetchOrders(activeFilters)
      const list = Array.isArray(data) ? data : []
      setOrders(list)
      setTotalPages(meta?.totalPages ?? 1)
      setTotal(meta?.total ?? list.length)
    } catch (error) {
      console.error(t("clients.error.loadingOrder"), error)
      setOrders([])
    } finally {
      setLoading(false)
    }
  }

  // Debounce della barra di ricerca collegata a filters.query
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1)
      setFilters((prev) =>
        prev.query === searchTerm ? prev : { ...prev, query: searchTerm }
      )
    }, 300)

    return () => clearTimeout(timer)
  }, [searchTerm])

  // Unico effect per ricaricare gli ordini al cambio filtri o pagina
  useEffect(() => {
    loadOrders(filters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, page])

  // Metriche per la dashboard
  const stats = useMemo(() => {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    let totalValue = 0
    let totalRemaining = 0
    let unpaidCount = 0
    let newThisMonth = 0
    const statusMap = new Map<string, number>()

    orders.forEach((order) => {
      const amount = getOrderTotal(order)
      const remaining = getOrderRemaining(order)

      totalValue += amount
      totalRemaining += remaining
      if (remaining > 0) unpaidCount++

      const createdAt = getOrderCreatedAt(order)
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

      const statusLabel = getOrderStatusLabel(
        (order as Order & { status?: string | null }).status
      )
      statusMap.set(statusLabel, (statusMap.get(statusLabel) ?? 0) + 1)
    })

    const statusBreakdown = Array.from(statusMap.entries())
      .map(([name, count]) => ({
        name,
        count,
        percent:
          orders.length > 0 ? Math.round((count / orders.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)

    return {
      totalValue,
      totalRemaining,
      unpaidCount,
      newThisMonth,
      statusBreakdown,
    }
  }, [orders])

  // Ultimi 5 ordini aggiunti
  const recentOrders = useMemo(() => {
    return [...orders]
      .sort((a, b) => {
        const dateA = getOrderCreatedAt(a)
          ? new Date(getOrderCreatedAt(a)!).getTime()
          : 0
        const dateB = getOrderCreatedAt(b)
          ? new Date(getOrderCreatedAt(b)!).getTime()
          : 0
        return dateB - dateA
      })
      .slice(0, 5)
  }, [orders])

  // Filtro locale di sicurezza per codice ordine o nome cliente
  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    if (!q) return orders

    return orders.filter((order) => {
      const code = (order.code?.toLowerCase() ?? "")
      const clientName = getOrderClientName(order).toLowerCase()
      return code.includes(q) || clientName.includes(q)
    })
  }, [orders, searchTerm])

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
                  <BreadcrumbLink href="/orders">Ordini</BreadcrumbLink>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="space-y-6 p-5">
          {/* Header della Dashboard */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Ordini</h1>
              <p className="text-muted-foreground">
                Monitoraggio pratiche, importi, saldi e stato di avanzamento
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => loadOrders(filters)}
                disabled={loading}
              >
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
                />
                Aggiorna
              </Button>
              <Button
                onClick={() => router.push("/orders/new")}
                className="w-full sm:w-auto"
              >
                <FilePlus2 className="mr-2 h-4 w-4" />
                Nuovo ordine
              </Button>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Totale Ordini
                </CardTitle>
                <ShoppingCart className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{total}</div>
                <p className="text-xs text-muted-foreground">
                  {orders.length} caricati nella pagina corrente
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Valore Totale
                </CardTitle>
                <Euro className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(stats.totalValue)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Somma ordini visualizzati
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Da Saldare
                </CardTitle>
                <AlertCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(stats.totalRemaining)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {stats.unpaidCount} ordini con saldo aperto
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
                <div className="text-2xl font-bold">+{stats.newThisMonth}</div>
                <p className="text-xs text-muted-foreground">
                  Creati nel mese corrente
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Barra Ricerca e Filtri */}
          <div className="relative">
            <SearchWithFilters
              filters={filters}
              setFilters={setFilters}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
            />
          </div>

          {/* Layout principale: Tabella + Pannello Laterale */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Colonna Sinistra (2/3): Elenco Ordini */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>{t("orders.listTitle")}</CardTitle>
                  <CardDescription>
                    {searchTerm
                      ? `Risultati per “${searchTerm}” (${filteredOrders.length})`
                      : `${filteredOrders.length} ordini visualizzati`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Ordine</TableHead>
                          <TableHead>Cliente</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Importo</TableHead>
                          <TableHead>Da saldare</TableHead>
                          <TableHead>Data Creazione</TableHead>
                          <TableHead className="text-right">Azioni</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {loading ? (
                          <TableRow>
                            <TableCell
                              colSpan={7}
                              className="py-8 text-center text-muted-foreground"
                            >
                              Caricamento ordini in corso...
                            </TableCell>
                          </TableRow>
                        ) : filteredOrders.length === 0 ? (
                          <TableRow>
                            <TableCell
                              colSpan={7}
                              className="py-8 text-center text-muted-foreground"
                            >
                              Nessun ordine trovato
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredOrders.map((order) => (
                            <OrderCard order={order} key={order.id} />
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
                    <div className="text-sm text-muted-foreground">
                      Totale: {total} ordini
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

            {/* Colonna Destra (1/3): Ultimi ordini e Ripartizione Stati */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    Ultimi ordini aggiunti
                  </CardTitle>
                  <CardDescription>
                    I 5 ordini più recenti nella pagina
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {recentOrders.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Nessun ordine recente disponibile.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {recentOrders.map((order) => {
                        const amount = getOrderTotal(order)
                        const remaining = getOrderRemaining(order)
                        const statusLabel = getOrderStatusLabel(
                          (order as Order & { status?: string | null }).status
                        )

                        return (
                          <div
                            key={order.id}
                            className="flex items-start justify-between gap-3 border-b pb-3 last:border-0 last:pb-0"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <p className="truncate font-mono text-sm font-medium leading-none">
                                {order.code || `#${order.id.slice(0, 8)}`}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {getOrderClientName(order)}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {formatDate(getOrderCreatedAt(order))}
                              </p>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1">
                              <span className="text-sm font-semibold">
                                {formatCurrency(amount)}
                              </span>
                              <Badge
                                variant={remaining > 0 ? "outline" : "secondary"}
                                className="text-[10px]"
                              >
                                {remaining > 0
                                  ? `Res. ${formatCurrency(remaining)}`
                                  : statusLabel}
                              </Badge>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Ripartizione per Stato */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <PieChart className="h-4 w-4 text-muted-foreground" />
                    Ripartizione per Stato
                  </CardTitle>
                  <CardDescription>
                    Distribuzione sugli ordini caricati
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {stats.statusBreakdown.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Nessun dato di stato disponibile.
                    </p>
                  ) : (
                    stats.statusBreakdown.map((item) => (
                      <div key={item.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="truncate pr-2">{item.name}</span>
                          <span className="shrink-0 font-medium">
                            {item.count} ({item.percent}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full bg-primary transition-all"
                            style={{ width: `${item.percent}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          <OrderWizardModal
            open={editOpen}
            setOpen={setEditOpen}
            onOpenChange={setEditOpen}
          />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}