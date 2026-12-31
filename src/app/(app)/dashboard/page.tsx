

"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, CircleAlert } from "lucide-react";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { fetchOverview } from "@/api/dashboard";
import { euro, num } from "@/lib/finance";
import { useLoad } from "@/lib/use-load";
import { fetchWeather, WEATHER_LOCATION } from "@/lib/weather";
import type { DashboardEvent } from "@/types/dashboard";

// Percorsi delle pagine di dettaglio: adegua ai tuoi
const HREF = {
  practice: (id: string) => `/practices/${id}`,
  order: (id: string) => `/orders/${id}`,
};

const PRACTICE_STATUS: Record<string, string> = {
  DRAFT: "Bozza", PLANNED: "Pianificata", IN_PROGRESS: "In lavorazione", SUSPENDED: "Sospesa",
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function greeting(date: Date) {
  const h = date.getHours();
  if (h >= 5 && h < 13) return "Buongiorno";
  if (h >= 13 && h < 18) return "Buon pomeriggio";
  return "Buonasera";
}

// Data e ora aggiornate ogni 30 secondi; vuote finché la pagina non è montata (evita differenze col server)
function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const rtf = new Intl.RelativeTimeFormat("it", { numeric: "auto" });
function ago(iso: string, now: Date | null) {
  if (!now) return "";
  const seconds = (new Date(iso).getTime() - now.getTime()) / 1000;
  const abs = Math.abs(seconds);
  if (abs < 60) return "adesso";
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), "hour");
  return rtf.format(Math.round(seconds / 86400), "day");
}

const shortDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("it-IT", { day: "numeric", month: "short", timeZone: "UTC" }) : "";

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>;
}

function Kpi({ label, value, hint, href }: { label: string; value: string; hint?: string; href: string }) {
  return (
    <Link href={href} className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      <Card className="h-full transition-colors hover:bg-accent/40">
        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle></CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold tabular-nums">{value}</div>
          {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
        </CardContent>
      </Card>
    </Link>
  );
}

function EventRow({ e, now, mode }: { e: DashboardEvent; now: Date | null; mode: "recent" | "upcoming" }) {
  return (
    <li className="flex items-start gap-3 py-3">
      <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: e.type?.color ?? "var(--muted-foreground)" }} />
      <div className="min-w-0 flex-1">
        <Link href={HREF.practice(e.practice.id)} className="font-medium hover:underline">{e.name}</Link>
        <p className="truncate text-sm text-muted-foreground">{[e.practice.name, e.client].filter(Boolean).join(", ")}</p>
      </div>
      <span className="shrink-0 text-xs text-muted-foreground">
        {mode === "recent" ? ago(e.createdAt, now) : shortDate(e.date)}
      </span>
    </li>
  );
}

export default function DashboardPage() {
  const now = useNow();
  const overview = useLoad(fetchOverview, []);
  const weather = useLoad(fetchWeather, []);

  // Aggiorna i dati ogni 5 minuti
  useEffect(() => {
    const t = setInterval(overview.reload, 300_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const d = overview.data;
  const name = d?.me?.firstName;
  const W = weather.data;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem><BreadcrumbPage>Dashboard</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        <div className="space-y-6 p-4 md:p-6">
          {/* Saluto, data, ora e meteo */}
          <section className="flex flex-wrap items-center justify-between gap-6">
            <div>
              <h1 className="min-h-10">{now ? `${greeting(now)}${name ? `, ${name}` : ""}` : "\u00A0"}</h1>
              <p className="mt-1 text-muted-foreground">
                {now ? capitalize(now.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" })) : "\u00A0"}
                {now && <span className="ml-3 font-medium tabular-nums text-foreground">{now.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}</span>}
              </p>
            </div>
            <div className="flex items-center gap-4 rounded-xl border bg-card px-5 py-3" aria-live="polite">
              {W ? (
                <>
                  <W.Icon className="size-9 text-primary" aria-hidden="true" />
                  <div>
                    <div className="text-2xl font-semibold tabular-nums">{W.temperature}°</div>
                    <div className="text-sm text-muted-foreground">{W.label}, {WEATHER_LOCATION.name}</div>
                  </div>
                  <div className="text-sm text-muted-foreground tabular-nums">
                    <div>Max {W.max}°</div>
                    <div>Min {W.min}°</div>
                  </div>
                </>
              ) : (
                <span className="text-sm text-muted-foreground">{weather.error ? "Meteo non disponibile" : "Meteo…"}</span>
              )}
            </div>
          </section>

          {overview.error && (
            <p role="alert" className="text-destructive">Impossibile caricare i dati della dashboard. Ricarica la pagina.</p>
          )}

          {/* Indicatori */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi label="Da incassare" href="/orders" value={d ? euro.format(num(d.toCollect.total)) : "…"}
              hint={d ? `${d.toCollect.count} ${d.toCollect.count === 1 ? "ordine" : "ordini"} con residuo` : undefined} />
            <Kpi label="Pagamenti in attesa" href="/payments" value={d ? euro.format(num(d.pendingPayments.total)) : "…"}
              hint={d ? `${d.pendingPayments.count} ${d.pendingPayments.count === 1 ? "pagamento" : "pagamenti"}` : undefined} />
            <Kpi label="Pratiche in corso" href="/practices" value={d ? String(d.practices.openCount) : "…"}
              hint={d?.practices.byStatus.map((s) => `${s.count} ${(PRACTICE_STATUS[s.status] ?? s.status).toLowerCase()}`).join(", ")} />
            <Kpi label="Saldo dei conti" href="/finance" value={d ? euro.format(num(d.finance.balance)) : "…"}
              hint={d ? `Questo mese: entrate ${euro.format(num(d.finance.monthIncome))}, uscite ${euro.format(num(d.finance.monthExpense))}` : undefined} />
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Urgenze */}
            <Card>
              <CardHeader><CardTitle className="text-base">Urgenze</CardTitle></CardHeader>
              <CardContent>
                {!d ? <Empty>Caricamento…</Empty> : d.urgent.length === 0 ? (
                  <Empty>Nessuna urgenza: tutto in ordine.</Empty>
                ) : (
                  <ul className="divide-y">
                    {d.urgent.slice(0, 8).map((u) => (
                      <li key={u.id} className="flex items-start gap-3 py-3">
                        {u.severity === "critical"
                          ? <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-label="Critica" />
                          : <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-500" aria-label="Da controllare" />}
                        <div className="min-w-0 flex-1">
                          <Link href={u.href} className="font-medium hover:underline">{u.title}</Link>
                          <p className="truncate text-sm text-muted-foreground">{u.subtitle}</p>
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground">{shortDate(u.date)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {d && d.urgent.length > 8 && <p className="pt-2 text-sm text-muted-foreground">e altre {d.urgent.length - 8}</p>}
              </CardContent>
            </Card>

            {/* Pratiche in corso */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Pratiche in corso</CardTitle>
                <Link href="/practices" className="text-sm text-primary hover:underline">Vedi tutte</Link>
              </CardHeader>
              <CardContent>
                {!d ? <Empty>Caricamento…</Empty> : d.practices.items.length === 0 ? (
                  <Empty>Nessuna pratica in corso.</Empty>
                ) : (
                  <ul className="divide-y">
                    {d.practices.items.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <Link href={HREF.practice(p.id)} className="font-medium hover:underline">{p.name}</Link>
                          <p className="truncate text-sm text-muted-foreground">{[p.client, p.service].filter(Boolean).join(", ")}</p>
                        </div>
                        <Badge variant="secondary" className="shrink-0">{PRACTICE_STATUS[p.status] ?? p.status}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Da incassare */}
            <Card>
              <CardHeader><CardTitle className="text-base">Da incassare</CardTitle></CardHeader>
              <CardContent>
                {!d ? <Empty>Caricamento…</Empty> : d.toCollect.items.length === 0 ? (
                  <Empty>Nessun ordine con residuo da incassare.</Empty>
                ) : (
                  <ul className="divide-y">
                    {d.toCollect.items.map((o) => (
                      <li key={o.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <Link href={HREF.order(o.id)} className="font-medium hover:underline">Ordine {o.code}</Link>
                          <p className="truncate text-sm text-muted-foreground">{o.client}</p>
                        </div>
                        <span className="shrink-0 font-medium tabular-nums">{euro.format(num(o.residual))}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {d && d.toCollect.count > d.toCollect.items.length && (
                  <p className="pt-2 text-sm text-muted-foreground">Mostrati i 5 più vecchi su {d.toCollect.count}.</p>
                )}
              </CardContent>
            </Card>

            {/* Prossimi eventi */}
            <Card>
              <CardHeader><CardTitle className="text-base">Prossimi eventi</CardTitle></CardHeader>
              <CardContent>
                {!d ? <Empty>Caricamento…</Empty> : d.upcomingEvents.length === 0 ? (
                  <Empty>Nessun evento in programma.</Empty>
                ) : (
                  <ul className="divide-y">{d.upcomingEvents.map((e) => <EventRow key={e.id} e={e} now={now} mode="upcoming" />)}</ul>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Ultime attività */}
          <Card>
            <CardHeader><CardTitle className="text-base">Ultime attività</CardTitle></CardHeader>
            <CardContent>
              {!d ? <Empty>Caricamento…</Empty> : d.latestEvents.length === 0 ? (
                <Empty>Ancora nessuna attività registrata.</Empty>
              ) : (
                <ul className="divide-y">{d.latestEvents.map((e) => <EventRow key={e.id} e={e} now={now} mode="recent" />)}</ul>
              )}
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}