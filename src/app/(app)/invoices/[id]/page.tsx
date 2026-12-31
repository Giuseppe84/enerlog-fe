"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { deleteInvoice, fetchInvoiceById, updateInvoice } from "@/api/invoices";
import type { Invoice } from "@/types/invoice";


const TYPE_LABELS: Record<string, string> = {
  INVOICE: "Fattura", CREDIT_NOTE: "Nota di credito", PROFORMA: "Proforma",
};
const euro = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
// Le date sono salvate a mezzanotte UTC: si formattano in UTC per non slittare di giorno
const day = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString("it-IT", { timeZone: "UTC" }) : "-";

// Dati di chi emette la fattura: compila i campi (quelli vuoti non vengono mostrati)
const ISSUER = {
  name: "",
  address: "",
  city: "",
  vatNumber: "",
  taxCode: "",
  email: "",
};


type InvoiceStatus = "DRAFT" | "ISSUED" | "PAID" | "CANCELLED";

const STATUS_LABELS: Record<InvoiceStatus, string> = {
  DRAFT: "Bozza",
  ISSUED: "Emessa",
  PAID: "Pagata",
  CANCELLED: "Annullata",
};


const fullName = (o?: { companyName?: string | null; firstName?: string | null; lastName?: string | null }) =>
  o?.companyName || [o?.firstName, o?.lastName].filter(Boolean).join(" ");

function Meta({ label, children, alert }: { label: string; children?: string | null; alert?: boolean }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={`font-medium ${alert ? "text-destructive" : ""}`}>{children || "-"}</div>
    </div>
  );
}

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setInvoice(await fetchInvoiceById(id));
    } catch (err: any) {
      setError(err.response?.status === 404 ? "Fattura non trovata." : "Impossibile caricare la fattura.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: () => Promise<unknown>, failure: string) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err: any) {
      setError(err.response?.data?.message ?? failure);
      setBusy(false);
      return false;
    }
    setBusy(false);
    return true;
  };

  const changeStatus = async (status: InvoiceStatus, paidAmount?: number) => {
    const ok = await run(() => updateInvoice(id, { status, ...(paidAmount !== undefined && { paidAmount }) }), "Aggiornamento non riuscito.");
    if (ok) load();
  };

  const remove = async () => {
    if (!window.confirm("Eliminare definitivamente questa bozza?")) return;
    if (await run(() => deleteInvoice(id), "Eliminazione non riuscita.")) router.push("/invoices");
  };

  const total = Number(invoice?.totalAmount ?? 0);
  const paid = Number(invoice?.paidAmount ?? 0);
  const overdue = Boolean(
    invoice?.dueDate && invoice.status === "ISSUED" && paid < total && new Date(invoice.dueDate) < new Date(),
  );
  const p = invoice?.billingProfile;
  const subtotal = Number(invoice?.subtotal ?? 0);
  const tax = Number(invoice?.taxAmount ?? 0);
  const fund = Number(invoice?.pensionFundAmount ?? 0);
  const stamp = Number(invoice?.stampDutyAmount ?? 0);
  const withholding = Number(invoice?.withholdingAmount ?? 0);
  const issuerLines = [ISSUER.address, ISSUER.city].filter(Boolean);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 items-center gap-2 px-4 print:hidden">
          <SidebarTrigger />
          <Link href="/invoices" className="text-sm text-muted-foreground">Fatture</Link>
        </header>

        <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
          {loading && <p className="text-muted-foreground">Caricamento...</p>}
          {error && <p role="alert" className="text-destructive print:hidden">{error}</p>}

          {invoice && (
            <>
              {/* Barra operativa: non fa parte del documento */}
              <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                <div className="flex items-center gap-2">
                  <Badge variant={invoice.status === "CANCELLED" ? "destructive" : "secondary"}>
                    {STATUS_LABELS[invoice.status] ?? invoice.status}
                  </Badge>
                  {overdue && <Badge variant="destructive">Scaduta</Badge>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={() => window.print()}>Stampa</Button>
                  {invoice.status === "DRAFT" && (
                    <>
                      <Button disabled={busy} onClick={() => changeStatus("ISSUED")}>Emetti</Button>
                      <Button variant="outline" disabled={busy} onClick={remove}>Elimina bozza</Button>
                    </>
                  )}
                  {invoice.status === "ISSUED" && paid < total && (
                    <Button disabled={busy} onClick={() => changeStatus("PAID", total)}>Segna come pagata</Button>
                  )}
                  {(invoice.status === "ISSUED" || invoice.status === "PAID") && (
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => window.confirm("Annullare la fattura?") && changeStatus("CANCELLED")}
                    >
                      Annulla fattura
                    </Button>
                  )}
                </div>
              </div>

              {/* Documento */}
              <article className="space-y-8 rounded-lg border bg-card p-6 shadow-sm md:p-10 print:border-0 print:p-0 print:shadow-none">
                {/* 1. Intestazione: emittente e identificativo */}
                <header className="flex flex-wrap items-start justify-between gap-6">
                  <div className="text-sm">
                    {ISSUER.name && <div className="text-base font-semibold">{ISSUER.name}</div>}
                    {issuerLines.map((l) => <div key={l}>{l}</div>)}
                    {ISSUER.vatNumber && <div>P.IVA {ISSUER.vatNumber}</div>}
                    {ISSUER.taxCode && <div>C.F. {ISSUER.taxCode}</div>}
                    {ISSUER.email && <div>{ISSUER.email}</div>}
                  </div>
                  <div className="text-right">
                    <div className="text-sm uppercase tracking-widest text-muted-foreground">
                      {TYPE_LABELS[invoice.type] ?? invoice.type}
                    </div>
                    <div className="text-3xl font-bold tabular-nums">n. {invoice.fullNumber}</div>
                    <div className="text-sm text-muted-foreground">del {day(invoice.issueDate)}</div>
                  </div>
                </header>

                {/* 2. Destinatario */}
                <section>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Spett.le</div>
                  <div className="text-lg font-semibold">{fullName(p) || fullName(invoice.client)}</div>
                  {p && (
                    <div className="text-sm">
                      <div>{p.address}</div>
                      <div>{p.postalCode} {p.city} ({p.province}){p.country && p.country !== "IT" ? `, ${p.country}` : ""}</div>
                      {p.vatNumber && <div>P.IVA {p.vatNumber}</div>}
                      {p.taxId && <div>C.F. {p.taxId}</div>}
                      {p.pecEmail && <div>PEC {p.pecEmail}</div>}
                      {p.sdiCode && <div>Codice destinatario SDI {p.sdiCode}</div>}
                    </div>
                  )}
                </section>

                {/* 3. Riferimenti */}
                <section className="grid grid-cols-2 gap-4 border-y py-4 text-sm md:grid-cols-4">
                  <Meta label="Data fattura">{day(invoice.issueDate)}</Meta>
                  <Meta label="Scadenza" alert={overdue}>{day(invoice.dueDate)}</Meta>
                  <Meta label="Ordine">{invoice.order?.code}</Meta>
                  <Meta label="Pagamento">{paid >= total && total > 0 ? "Saldata" : paid > 0 ? "Parziale" : "Da saldare"}</Meta>
                </section>

                {/* 4. Dettaglio righe */}
                <section className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Descrizione</TableHead>
                        <TableHead className="text-right">Qtà</TableHead>
                        <TableHead className="text-right">Prezzo</TableHead>
                        <TableHead className="text-right">IVA %</TableHead>
                        <TableHead className="text-right">Imponibile</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(invoice.items ?? []).map((it) => (
                        <TableRow key={it.id}>
                          <TableCell>
                            {it.description}
                            {it.vatNature && <span className="block text-xs text-muted-foreground">Natura IVA {it.vatNature}</span>}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{Number(it.quantity)}{it.unit ? ` ${it.unit}` : ""}</TableCell>
                          <TableCell className="text-right tabular-nums">{euro.format(Number(it.unitPrice))}</TableCell>
                          <TableCell className="text-right tabular-nums">{Number(it.vatRate)}%</TableCell>
                          <TableCell className="text-right tabular-nums">{euro.format(Number(it.taxableAmount))}</TableCell>
                        </TableRow>
                      ))}
                      {!invoice.items?.length && (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-muted-foreground">Nessuna riga</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </section>

                {/* 5. Totali */}
                <section className="ml-auto w-full max-w-sm space-y-1 text-sm">
                  <div className="flex justify-between"><span>Totale imponibile</span><span className="tabular-nums">{euro.format(subtotal)}</span></div>
                  {fund > 0 && (
                    <div className="flex justify-between">
                      <span>Cassa {invoice.pensionFundType} {Number(invoice.pensionFundRate)}%</span>
                      <span className="tabular-nums">{euro.format(fund)}</span>
                    </div>
                  )}
                  {invoice.taxRegime !== "FORFETTARIO" && (
                    <div className="flex justify-between"><span>IVA</span><span className="tabular-nums">{euro.format(tax)}</span></div>
                  )}
                  {stamp > 0 && (
                    <div className="flex justify-between"><span>Imposta di bollo</span><span className="tabular-nums">{euro.format(stamp)}</span></div>
                  )}
                  <div className="flex justify-between border-t pt-2 text-xl font-bold">
                    <span>Totale documento</span><span className="tabular-nums">{euro.format(total)}</span>
                  </div>
                  {withholding > 0 && (
                    <div className="flex justify-between pt-2 text-muted-foreground">
                      <span>Ritenuta d'acconto {Number(invoice.withholdingRate)}%</span>
                      <span className="tabular-nums">- {euro.format(withholding)}</span>
                    </div>
                  )}
                  {paid > 0 && (
                    <div className="flex justify-between pt-2 text-muted-foreground"><span>Già pagato</span><span className="tabular-nums">- {euro.format(paid)}</span></div>
                  )}
                  <div className="flex justify-between font-semibold"><span>Netto da pagare</span><span className="tabular-nums">{euro.format(Math.max(0, total - withholding - paid))}</span></div>
                </section>

                {invoice.taxNote && (
                  <section className="border-t pt-4 text-xs text-muted-foreground">{invoice.taxNote}</section>
                )}

                {/* 6. Note */}
                {invoice.notes && (
                  <section className="border-t pt-4 text-sm">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Note</div>
                    <p className="whitespace-pre-wrap">{invoice.notes}</p>
                  </section>
                )}
              </article>
            </>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}