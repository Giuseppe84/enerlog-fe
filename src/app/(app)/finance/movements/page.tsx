"use client";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { MovementDialog } from "@/components/finance/movement-dialog";
import { MovementTable } from "@/components/finance/movement-table";
import { TransferDialog } from "@/components/finance/transfer-dialog";
import { deleteMovement, fetchAccounts, fetchCategories, fetchMovements } from "@/api/finance";
import { apiError, euro, num, periodRange, STATUS_LABELS, TYPE_LABELS } from "@/lib/finance";
import { useLoad } from "@/lib/use-load";
import type { Movement, MovementStatus, MovementType } from "@/types/finance";

const selectClass = "h-9 rounded-md border border-input bg-background px-2 text-sm";
const LIMIT = 25;

export default function MovementsPage() {
  const [range, setRange] = useState(() => periodRange(3));
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [type, setType] = useState<"" | MovementType>("");
  const [status, setStatus] = useState<"" | MovementStatus>("");
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const [dialog, setDialog] = useState<null | { type: "INCOME" | "EXPENSE"; movement: Movement | null }>(null);
  const [transferOpen, setTransferOpen] = useState(false);

  // La ricerca parte dopo una breve pausa nella digitazione
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(qInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [qInput]);

  const filter = useMemo(
    () => ({
      ...range, page, limit: LIMIT,
      ...(accountId && { accountId }), ...(categoryId && { categoryId }),
      ...(type && { type }), ...(status && { status }), ...(q && { q }),
    }),
    [range, page, accountId, categoryId, type, status, q],
  );
  const validRange = Boolean(range.from && range.to && range.from <= range.to);

  const accounts = useLoad(() => fetchAccounts(), []);
  const categories = useLoad(() => fetchCategories({ includeInactive: true }), []);
  const movements = useLoad(() => fetchMovements(filter), [JSON.stringify(filter)], validRange);

  // Ogni cambio di filtro riporta alla prima pagina
  const changing = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  const remove = async (m: Movement) => {
    const message = m.type === "TRANSFER" ? "Eliminare il giroconto? Verranno rimossi entrambi i movimenti." : "Eliminare questo movimento?";
    if (!window.confirm(message)) return;
    try {
      await deleteMovement(m.id);
      toast.success("Movimento eliminato");
      movements.reload();
    } catch (err) {
      toast.error(apiError(err, "Eliminazione non riuscita"));
    }
  };

  const summary = movements.data?.summary;
  const meta = movements.data?.meta;
  const activeAccounts = (accounts.data ?? []).filter((a) => a.isActive);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block"><BreadcrumbLink href="/finance">Bilancio</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem><BreadcrumbPage>Movimenti</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        <div className="space-y-6 p-4 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold">Movimenti</h1>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setDialog({ type: "INCOME", movement: null })}>Nuova entrata</Button>
              <Button variant="outline" onClick={() => setDialog({ type: "EXPENSE", movement: null })}>Nuova uscita</Button>
              <Button variant="outline" onClick={() => setTransferOpen(true)}>Giroconto</Button>
            </div>
          </div>

          <section className="grid gap-4 sm:grid-cols-3">
            {[
              { label: "Entrate", value: summary?.income, className: "text-emerald-600" },
              { label: "Uscite", value: summary?.expense, className: "text-rose-600" },
              { label: "Netto", value: summary?.net, className: num(summary?.net) < 0 ? "text-rose-600" : "" },
            ].map((s) => (
              <Card key={s.label}>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">{s.label}</CardTitle></CardHeader>
                <CardContent className={`text-2xl font-semibold tabular-nums ${s.className}`}>
                  {movements.loading ? "…" : euro.format(num(s.value))}
                </CardContent>
              </Card>
            ))}
          </section>

          <Card>
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Input type="date" className="h-9 w-40" aria-label="Dal" value={range.from}
                  onChange={(e) => changing(setRange)({ ...range, from: e.target.value })} />
                <Input type="date" className="h-9 w-40" aria-label="Al" value={range.to}
                  onChange={(e) => changing(setRange)({ ...range, to: e.target.value })} />
                <select className={selectClass} aria-label="Conto" value={accountId} onChange={(e) => changing(setAccountId)(e.target.value)}>
                  <option value="">Tutti i conti</option>
                  {(accounts.data ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
                <select className={selectClass} aria-label="Categoria" value={categoryId} onChange={(e) => changing(setCategoryId)(e.target.value)}>
                  <option value="">Tutte le categorie</option>
                  {(categories.data ?? []).filter((c) => !c.parentId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select className={selectClass} aria-label="Tipo" value={type} onChange={(e) => changing(setType)(e.target.value as "" | MovementType)}>
                  <option value="">Tutti i tipi</option>
                  {(Object.keys(TYPE_LABELS) as MovementType[]).map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
                </select>
                <select className={selectClass} aria-label="Stato" value={status} onChange={(e) => changing(setStatus)(e.target.value as "" | MovementStatus)}>
                  <option value="">Tutti gli stati</option>
                  {(Object.keys(STATUS_LABELS) as MovementStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
                <Input className="h-9 max-w-xs" placeholder="Cerca descrizione o controparte" value={qInput} onChange={(e) => setQInput(e.target.value)} />
              </div>
              {!validRange && <p role="alert" className="text-sm text-destructive">Scegli una data iniziale precedente a quella finale.</p>}
              {movements.error && <p role="alert" className="text-sm text-destructive">Impossibile caricare i movimenti. Cambia filtri o ricarica la pagina.</p>}
            </CardHeader>
            <CardContent className="space-y-4">
              <MovementTable
                rows={movements.data?.data ?? []}
                loading={movements.loading}
                onEdit={(m) => m.type !== "TRANSFER" && setDialog({ type: m.type as "INCOME" | "EXPENSE", movement: m })}
                onDelete={remove}
              />
              {meta && meta.total > 0 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{meta.total} movimenti, pagina {meta.page} di {meta.totalPages}</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Precedente</Button>
                    <Button size="sm" variant="outline" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>Successiva</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <MovementDialog
          open={dialog !== null}
          onOpenChange={(o) => !o && setDialog(null)}
          type={dialog?.type ?? "INCOME"}
          movement={dialog?.movement}
          accounts={activeAccounts}
          categories={(categories.data ?? []).filter((c) => c.isActive)}
          onSaved={() => {
            movements.reload();
            accounts.reload();
          }}
        />
        <TransferDialog
          open={transferOpen}
          onOpenChange={setTransferOpen}
          accounts={activeAccounts}
          onSaved={() => {
            movements.reload();
            accounts.reload();
          }}
        />
      </SidebarInset>
    </SidebarProvider>
  );
}