"use client"
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
// Adatta al tuo service: GET /invoices?from=YYYY-MM-DD&to=YYYY-MM-DD
import { fetchInvoices } from "@/api/invoices";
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

type Invoice = {
  id: string;
  fullNumber: string;
  type: string;
  status: string;
  issueDate: string;
  totalAmount: string | number; // i Decimal di Prisma arrivano come stringa
  paidAmount: string | number;
  client?: { firstName?: string | null; lastName?: string | null; companyName?: string | null };
};

const NOT_ISSUED = ["DRAFT", "CANCELLED"];
const PERIODS = [
  { months: 1, label: "Mese corrente" },
  { months: 3, label: "3 mesi" },
  { months: 6, label: "6 mesi" },
  { months: 12, label: "1 anno" },
  { months: 0, label: "Personalizzato" },
];
const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Bozza", ISSUED: "Emessa", PAID: "Pagata", CANCELLED: "Annullata",
};

const euro = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
const toDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const clientName = (i: Invoice) =>
  i.client?.companyName || [i.client?.firstName, i.client?.lastName].filter(Boolean).join(" ") || "-";

function periodRange(months: number) {
  const now = new Date();
  return {
    from: toDay(new Date(now.getFullYear(), now.getMonth() - months + 1, 1)),
    to: toDay(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
}

// Raggruppa per mese, includendo i mesi senza fatture
function byMonth(invoices: Invoice[], from: string, to: string) {
  const months = new Map<string, { month: string; count: number; total: number }>();
  const cursor = new Date(`${from.slice(0, 7)}-01T00:00:00`);
  while (toDay(cursor) <= to) {
    months.set(toDay(cursor).slice(0, 7), {
      month: cursor.toLocaleDateString("it-IT", { month: "short", year: "2-digit" }),
      count: 0,
      total: 0,
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  for (const i of invoices) {
    const m = months.get(i.issueDate.slice(0, 7));
    if (m) {
      m.count += 1;
      m.total += Number(i.totalAmount);
    }
  }
  return [...months.values()];
}

export default function InvoicesDashboard() {
  const { t } = useTranslation();
  const [period, setPeriod] = useState(12);
  const [range, setRange] = useState(() => periodRange(12));
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const validRange = Boolean(range.from && range.to && range.from <= range.to);

  useEffect(() => {
    if (!validRange) return;
    let active = true; // ignora le risposte superate
    setLoading(true);
    setError(false);
    fetchInvoices(range)
      .then((data: Invoice[]) => active && setInvoices(data))
      .catch(() => {
        if (!active) return;
        setInvoices([]);
        setError(true);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [range, validRange]);

  const issued = useMemo(
    () => invoices.filter((i) => i.type === "INVOICE" && !NOT_ISSUED.includes(i.status)),
    [invoices],
  );
  const chartData = useMemo(
    () => (validRange ? byMonth(issued, range.from, range.to) : []),
    [issued, range, validRange],
  );
  const total = issued.reduce((s, i) => s + Number(i.totalAmount), 0);
  const paid = issued.reduce((s, i) => s + Number(i.paidAmount), 0);

  const query = search.trim().toLowerCase();
const rows = [...invoices]
  .sort((a, b) => b.issueDate.localeCompare(a.issueDate))
  .filter((i) => `${i.fullNumber} ${clientName(i)}`.toLowerCase().includes(query))
  .slice(0, query ? undefined : 10);

  const selectPeriod = (months: number) => {
    setPeriod(months);
    if (months) setRange(periodRange(months));
  };

  const stats = [
    { label: t("invoices.count", "Fatture emesse"), value: issued.length },
    { label: t("invoices.total", "Importo totale"), value: euro.format(total) },
    { label: t("invoices.paid", "Incassato"), value: euro.format(paid) },
    { label: t("invoices.due", "Da incassare"), value: euro.format(total - paid) },
  ];

  const charts = [
    { key: "count", title: t("invoices.countByMonth", "Numero fatture per mese"), format: (v: number) => String(v) },
    { key: "total", title: t("invoices.totalByMonth", "Importo per mese"), format: (v: number) => euro.format(v) },
  ];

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
                  <BreadcrumbLink href="/subjects">
                    Ordini
                  </BreadcrumbLink>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t("invoices.title", "Fatture")}</h1>
        <div className="flex flex-wrap items-center gap-2">
          {PERIODS.map((p) => (
            <Button key={p.months} size="sm" variant={period === p.months ? "default" : "outline"} onClick={() => selectPeriod(p.months)}>
              {p.label}
            </Button>
          ))}
          {period === 0 &&
            (["from", "to"] as const).map((k) => (
              <Input
                key={k}
                type="date"
                className="w-40"
                aria-label={k === "from" ? "Dal" : "Al"}
                value={range[k]}
                onChange={(e) => setRange({ ...range, [k]: e.target.value })}
              />
            ))}
        </div>
      </div>

      {error && <p role="alert" className="text-destructive">Impossibile caricare le fatture. Cambia periodo o ricarica la pagina.</p>}
      {!validRange && <p role="alert" className="text-destructive">Scegli una data iniziale precedente a quella finale.</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{s.label}</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold tabular-nums">{loading ? "…" : s.value}</CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {charts.map((c) => (
          <Card key={c.key}>
            <CardHeader>
              <CardTitle className="text-base">{c.title}</CardTitle>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} width={60} />
                  <Tooltip formatter={(v) => [c.format(Number(v)), c.title]} />
                  {/* con shadcn v3 usa hsl(var(--primary)) */}
                  <Bar dataKey={c.key} fill="var(--primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-base">{t("invoices.latest", "Ultime fatture")}</CardTitle>
          <Input className="max-w-xs" placeholder="Cerca per numero o cliente" value={search} onChange={(e) => setSearch(e.target.value)} />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Numero</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Stato</TableHead>
                <TableHead className="text-right">Totale</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="font-medium">
  <Link href={`/invoices/${i.id}`} className="underline-offset-4 hover:underline">{i.fullNumber}</Link>
</TableCell>
                  <TableCell>{new Date(i.issueDate).toLocaleDateString("it-IT")}</TableCell>
                  <TableCell>{clientName(i)}</TableCell>
                  <TableCell>{t(`invoices.status.${i.status}`, STATUS_LABELS[i.status] ?? i.status)}</TableCell>
                  <TableCell className="text-right tabular-nums">{euro.format(Number(i.totalAmount))}</TableCell>
                </TableRow>
              ))}
              {!loading && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    Nessuna fattura trovata. Prova un altro periodo o un'altra ricerca.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
            </SidebarInset>
    </SidebarProvider>
  );
}