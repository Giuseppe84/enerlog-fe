"use client"

import { useMemo, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import {
  Banknote,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Eye,
  FileSignature,
  FileText,
  Receipt,
  TriangleAlert,
  User,
  type LucideIcon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { BarListCard, PieChartCard, type ChartSlice } from "@/components/charts"
import type { Order } from "@/types/order"
import { METHOD_LABELS } from "@/app/(app)/payments/page"

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

type Row = Record<string, any>
type Tone = "green" | "amber" | "red" | "blue" | "gray"

const TONES: Record<Tone, string> = {
  green: "border-transparent bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  amber: "border-transparent bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  red: "border-transparent bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  blue: "border-transparent bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  gray: "border-transparent bg-muted text-muted-foreground",
}

const num = (v: unknown) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

const money = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" })
const eur = (v: unknown) => money.format(num(v))

const fmtDate = (v?: string | null) => {
  if (!v) return "—"
  const d = new Date(v)
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" })
}

const personName = (x?: Row | null) =>
  x?.companyName || [x?.lastName, x?.firstName].filter(Boolean).join(" ") || "—"

const ORDER_STATUS: Record<Order["status"], { label: string; tone: Tone }> = {
  DRAFT: { label: "Bozza", tone: "gray" },
  PENDING: { label: "In attesa", tone: "amber" },
  IN_PROGRESS: { label: "In lavorazione", tone: "blue" },
  COMPLETED: { label: "Completato", tone: "green" },
  CANCELLED: { label: "Annullato", tone: "red" },
}

const PRACTICE_STATUS: Record<string, { label: string; tone: Tone }> = {
  DRAFT: { label: "Bozza", tone: "gray" },
  PENDING: { label: "In attesa", tone: "amber" },
  IN_PROGRESS: { label: "In lavorazione", tone: "blue" },
  COMPLETED: { label: "Completata", tone: "green" },
  DONE: { label: "Completata", tone: "green" },
  CLOSED: { label: "Chiusa", tone: "green" },
  CANCELLED: { label: "Annullata", tone: "red" },
}

const PRACTICE_TYPE: Record<string, string> = {
  GENERIC: "Generica",
  CONTO_TERMICO: "Conto Termico",
  APE: "APE",
  FV_CONNESSIONE: "FV connessione",
  ENEA: "ENEA",
  L10: "L10",
  PG_EL: "PG_EL",
  PG_CL: "PG_CL",
  PT_MET: "PT_MET",
}

const DONE_STATUSES = ["COMPLETED", "DONE", "CLOSED"]
const isDone = (p: Row) => DONE_STATUSES.includes(String(p.status ?? "").toUpperCase())
const isCancelled = (p: Row) => String(p.status ?? "").toUpperCase() === "CANCELLED"
const isOverdue = (p: Row) =>
  !!p.endDate && !isDone(p) && !isCancelled(p) && new Date(p.endDate).getTime() < Date.now()

// ---------------------------------------------------------------------------
// Componenti di supporto
// ---------------------------------------------------------------------------

function StatusBadge({ label, tone }: { label: string; tone: Tone }) {
  return (
    <Badge variant="outline" className={TONES[tone]}>
      {label}
    </Badge>
  )
}

function Kpi({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon
  label: string
  value: ReactNode
  hint?: ReactNode
}) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3 p-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="truncate text-xl font-semibold leading-tight">{value}</p>
          {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium">{children}</dd>
    </div>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>
}

function PracticeDetailModal({
  practice,
  onClose,
  onOpenDetail,
}: {
  practice: Row | null
  onClose: () => void
  onOpenDetail: (practice: Row) => void
}) {
  if (!practice) return null

  const st = PRACTICE_STATUS[String(practice.status ?? "").toUpperCase()]
  const overdue = isOverdue(practice)
  const title = practice.name ?? practice.title ?? "Pratica"
  const typeLabel = PRACTICE_TYPE[practice.type] ?? practice.type ?? practice.__group
  const propertyText = practice.property
    ? [practice.property.address, practice.property.city].filter(Boolean).join(", ") || "—"
    : null

  return (
    <Dialog open={practice !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[85vh] w-[calc(100vw-2rem)] max-w-lg flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b px-6 py-4 pr-12 text-left">
          <div className="flex min-w-0 items-start justify-between gap-2">
            <DialogTitle className="min-w-0 flex-1 break-words leading-snug">
              {title}
            </DialogTitle>
            {st && (
              <div className="shrink-0">
                <StatusBadge {...st} />
              </div>
            )}
          </div>
          <DialogDescription className="break-words">
            {practice.code ? `Codice ${practice.code} · ` : ""}
            {typeLabel}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-3">
          <dl className="min-w-0 divide-y text-sm">
            <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-3">
              <dt className="min-w-0 text-muted-foreground">Tipologia</dt>
              <dd className="min-w-0 break-words font-medium sm:col-span-2">{typeLabel}</dd>
            </div>
            <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-3">
              <dt className="min-w-0 text-muted-foreground">Soggetto</dt>
              <dd className="min-w-0 break-words font-medium sm:col-span-2">
                {practice.subject ? personName(practice.subject) : "—"}
              </dd>
            </div>
            {propertyText && (
              <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-3">
                <dt className="min-w-0 text-muted-foreground">Immobile</dt>
                <dd className="min-w-0 break-words sm:col-span-2">{propertyText}</dd>
              </div>
            )}
            <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-3">
              <dt className="min-w-0 text-muted-foreground">Apertura</dt>
              <dd className="min-w-0 sm:col-span-2">{fmtDate(practice.startDate)}</dd>
            </div>
            <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-3">
              <dt className="min-w-0 text-muted-foreground">Scadenza</dt>
              <dd
                className={`min-w-0 sm:col-span-2 ${overdue ? "font-medium text-red-600" : ""}`}
              >
                {fmtDate(practice.endDate)}
                {overdue ? " (In ritardo)" : ""}
              </dd>
            </div>
            {practice.amount != null && (
              <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-3">
                <dt className="min-w-0 text-muted-foreground">Importo</dt>
                <dd className="min-w-0 font-semibold sm:col-span-2">
                  {eur(practice.amount)}
                </dd>
              </div>
            )}
          </dl>
        </div>

        <DialogFooter className="shrink-0 flex-wrap gap-2 border-t bg-muted/20 px-6 py-3.5 sm:justify-between">
          {practice.id ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onClose()
                onOpenDetail(practice)
              }}
              className="gap-1.5"
            >
              <ExternalLink className="h-4 w-4 shrink-0" />
              <span className="truncate">Apri pagina pratica</span>
            </Button>
          ) : (
            <span />
          )}
          <Button type="button" onClick={onClose}>
            Chiudi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

interface OrderDetailProps {
  order: Order
  /** Azioni da mostrare in alto a destra (es. menu Modifica / Elimina). */
  actions?: ReactNode
  /** Callback opzionale per aprire la pagina dedicata di una pratica. */
  onOpenPractice?: (practice: Row) => void
}

export function OrderDetail({ order, actions, onOpenPractice }: OrderDetailProps) {
  const router = useRouter()
  const o = order as Order & Row
  const [selectedPractice, setSelectedPractice] = useState<Row | null>(null)

  // Tutte le pratiche dell'ordine, con il gruppo di provenienza
  const practices = useMemo<Row[]>(
    () => [
      ...(o.practices ?? []).map((p: Row) => ({ ...p, __group: "Pratica" })),
      ...(o.ctPractices ?? []).map((p: Row) => ({ ...p, __group: "Conto Termico" })),
      ...(o.fvPractices ?? []).map((p: Row) => ({ ...p, __group: "Fotovoltaico" })),
    ],
    [o.practices, o.ctPractices, o.fvPractices],
  )

  const payments: Row[] = o.payments ?? []
  const invoices: Row[] = o.invoices ?? []
  const quote: Row | null = o.quote ?? o.quotes?.[0] ?? null

  // Avanzamento pratiche (le annullate non contano)
  const active = practices.filter((p) => !isCancelled(p))
  const doneCount = active.filter(isDone).length
  const practicesPct = active.length ? (doneCount / active.length) * 100 : 0
  const overdueCount = active.filter(isOverdue).length

  // Pagamenti
  const total = num(o.totalAmount)
  const paid = num(o.paidAmount)
  const remaining = Math.max(total - paid, 0)
  const paidPct = total > 0 ? (paid / total) * 100 : 0
  const payment: { label: string; tone: Tone } =
    paid <= 0
      ? { label: "Non pagato", tone: "red" }
      : total > 0 && paid >= total
        ? { label: "Pagato", tone: "green" }
        : { label: "Pagato parzialmente", tone: "amber" }

  // Fatturazione
  const invoicedTotal = invoices.reduce((s, i) => s + num(i.totalAmount ?? i.amount ?? i.total), 0)
  const invoicedPct = total > 0 ? (invoicedTotal / total) * 100 : 0

  // Date delle pratiche
  const starts = active.map((p) => p.startDate).filter(Boolean).map((d: string) => new Date(d).getTime())
  const ends = active.map((p) => p.endDate).filter(Boolean).map((d: string) => new Date(d).getTime())
  const firstStart = starts.length ? new Date(Math.min(...starts)).toISOString() : null
  const lastEnd = ends.length ? new Date(Math.max(...ends)).toISOString() : null

  const status = ORDER_STATUS[o.status] ?? { label: o.status, tone: "gray" as Tone }
  const client = o.client as Row | undefined

  const financialSlices: ChartSlice[] = [
    { name: "Incassato", value: paid, color: "#10b981" },
    { name: "Da saldare", value: remaining, color: "#f59e0b" },
  ]

  const progressItems: ChartSlice[] = [
    { name: "Pratiche completate", value: Math.round(practicesPct * 10) / 10, color: "#2563eb" },
    { name: "Incassato su totale", value: Math.round(paidPct * 10) / 10, color: "#10b981" },
    { name: "Fatturato su totale", value: Math.round(invoicedPct * 10) / 10, color: "#8b5cf6" },
  ]

  const handleOpenPracticeDetail = (practice: Row) => {
    if (onOpenPractice) {
      onOpenPractice(practice)
      return
    }
    if (practice.id) {
      router.push(`/practices/${practice.id}`)
    }
  }

  return (
    <div className="space-y-6">
      {/* Intestazione */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Ordine {o.code}</h1>
            <StatusBadge {...status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {client ? `${personName(client)} · ` : ""}creato il {fmtDate(o.createdAt)}
          </p>
        </div>
        {actions}
      </div>

      {/* Card unica riepilogo economico + KPI pratiche */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-9">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Riepilogo economico ordine</CardTitle>
            <CardDescription>
              Totale ordine, quota incassata e residuo da saldare
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
            <div className="md:col-span-4">
              <PieChartCard
                title=""
                data={financialSlices}
                innerRadius={54}
                outerRadius={78}
                height={180}
                emptyText="Nessun importo disponibile"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:col-span-8">
              <div className="rounded-lg border p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Totale ordine</span>
                  <Banknote className="h-4 w-4 text-primary" />
                </div>
                <p className="mt-2 text-xl font-semibold">{eur(total)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {paidPct.toFixed(0)}% incassato
                </p>
              </div>

              <div className="rounded-lg border p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Incassato</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="mt-2 text-xl font-semibold text-emerald-600">{eur(paid)}</p>
                <div className="mt-1.5">
                  <StatusBadge {...payment} />
                </div>
              </div>

              <div className="rounded-lg border p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Residuo</span>
                  <Receipt className="h-4 w-4 text-amber-500" />
                </div>
                <p className="mt-2 text-xl font-semibold text-amber-600">{eur(remaining)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {remaining === 0 && total > 0 ? "Saldato" : "Da incassare"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-3">
          <Kpi
            icon={ClipboardList}
            label="Pratiche completate"
            value={`${doneCount} / ${active.length}`}
            hint={
              overdueCount > 0 ? (
                <span className="inline-flex items-center gap-1 text-red-600">
                  <TriangleAlert className="h-3 w-3" /> {overdueCount} in ritardo
                </span>
              ) : (
                `${practicesPct.toFixed(0)}% completate`
              )
            }
          />
        </div>
      </div>

      {/* Avanzamento + cliente e date */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BarListCard
            title="Avanzamento"
            description="Stato di completamento, incasso e fatturazione dell'ordine (percentuali)."
            items={progressItems}
            total={100}
            icon={ClipboardList}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4" /> Cliente e date
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2">
              <InfoRow label="Cliente">{personName(client)}</InfoRow>
              {client?.email && <InfoRow label="Email">{client.email}</InfoRow>}
              {client?.phone && <InfoRow label="Telefono">{client.phone}</InfoRow>}
              <div className="my-1 border-t" />
              <InfoRow label="Creato il">{fmtDate(o.createdAt)}</InfoRow>
              <InfoRow label="Aggiornato il">{fmtDate(o.updatedAt)}</InfoRow>
              <InfoRow label="Prima pratica dal">{fmtDate(firstStart)}</InfoRow>
              <InfoRow label="Ultima scadenza">{fmtDate(lastEnd)}</InfoRow>
            </dl>
          </CardContent>
        </Card>
      </div>

      {/* Pratiche */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardList className="h-4 w-4" /> Pratiche associate
            <Badge variant="secondary">{practices.length}</Badge>
          </CardTitle>
          <CardDescription>
            Clicca su una pratica per aprirne il riepilogo o accedere alla pagina dedicata.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {practices.length === 0 ? (
            <Empty>Nessuna pratica associata a questo ordine.</Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pratica</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Soggetto / Immobile</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead>Scadenza</TableHead>
                  <TableHead className="text-right">Importo</TableHead>
                  <TableHead className="w-10 text-right" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {practices.map((p, i) => {
                  const st = PRACTICE_STATUS[String(p.status ?? "").toUpperCase()]
                  const overdue = isOverdue(p)
                  return (
                    <TableRow
                      key={p.id ?? i}
                      className="cursor-pointer"
                      onClick={() => setSelectedPractice(p)}
                    >
                      <TableCell>
                        <div className="font-medium">{p.name ?? p.title ?? "Pratica"}</div>
                        {p.code && <div className="text-xs text-muted-foreground">{p.code}</div>}
                      </TableCell>
                      <TableCell>{PRACTICE_TYPE[p.type] ?? p.type ?? p.__group}</TableCell>
                      <TableCell>
                        <div>{p.subject ? personName(p.subject) : "—"}</div>
                        {p.property && (
                          <div className="text-xs text-muted-foreground">
                            {[p.property.address, p.property.city].filter(Boolean).join(", ")}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {st ? (
                          <StatusBadge {...st} />
                        ) : (
                          <span className="text-muted-foreground">{p.status ?? "—"}</span>
                        )}
                      </TableCell>
                      <TableCell className={overdue ? "font-medium text-red-600" : undefined}>
                        {fmtDate(p.endDate)}
                        {overdue && <div className="text-xs">In ritardo</div>}
                      </TableCell>
                      <TableCell className="text-right">
                        {p.amount != null ? eur(p.amount) : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Eye className="ml-auto h-4 w-4 text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Pagamenti, fatture, preventivo */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Banknote className="h-4 w-4" /> Pagamenti
            </CardTitle>
            <StatusBadge {...payment} />
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <Empty>Nessun pagamento registrato.</Empty>
            ) : (
              <ul className="divide-y">
                {payments.map((p, i) => (
                  <li key={p.id ?? i} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium">{eur(p.amount)}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {fmtDate(p.paidAt ?? p.date ?? p.createdAt)}
                        {p.method ? ` · ${METHOD_LABELS[p.method] ?? p.method}` : ""}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
              Incassato {eur(paid)} su {eur(total)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-4 w-4" /> Fatture
            </CardTitle>
            <Badge variant="secondary">{invoices.length}</Badge>
          </CardHeader>
          <CardContent>
            {invoices.length === 0 ? (
              <Empty>Nessuna fattura emessa.</Empty>
            ) : (
              <ul className="divide-y">
                {invoices.map((inv, i) => (
                  <li key={inv.id ?? i} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium">{inv.number ?? inv.code ?? "Fattura"}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {fmtDate(inv.issuedAt ?? inv.date ?? inv.createdAt)}
                        {inv.status ? ` · ${inv.status}` : ""}
                      </div>
                    </div>
                    <span className="shrink-0 font-medium">
                      {eur(inv.totalAmount ?? inv.amount ?? inv.total)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
              Fatturato {eur(invoicedTotal)} su {eur(total)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSignature className="h-4 w-4" /> Preventivo
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!quote ? (
              <Empty>Nessun preventivo collegato a questo ordine.</Empty>
            ) : (
              <dl className="space-y-2">
                <InfoRow label="Numero">{quote.number ?? quote.code ?? "—"}</InfoRow>
                <InfoRow label="Stato">{quote.status ?? "—"}</InfoRow>
                <InfoRow label="Importo">
                  {eur(quote.totalAmount ?? quote.amount ?? quote.total)}
                </InfoRow>
                <InfoRow label="Data">
                  {fmtDate(quote.issuedAt ?? quote.date ?? quote.createdAt)}
                </InfoRow>
                {quote.validUntil && (
                  <InfoRow label="Valido fino al">{fmtDate(quote.validUntil)}</InfoRow>
                )}
              </dl>
            )}
          </CardContent>
        </Card>
      </div>

      <PracticeDetailModal
        practice={selectedPractice}
        onClose={() => setSelectedPractice(null)}
        onOpenDetail={handleOpenPracticeDetail}
      />
    </div>
  )
}