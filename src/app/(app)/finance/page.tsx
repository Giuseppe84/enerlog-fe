"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bar, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { MovementTable } from "@/components/finance/movement-table";
import { fetchAccounts, fetchBalances, fetchByCategory, fetchMovements, fetchSummary, fetchTrend } from "@/api/finance";
import {
  ACCOUNT_TYPE_LABELS, BALANCE_COLOR, euro, EXPENSE_COLOR, INCOME_COLOR, monthLabel, num, PALETTE, periodRange,
} from "@/lib/finance";
import { useLoad } from "@/lib/use-load";
import type { CategoryKind } from "@/types/finance";

const PERIODS = [
  { months: 1, label: "Mese corrente" },
  { months: 3, label: "3 mesi" },
  { months: 6, label: "6 mesi" },
  { months: 12, label: "1 anno" },
  { months: 0, label: "Personalizzato" },
];
const selectClass = "h-8 rounded-md border border-input bg-background px-2 text-sm";

export default function FinanceDashboard() {
  const [period, setPeriod] = useState(12);
  const [range, setRange] = useState(() => periodRange(12));
  const [accountId, setAccountId] = useState("");
  const [kind, setKind] = useState<CategoryKind>("EXPENSE");

  const validRange = Boolean(range.from && range.to && range.from <= range.to);
  const params = useMemo(() => ({ ...range, ...(accountId && { accountId }) }), [range, accountId]);
  const deps = [range.from, range.to, accountId];

  const accounts = useLoad(() => fetchAccounts(), []);
  const balances = useLoad(() => fetchBalances(), []);
  const summary = useLoad(() => fetchSummary(params), deps, validRange);
  const trend = useLoad(() => fetchTrend(params), deps, validRange);
  const byCategory = useLoad(() => fetchByCategory({ ...params, kind }), [...deps, kind], validRange);
  const recent = useLoad(() => fetchMovements({ ...params, limit: 8 }), deps, validRange);

  const selectPeriod = (months: number) => {
    setPeriod(months);
    if (months) setRange(periodRange(months));
  };

  const chartData = (trend.data?.months ?? []).map((m) => ({ ...m, label: monthLabel(m.month) }));
  const pieData = (byCategory.data?.items ?? []).map((i, index) => ({
    name: i.name, value: num(i.total), percentage: i.percentage, color: i.color ?? PALETTE[index % PALETTE.length],
  }));
  const failed = [balances, summary, trend, byCategory, recent].some((r) => r.error);

  const stats = [
    { label: "Entrate", value: summary.data?.income, className: "text-emerald-600" },
    { label: "Uscite", value: summary.data?.expense, className: "text-rose-600" },
    { label: "Risultato del periodo", value: summary.data?.net, className: num(summary.data?.net) < 0 ? "text-rose-600" : "" },
  ];

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem><BreadcrumbPage>Bilancio</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        <div className="space-y-6 p-4 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold">Bilancio</h1>
            <Button asChild><Link href="/finance/movements">Movimenti</Link></Button>
          </div>

          {failed && <p role="alert" className="text-destructive">Alcuni dati non si sono caricati. Ricarica la pagina o cambia periodo.</p>}

          {/* Saldi: non dipendono dal periodo */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-primary/40">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Saldo totale</CardTitle></CardHeader>
              <CardContent className="text-2xl font-semibold tabular-nums">
                {balances.loading ? "…" : euro.format(num(balances.data?.total))}
              </CardContent>
            </Card>
            {(balances.data?.accounts ?? []).map((a) => (
              <Card key={a.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: a.color ?? "#94a3b8" }} />
                    {a.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-semibold tabular-nums ${num(a.balance) < 0 ? "text-rose-600" : ""}`}>
                    {euro.format(num(a.balance))}
                  </div>
                  <div className="text-xs text-muted-foreground">{ACCOUNT_TYPE_LABELS[a.type]}</div>
                </CardContent>
              </Card>
            ))}
          </section>

          {/* Filtri del periodo */}
          <section className="flex flex-wrap items-center gap-2">
            {PERIODS.map((p) => (
              <Button key={p.months} size="sm" variant={period === p.months ? "default" : "outline"} onClick={() => selectPeriod(p.months)}>
                {p.label}
              </Button>
            ))}
            {period === 0 &&
              (["from", "to"] as const).map((k) => (
                <Input key={k} type="date" className="h-8 w-40" aria-label={k === "from" ? "Dal" : "Al"}
                  value={range[k]} onChange={(e) => setRange({ ...range, [k]: e.target.value })} />
              ))}
            <select className={selectClass} aria-label="Conto" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              <option value="">Tutti i conti</option>
              {(accounts.data ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            {!validRange && <span role="alert" className="text-sm text-destructive">Scegli una data iniziale precedente a quella finale.</span>}
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            {stats.map((s) => (
              <Card key={s.label}>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">{s.label}</CardTitle></CardHeader>
                <CardContent className={`text-2xl font-semibold tabular-nums ${s.className}`}>
                  {summary.loading ? "…" : euro.format(num(s.value))}
                </CardContent>
              </Card>
            ))}
          </section>

          {/* Andamento mensile */}
          <Card>
            <CardHeader><CardTitle className="text-base">Andamento mensile</CardTitle></CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" fontSize={12} />
                  <YAxis fontSize={12} width={70} tickFormatter={(v) => euro.format(Number(v)).replace(",00", "")} />
                  <Tooltip formatter={(v, name) => [euro.format(Number(v)), name]} />
                  <Legend />
                  <Bar dataKey="income" name="Entrate" fill={INCOME_COLOR} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Uscite" fill={EXPENSE_COLOR} radius={[4, 4, 0, 0]} />
                  <Line type="monotone" dataKey="balance" name="Saldo progressivo" stroke={BALANCE_COLOR} strokeWidth={2} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Per categoria */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base">Ripartizione per categoria</CardTitle>
              <div className="flex gap-2">
                <Button size="sm" variant={kind === "EXPENSE" ? "default" : "outline"} onClick={() => setKind("EXPENSE")}>Uscite</Button>
                <Button size="sm" variant={kind === "INCOME" ? "default" : "outline"} onClick={() => setKind("INCOME")}>Entrate</Button>
              </div>
            </CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-2">
              {pieData.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground md:col-span-2">
                  {byCategory.loading ? "Caricamento…" : "Nessun movimento in questo periodo."}
                </p>
              ) : (
                <>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={2}>
                          {pieData.map((d) => <Cell key={d.name} fill={d.color} />)}
                        </Pie>
                        <Tooltip formatter={(v) => euro.format(Number(v))} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="space-y-2 text-sm">
                    {pieData.map((d) => (
                      <li key={d.name} className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                          {d.name}
                        </span>
                        <span className="tabular-nums">
                          {euro.format(d.value)} <span className="text-muted-foreground">({d.percentage}%)</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </CardContent>
          </Card>

          {/* Ultimi movimenti */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Ultimi movimenti</CardTitle>
              <Button variant="link" asChild><Link href="/finance/movements">Vedi tutti</Link></Button>
            </CardHeader>
            <CardContent>
              <MovementTable rows={recent.data?.data ?? []} loading={recent.loading} />
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}