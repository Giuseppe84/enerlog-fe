"use client"

import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useRouter } from "next/navigation"
import {
  Search,
  UserPlus,
  Users,
  Building2,
  UserCheck,
  TrendingUp,
  Clock,
  Mail,
  Phone,
  RefreshCw,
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
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Card,
  CardContent,
  CardDescription,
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
import { Badge } from "@/components/ui/badge"

import { fetchClients } from "@/api/clients"
import { ClientFormModal } from "@/components/forms/ClientFormModal"
import { DeleteClientModal } from "@/components/modals/DeleteClientModal"
import type { Client } from "@/types/client"
import ClientItem from "./ClientItem"

type ClientFilterType = "all" | "business" | "private"

const EMPTY_CLIENT: Client = {
  id: "",
  type: "PHYSICAL",
  firstName: "",
  lastName: "",
  taxCode: "",
  email: "",
  phone: "",
  createdAt: new Date(0),
  updatedAt: new Date(0),
}

const isLegalClient = (client: Client): client is Extract<Client, { type: "LEGAL" }> =>
  client.type === "LEGAL"

const getClientDisplayName = (client: Client): string => {
  if (isLegalClient(client)) {
    return client.companyName || `${client.firstName ?? ""} ${client.lastName ?? ""}`.trim() || "Azienda"
  }
  return `${client.firstName ?? ""} ${client.lastName ?? ""}`.trim() || "Cliente"
}
const getClientVatNumber = (client: Client): string =>
  isLegalClient(client) ? (client.vatNumber ?? "") : ""



export default function Page() {
  const { t } = useTranslation()
  const router = useRouter()
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [newClient, setNewClient] = useState<Client>(EMPTY_CLIENT)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState<ClientFilterType>("all")

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null)

  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const loadClients = async () => {
    setLoading(true)
    try {
      const res = await fetchClients()
      const data = Array.isArray(res.data) ? res.data : []
      setClients(data)
      setTotalPages(res.meta?.totalPages ?? 1)
      setTotal(res.meta?.total ?? data.length)
    } catch (error) {
      console.error(t("clients.error.loadingClients"), error)
      setClients([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadClients()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page])

  const handleOpen = () => {
    setNewClient(EMPTY_CLIENT)
    setOpen(true)
  }

  const handleDeleteCancel = () => {
    setClientToDelete(null)
    setDeleteDialogOpen(false)
  }

  const handleDeleteConfirm = () => {
    if (clientToDelete) {
      setClients((prev) => prev.filter((c) => c.id !== clientToDelete.id))
      setTotal((prev) => Math.max(0, prev - 1))
    }
    handleDeleteCancel()
  }

  
  // Metriche per la dashboard
  const stats = useMemo(() => {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    let businessCount = 0
    let privateCount = 0
    let newThisMonth = 0
    let withContacts = 0

    clients.forEach((c) => {
      const isBusiness = Boolean(getClientVatNumber(c) && getClientVatNumber(c).trim() !== "")
      if (isBusiness) businessCount++
      else privateCount++

      if (c.createdAt) {
        const created = new Date(c.createdAt)
        if (
          !isNaN(created.getTime()) &&
          created.getMonth() === currentMonth &&
          created.getFullYear() === currentYear
        ) {
          newThisMonth++
        }
      }

      if ((c.email && c.email.trim()) || (c.phone && c.phone.trim())) {
        withContacts++
      }
    })

    const contactRate =
      clients.length > 0 ? Math.round((withContacts / clients.length) * 100) : 0
    const businessRate =
      clients.length > 0 ? Math.round((businessCount / clients.length) * 100) : 0

    return {
      businessCount,
      privateCount,
      newThisMonth,
      withContacts,
      contactRate,
      businessRate,
    }
  }, [clients])

  // Ultimi 5 clienti aggiunti
  const recentClients = useMemo(() => {
    return [...clients]
      .sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0
        return dateB - dateA
      })
      .slice(0, 5)
  }, [clients])

  // Filtro combinato (testo + tipologia)
  const filteredClients = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()

    return clients.filter((client) => {
      const isBusiness = Boolean(getClientVatNumber(client) && getClientVatNumber(client).trim() !== "")

      if (filterType === "business" && !isBusiness) return false
      if (filterType === "private" && isBusiness) return false

      if (!query) return true

      return (
        (client.firstName?.toLowerCase() ?? "").includes(query) ||
        (client.lastName?.toLowerCase() ?? "").includes(query) ||
        (client.email?.toLowerCase() ?? "").includes(query) ||
        (client.taxCode?.toLowerCase() ?? "").includes(query) ||
        (getClientVatNumber(client)?.toLowerCase() ?? "").includes(query)
      )
    })
  }, [clients, searchTerm, filterType])

const formatDate = (dateValue?: string | Date | null) => {
  if (!dateValue) return "Data n/d"
  const d = dateValue instanceof Date ? dateValue : new Date(dateValue)
  if (Number.isNaN(d.getTime())) return "Data n/d"
  return d.toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

  const getInitials = (client: Client) => {
    const f = client.firstName?.[0] ?? ""
    const l = client.lastName?.[0] ?? ""
    return (f + l).toUpperCase() || "CL"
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
                  <BreadcrumbLink href="#">Clienti</BreadcrumbLink>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="space-y-6 p-5">
          {/* Header della Dashboard */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {t("clients.title")}
              </h1>
              <p className="text-muted-foreground">{t("clients.subtitle")}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={loadClients}
                disabled={loading}
              >
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
                />
                Aggiorna
              </Button>
              <Button onClick={() => router.push("/clients/new")} className="w-full sm:w-auto">
                <UserPlus className="mr-2 h-4 w-4" />
                {t("clients.addClient")}
              </Button>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Totale Clienti
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{total}</div>
                <p className="text-xs text-muted-foreground">
                  {clients.length} caricati nella pagina corrente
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
                  Registrati nel mese corrente
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Aziende / Privati
                </CardTitle>
                <Building2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats.businessCount} / {stats.privateCount}
                </div>
                <p className="text-xs text-muted-foreground">
                  {stats.businessRate}% con Partita IVA
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Contatti completi
                </CardTitle>
                <UserCheck className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.contactRate}%</div>
                <p className="text-xs text-muted-foreground">
                  {stats.withContacts} su {clients.length} con email o telefono
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Layout principale: Tabella + Pannello Ultimi Clienti */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Colonna Sinistra (2/3): Elenco e Filtri */}
            <div className="space-y-4 lg:col-span-2">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder={t("clients.searchPlaceholder")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <div className="flex items-center gap-1 rounded-md border p-1">
                  <Button
                    variant={filterType === "all" ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => setFilterType("all")}
                  >
                    Tutti
                  </Button>
                  <Button
                    variant={filterType === "business" ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => setFilterType("business")}
                  >
                    Aziende
                  </Button>
                  <Button
                    variant={filterType === "private" ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => setFilterType("private")}
                  >
                    Privati
                  </Button>
                </div>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>{t("clients.listTitle")}</CardTitle>
                  <CardDescription>
                    {filteredClients.length} risultati visualizzati
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tipo</TableHead>
                        <TableHead>Soggetto</TableHead>
                        <TableHead>P.IVA / Codice fiscale</TableHead>
                        <TableHead>Data Creazione</TableHead>
                        <TableHead className="text-right">Azioni</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="py-8 text-center text-muted-foreground"
                          >
                            Caricamento clienti in corso...
                          </TableCell>
                        </TableRow>
                      ) : filteredClients.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="py-8 text-center text-muted-foreground"
                          >
                            Nessun cliente trovato
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredClients.map((client) => (
                          <ClientItem client={client} key={client.id} />
                        ))
                      )}
                    </TableBody>
                  </Table>

                  <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
                    <div className="text-sm text-muted-foreground">
                      Totale: {total} elementi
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

            {/* Colonna Destra (1/3): Ultimi clienti e Riepilogo */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    Ultimi clienti aggiunti
                  </CardTitle>
                  <CardDescription>
                    I 5 profili più recenti registrati
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {recentClients.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Nessun cliente recente disponibile.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {recentClients.map((client) => {
                        const isBusiness = Boolean(
                          getClientVatNumber(client) && getClientVatNumber(client).trim() !== ""
                        )
                        return (
                          <div
                            key={client.id}
                            className="flex items-start gap-3 border-b pb-3 last:border-0 last:pb-0"
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                              {getInitials(client)}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-sm font-medium leading-none">
                                  {client.firstName} {client.lastName}
                                </p>
                                <Badge
                                  variant="secondary"
                                  className="shrink-0 text-[10px]"
                                >
                                  {isBusiness ? "Azienda" : "Privato"}
                                </Badge>
                              </div>
                             client.createdAt&&  <p className="text-xs text-muted-foreground">
                                {formatDate(client.createdAt)}
                              </p>
                              {(client.email || client.phone) && (
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-muted-foreground">
                                  {client.email && (
                                    <span className="flex items-center gap-1 truncate">
                                      <Mail className="h-3 w-3" />
                                      {client.email}
                                    </span>
                                  )}
                                  {client.phone && (
                                    <span className="flex items-center gap-1">
                                      <Phone className="h-3 w-3" />
                                      {client.phone}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Ripartizione rapida */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Ripartizione Anagrafica
                  </CardTitle>
                  <CardDescription>
                    Proporzione sui dati caricati
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span>Aziende (P.IVA)</span>
                      <span className="font-medium">{stats.businessRate}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${stats.businessRate}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span>Privati (Cod. Fiscale)</span>
                      <span className="font-medium">
                        {clients.length > 0 ? 100 - stats.businessRate : 0}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full bg-muted-foreground/60 transition-all"
                        style={{
                          width: `${
                            clients.length > 0 ? 100 - stats.businessRate : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <ClientFormModal
            isOpen={open}
            client={newClient}
            setIsOpen={setOpen}
            setClient={setNewClient}
          />
          <DeleteClientModal
            deleteDialogOpen={deleteDialogOpen}
            setDeleteDialogOpen={setDeleteDialogOpen}
            clientToDelete={clientToDelete}
            handleDeleteCancel={handleDeleteCancel}
            handleDeleteConfirm={handleDeleteConfirm}
          />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}