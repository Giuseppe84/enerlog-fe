"use client"

import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useRouter } from "next/navigation"
import {
  Search,
  UserPlus,
  Users,
  Building2,
  Link2,
  TrendingUp,
  Clock,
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

import { fetchSubjects } from "@/api/subjects"
import type { Subject } from "@/types/subject"
import { EmptySubject } from "@/components/emptySubjects"
import { SubjectModal } from "@/components/forms/SubjectFormModal"
import SubjectItem from "./SubjectItem"

type SubjectFilterType = "all" | "business" | "private"

// Helper per gestire in modo sicuro le differenze tra tipi (es. vatNumber, clients, _count)
function isBusinessSubject(subject: Subject): boolean {
  const s = subject as Subject & { vatNumber?: string | null; type?: string }
  if (s.type && s.type.toLowerCase().includes("company")) return true
  if (s.companyName && s.companyName.trim() !== "") return true
  if (s.vatNumber && s.vatNumber.trim() !== "") return true
  return false
}

function getSubjectDisplayName(subject: Subject): string {
  if (subject.companyName && subject.companyName.trim() !== "") {
    return subject.companyName
  }
  const fullName = `${subject.firstName ?? ""} ${subject.lastName ?? ""}`.trim()
  return fullName || "Soggetto senza nome"
}

function getSubjectInitials(subject: Subject): string {
  if (subject.companyName && subject.companyName.trim() !== "") {
    return subject.companyName.trim().slice(0, 2).toUpperCase()
  }
  const f = subject.firstName?.[0] ?? ""
  const l = subject.lastName?.[0] ?? ""
  return (f + l).toUpperCase() || "SG"
}

function getLinkedClientsCount(subject: Subject): number {
  const s = subject as Subject & {
    clients?: unknown[]
    _count?: { clients?: number }
  }
  if (Array.isArray(s.clients)) return s.clients.length
  if (typeof s._count?.clients === "number") return s._count.clients
  return 0
}

export default function Page() {
  const { t } = useTranslation()
  const router = useRouter()
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [query, setQuery] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState<SubjectFilterType>("all")

  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [editOpen, setEditOpen] = useState(false)

  const loadSubjects = async () => {
    setLoading(true)
    try {
      const res = await fetchSubjects(page, limit, query)
      const data = Array.isArray(res.data) ? res.data : []
      setSubjects(data)
      setTotalPages(res.meta?.totalPages ?? 1)
      setTotal(res.meta?.total ?? data.length)
    } catch (error) {
      console.error(t("clients.error.loadingClients"), error)
      setSubjects([])
    } finally {
      setLoading(false)
    }
  }

  // Debounce della ricerca server-side
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1)
      setQuery(searchTerm)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchTerm])

  useEffect(() => {
    loadSubjects()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, query])

  // Metriche dashboard sui dati caricati
  const stats = useMemo(() => {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    let businessCount = 0
    let privateCount = 0
    let newThisMonth = 0
    let linkedSubjects = 0
    let totalLinkedClients = 0

    subjects.forEach((subject) => {
      if (isBusinessSubject(subject)) businessCount++
      else privateCount++

      if (subject.createdAt) {
        const created = new Date(subject.createdAt)
        if (
          !isNaN(created.getTime()) &&
          created.getMonth() === currentMonth &&
          created.getFullYear() === currentYear
        ) {
          newThisMonth++
        }
      }

      const linkedCount = getLinkedClientsCount(subject)
      if (linkedCount > 0) {
        linkedSubjects++
        totalLinkedClients += linkedCount
      }
    })

    const businessRate =
      subjects.length > 0
        ? Math.round((businessCount / subjects.length) * 100)
        : 0
    const linkedRate =
      subjects.length > 0
        ? Math.round((linkedSubjects / subjects.length) * 100)
        : 0

    return {
      businessCount,
      privateCount,
      newThisMonth,
      linkedSubjects,
      totalLinkedClients,
      businessRate,
      linkedRate,
    }
  }, [subjects])

  // Ultimi 5 soggetti aggiunti
  const recentSubjects = useMemo(() => {
    return [...subjects]
      .sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0
        return dateB - dateA
      })
      .slice(0, 5)
  }, [subjects])

  // Filtro locale aggiuntivo (tipo + ricerca immediata)
  const filteredSubjects = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()

    return subjects.filter((subject) => {
      const isBusiness = isBusinessSubject(subject)

      if (filterType === "business" && !isBusiness) return false
      if (filterType === "private" && isBusiness) return false

      if (!q) return true

      return (
        (subject.firstName?.toLowerCase() ?? "").includes(q) ||
        (subject.lastName?.toLowerCase() ?? "").includes(q) ||
        (subject.companyName?.toLowerCase() ?? "").includes(q) ||
        (subject.taxCode?.toLowerCase() ?? "").includes(q)
      )
    })
  }, [subjects, searchTerm, filterType])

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
                  <BreadcrumbLink href="/subjects">Soggetti</BreadcrumbLink>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        {isTrulyEmpty ? (
          <EmptySubject />
        ) : (
          <div className="space-y-6 p-5">
            {/* Header della Dashboard */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Soggetti</h1>
                <p className="text-muted-foreground">
                  Panoramica anagrafiche, aziende e collegamenti con i clienti
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={loadSubjects}
                  disabled={loading}
                >
                  <RefreshCw
                    className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
                  />
                  Aggiorna
                </Button>
                 <Button onClick={() => router.push("/subjects/new")} className="w-full sm:w-auto">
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
                    Totale Soggetti
                  </CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{total}</div>
                  <p className="text-xs text-muted-foreground">
                    {subjects.length} caricati in questa pagina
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
                    {stats.businessRate}% società o ditte
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Con clienti associati
                  </CardTitle>
                  <Link2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.linkedRate}%</div>
                  <p className="text-xs text-muted-foreground">
                    {stats.linkedSubjects} soggetti ({stats.totalLinkedClients}{" "}
                    associazioni)
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Layout principale: Tabella + Pannello Ultimi Soggetti */}
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Colonna Sinistra (2/3): Elenco e Filtri */}
              <div className="space-y-4 lg:col-span-2">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Cerca per nome, azienda o codice fiscale..."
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
                    <CardTitle>Elenco Soggetti</CardTitle>
                    <CardDescription>
                      {searchTerm
                        ? `Risultati per “${searchTerm}” (${filteredSubjects.length})`
                        : `${filteredSubjects.length} soggetti visualizzati`}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Tipo</TableHead>
                            <TableHead>Soggetto</TableHead>
                            <TableHead>P.IVA / Codice fiscale</TableHead>
                            <TableHead>Clienti associati</TableHead>
                            <TableHead>Data Creazione</TableHead>
                            <TableHead className="text-right">Azioni</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {loading ? (
                            <TableRow>
                              <TableCell
                                colSpan={6}
                                className="py-8 text-center text-muted-foreground"
                              >
                                Caricamento soggetti in corso...
                              </TableCell>
                            </TableRow>
                          ) : filteredSubjects.length === 0 ? (
                            <TableRow>
                              <TableCell
                                colSpan={6}
                                className="py-8 text-center text-muted-foreground"
                              >
                                Nessun soggetto trovato con i filtri attuali
                              </TableCell>
                            </TableRow>
                          ) : (
                            filteredSubjects.map((subject) => (
                              <SubjectItem subject={subject} key={subject.id} />
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>

                    <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
                      <div className="text-sm text-muted-foreground">
                        Totale: {total} soggetti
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

              {/* Colonna Destra (1/3): Ultimi soggetti e Ripartizione */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      Ultimi soggetti aggiunti
                    </CardTitle>
                    <CardDescription>
                      I 5 soggetti più recenti nella pagina
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {recentSubjects.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        Nessun soggetto recente disponibile.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {recentSubjects.map((subject) => {
                          const isBusiness = isBusinessSubject(subject)
                          const linkedCount = getLinkedClientsCount(subject)

                          return (
                            <div
                              key={subject.id}
                              className="flex items-start gap-3 border-b pb-3 last:border-0 last:pb-0"
                            >
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                {getSubjectInitials(subject)}
                              </div>
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="truncate text-sm font-medium leading-none">
                                    {getSubjectDisplayName(subject)}
                                  </p>
                                  <Badge
                                    variant="secondary"
                                    className="shrink-0 text-[10px]"
                                  >
                                    {isBusiness ? "Azienda" : "Privato"}
                                  </Badge>
                                </div>
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                  <span>{formatDate(subject.createdAt)}</span>
                                  {linkedCount > 0 && (
                                    <span className="flex items-center gap-1">
                                      <Link2 className="h-3 w-3" />
                                      {linkedCount}{" "}
                                      {linkedCount === 1 ? "cliente" : "clienti"}
                                    </span>
                                  )}
                                </div>
                                {subject.taxCode && (
                                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                                    {subject.taxCode}
                                  </p>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Ripartizione Tipologia */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      Ripartizione Soggetti
                    </CardTitle>
                    <CardDescription>
                      Proporzione sui dati caricati
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span>Aziende / Società</span>
                        <span className="font-medium">
                          {stats.businessRate}%
                        </span>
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
                        <span>Persone fisiche</span>
                        <span className="font-medium">
                          {subjects.length > 0 ? 100 - stats.businessRate : 0}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full bg-muted-foreground/60 transition-all"
                          style={{
                            width: `${
                              subjects.length > 0 ? 100 - stats.businessRate : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            <SubjectModal
              isOpen={editOpen}
              setIsOpen={setEditOpen}
              subject={null}
              setSubject={setSubjects}
            />
          </div>
        )}
      </SidebarInset>
    </SidebarProvider>
  )
}