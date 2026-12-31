"use client";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { createInvoice, fetchInvoices } from "@/api/invoices";
import { ClientSelector } from "@/components/selectors/client-selector";
import { OrderSelector } from "@/components/selectors/order-selector";
import { BillingProfileSelector } from "@/components/selectors/billing-profile-selector";
import { computeTotals } from "@/lib/invoice-totals";
import type { Client } from "@/types/client";
import {
  INVOICE_STATUSES, INVOICE_TYPES, type InvoiceStatus, type InvoiceType, type OrderOption, type TaxRegime,
} from "@/types/invoice";

const LABELS: Record<string, string> = {
  INVOICE: "Fattura", CREDIT_NOTE: "Nota di credito", PROFORMA: "Proforma",
  DRAFT: "Bozza", ISSUED: "Emessa", PAID: "Pagata", CANCELLED: "Annullata",
  ORDINARY: "Ordinario (con IVA)", FORFETTARIO: "Forfettario (senza IVA)",
};
const selectClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50";
const euro = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
const num = (v: string) => (v.trim() === "" || Number.isNaN(Number(v)) ? 0 : Number(v));
const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const getClientDisplayName = (client: Client): string => {
  const fullName = `${client.lastName ?? ""} ${client.firstName ?? ""}`.trim();
  if (client.type === "LEGAL") {
    return client.companyName || fullName || "Cliente";
  }
  return fullName || "Cliente";
};

type ItemDraft = { description: string; quantity: string; unit: string; unitPrice: string; vatRate: string; vatNature: string };
const emptyItem = (): ItemDraft => ({ description: "", quantity: "1", unit: "", unitPrice: "", vatRate: "22", vatNature: "" });

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

export default function NewInvoicePage() {
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [order, setOrder] = useState<OrderOption | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState<ItemDraft[]>([emptyItem()]);
  const [form, setForm] = useState({
    billingProfileId: "",
    type: "INVOICE" as InvoiceType, status: "DRAFT" as InvoiceStatus, regime: "ORDINARY" as TaxRegime,
    number: "", issueDate: new Date().toLocaleDateString("sv-SE"), dueDate: "",
    fundType: "", fundRate: "", withholdingRate: "", chargeStamp: true,
    paidAmount: "0", notes: "",
  });
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const forfettario = form.regime === "FORFETTARIO";
  const year = Number(form.issueDate.slice(0, 4));

  const totals = useMemo(
    () =>
      computeTotals({
        regime: form.regime,
        items: items.map((i) => ({ quantity: num(i.quantity), unitPrice: num(i.unitPrice), vatRate: num(i.vatRate) })),
        pensionFundRate: num(form.fundRate),
        pensionFundVatRate: num(items[0]?.vatRate ?? "0"),
        withholdingRate: num(form.withholdingRate),
        chargeStampDuty: form.chargeStamp,
      }),
    [form.regime, form.fundRate, form.withholdingRate, form.chargeStamp, items],
  );

  // Propone il numero successivo per l'anno scelto
  useEffect(() => {
    if (year < 2000) return;
    let active = true;
    fetchInvoices({ from: `${year}-01-01`, to: `${year}-12-31` })
      .then((list) => {
        const next = Math.max(0, ...list.map((i) => i.number)) + 1;
        if (active) setForm((f) => ({ ...f, number: String(next) }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [year]);

  const setItem = (index: number, patch: Partial<ItemDraft>) =>
    setItems((list) => list.map((it, i) => (i === index ? { ...it, ...patch } : it)));

  // Con una sola riga vuota, la compila con i dati dell'ordine (totale considerato IVA inclusa)
  const selectOrder = (selected: OrderOption | null) => {
    setOrder(selected);
    const first = items[0];
    if (!selected || items.length !== 1 || first.description || first.unitPrice) return;
    const total = Number(selected.totalAmount);
    const net = forfettario ? total : total / (1 + num(first.vatRate) / 100);
    setItems([{ ...first, description: `Ordine ${selected.code}`, unitPrice: String(round(net)) }]);
  };

  const selectClient = (next: Client | null) => {
    setClient(next);
    setOrder(null);
    setForm((f) => ({ ...f, billingProfileId: "" }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!client) return setError("Seleziona un cliente.");
    if (!form.billingProfileId) return setError("Seleziona un profilo di fatturazione.");
    if (items.some((i) => !i.description.trim() || i.unitPrice.trim() === ""))
      return setError("Ogni riga ha bisogno di descrizione e prezzo.");
    if (form.dueDate && form.dueDate < form.issueDate)
      return setError("La scadenza non può precedere la data di emissione.");
    setError("");
    setSaving(true);
    try {
      const fundRate = num(form.fundRate);
      const first = items[0];
      await createInvoice({
        number: Number(form.number),
        type: form.type,
        status: form.status,
        taxRegime: form.regime,
        issueDate: `${form.issueDate}T00:00:00.000Z`,
        dueDate: form.dueDate ? `${form.dueDate}T00:00:00.000Z` : null,
        notes: form.notes.trim() || null,
        clientId: client.id,
        orderId: order?.id ?? null,
        billingProfileId: form.billingProfileId,
        items: items.map((i) => ({
          description: i.description.trim(),
          quantity: num(i.quantity),
          unit: i.unit.trim() || null,
          unitPrice: num(i.unitPrice),
          ...(!forfettario && { vatRate: num(i.vatRate), vatNature: i.vatNature.trim() || null }),
        })),
        ...(fundRate > 0 && {
          pensionFundType: form.fundType.trim(),
          pensionFundRate: fundRate,
          pensionFundVatNature: !forfettario && num(first.vatRate) === 0 ? first.vatNature.trim() : null,
        }),
        withholdingRate: !forfettario && num(form.withholdingRate) > 0 ? num(form.withholdingRate) : null,
        chargeStampDuty: form.chargeStamp,
        paidAmount: form.status === "PAID" ? totals.totalAmount : num(form.paidAmount),
      });
      router.push("/invoices");
    } catch (err: any) {
      setError(err.response?.data?.message ?? "Salvataggio non riuscito. Riprova.");
      setSaving(false);
    }
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 items-center gap-2 px-4">
          <SidebarTrigger />
          <Link href="/invoices" className="text-sm text-muted-foreground">Fatture</Link>
        </header>
        <form
          onSubmit={submit}
          onKeyDown={(e) => e.key === "Enter" && e.target instanceof HTMLInputElement && e.preventDefault()}
          className="max-w-4xl space-y-6 p-4 md:p-6"
        >
          <h1 className="text-2xl font-bold">Nuova fattura</h1>

          <Card>
            <CardHeader><CardTitle className="text-base">Cliente e intestazione</CardTitle></CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="space-y-4 md:col-span-2">
                {client ? (
                  <>
                    <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
                      <span className="font-semibold">
                        {getClientDisplayName(client)}
                      </span>
                      <Button type="button" variant="outline" size="sm" onClick={() => selectClient(null)}>
                        Cambia cliente
                      </Button>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <BillingProfileSelector
                        key={client.id}
                        client={client}
                        value={form.billingProfileId}
                        onChange={(id) => setForm((f) => ({ ...f, billingProfileId: id }))}
                      />
                      <div className="grid gap-1.5 text-sm">
                        <span className="font-medium">Ordine (facoltativo)</span>
                        <OrderSelector clientId={client.id} selected={order} onChange={selectOrder} />
                      </div>
                    </div>
                  </>
                ) : (
                  <ClientSelector onSelectClient={selectClient} />
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Documento</CardTitle></CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <Field label="Numero">
                <Input required type="number" min={1} step={1} value={form.number} onChange={set("number")} />
              </Field>
              <Field label="Numero completo">
                <Input readOnly value={form.number ? `${year}/${form.number}` : ""} />
              </Field>
              <Field label="Tipo">
                <select className={selectClass} value={form.type} onChange={set("type")}>
                  {INVOICE_TYPES.map((v) => <option key={v} value={v}>{LABELS[v]}</option>)}
                </select>
              </Field>
              <Field label="Stato">
                <select className={selectClass} value={form.status} onChange={set("status")}>
                  {INVOICE_STATUSES.map((v) => <option key={v} value={v}>{LABELS[v]}</option>)}
                </select>
              </Field>
              <Field label="Data di emissione">
                <Input required type="date" value={form.issueDate} onChange={set("issueDate")} />
              </Field>
              <Field label="Scadenza">
                <Input type="date" min={form.issueDate} value={form.dueDate} onChange={set("dueDate")} />
              </Field>
              <Field label="Regime fiscale">
                <select className={selectClass} value={form.regime} onChange={set("regime")}>
                  <option value="ORDINARY">{LABELS.ORDINARY}</option>
                  <option value="FORFETTARIO">{LABELS.FORFETTARIO}</option>
                </select>
              </Field>
              {form.status !== "PAID" && (
                <Field label="Importo già pagato (€)">
                  <Input type="number" min={0} step="0.01" value={form.paidAmount} onChange={set("paidAmount")} />
                </Field>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Righe</CardTitle>
              <Button type="button" variant="outline" size="sm" onClick={() => setItems((l) => [...l, emptyItem()])}>
                Aggiungi riga
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {items.map((item, index) => (
                <div key={index} className="grid gap-2 rounded-lg border p-3 md:grid-cols-12">
                  <div className="md:col-span-12">
                    <Input placeholder="Descrizione *" value={item.description} onChange={(e) => setItem(index, { description: e.target.value })} />
                  </div>
                  <div className="md:col-span-2">
                    <Input type="number" step="0.001" placeholder="Qtà" aria-label="Quantità" value={item.quantity} onChange={(e) => setItem(index, { quantity: e.target.value })} />
                  </div>
                  <div className="md:col-span-2">
                    <Input placeholder="Unità" aria-label="Unità di misura" value={item.unit} onChange={(e) => setItem(index, { unit: e.target.value })} />
                  </div>
                  <div className="md:col-span-3">
                    <Input type="number" step="0.01" placeholder="Prezzo unitario (€) *" aria-label="Prezzo unitario" value={item.unitPrice} onChange={(e) => setItem(index, { unitPrice: e.target.value })} />
                  </div>
                  {!forfettario && (
                    <>
                      <div className="md:col-span-2">
                        <Input type="number" step="0.01" min={0} placeholder="IVA %" aria-label="Aliquota IVA" value={item.vatRate} onChange={(e) => setItem(index, { vatRate: e.target.value })} />
                      </div>
                      {num(item.vatRate) === 0 && (
                        <div className="md:col-span-2">
                          <Input placeholder="Natura (N2.2…)" aria-label="Natura IVA" value={item.vatNature} onChange={(e) => setItem(index, { vatNature: e.target.value })} />
                        </div>
                      )}
                    </>
                  )}
                  <div className="flex items-center justify-between gap-2 md:col-span-12">
                    <span className="text-sm tabular-nums text-muted-foreground">
                      Imponibile {euro.format(totals.lines[index]?.taxable ?? 0)}
                    </span>
                    {items.length > 1 && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => setItems((l) => l.filter((_, i) => i !== index))}>
                        Rimuovi
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {forfettario && (
                <p className="text-sm text-muted-foreground">Regime forfettario: IVA non applicata (natura N2.2).</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Cassa, ritenuta e bollo</CardTitle></CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <Field label="Cassa di previdenza (codice, es. TC22)">
                <Input list="fund-types" placeholder="Nessuna" value={form.fundType} onChange={set("fundType")} />
                <datalist id="fund-types">
                  <option value="TC22">INPS (gestione separata)</option>
                  <option value="TC04">INARCASSA</option>
                </datalist>
              </Field>
              <Field label="Aliquota cassa (%)">
                <Input type="number" min={0} step="0.01" placeholder="es. 4" value={form.fundRate} onChange={set("fundRate")} />
              </Field>
              {!forfettario && (
                <Field label="Ritenuta d'acconto (%)">
                  <Input type="number" min={0} step="0.01" placeholder="es. 20" value={form.withholdingRate} onChange={set("withholdingRate")} />
                </Field>
              )}
              <label className="flex items-center gap-2 self-end text-sm">
                <input type="checkbox" checked={form.chargeStamp} onChange={(e) => setForm((f) => ({ ...f, chargeStamp: e.target.checked }))} />
                Addebita l'eventuale bollo al cliente
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Riepilogo</CardTitle></CardHeader>
            <CardContent className="ml-auto max-w-sm space-y-1 text-sm tabular-nums">
              <div className="flex justify-between"><span>Imponibile</span><span>{euro.format(totals.subtotal)}</span></div>
              {totals.fundAmount > 0 && (
                <div className="flex justify-between"><span>Cassa {num(form.fundRate)}%</span><span>{euro.format(totals.fundAmount)}</span></div>
              )}
              {!forfettario && (
                <div className="flex justify-between"><span>IVA</span><span>{euro.format(totals.taxAmount)}</span></div>
              )}
              {totals.stampDutyApplies && (
                <div className="flex justify-between">
                  <span>Bollo {form.chargeStamp ? "" : "(a tuo carico)"}</span>
                  <span>{euro.format(totals.stampDutyAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t pt-2 text-lg font-bold"><span>Totale documento</span><span>{euro.format(totals.totalAmount)}</span></div>
              {totals.withholdingAmount > 0 && (
                <>
                  <div className="flex justify-between text-muted-foreground"><span>Ritenuta d'acconto</span><span>- {euro.format(totals.withholdingAmount)}</span></div>
                  <div className="flex justify-between font-semibold"><span>Netto a pagare</span><span>{euro.format(totals.netPayable)}</span></div>
                </>
              )}
              <p className="pt-2 text-xs text-muted-foreground">Anteprima: i totali definitivi li calcola il server.</p>
            </CardContent>
          </Card>

          <Field label="Note">
            <textarea rows={3} className="rounded-md border border-input bg-background p-3 text-sm" value={form.notes} onChange={set("notes")} />
          </Field>

          {error && <p role="alert" className="text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" asChild><Link href="/invoices">Annulla</Link></Button>
            <Button type="submit" disabled={saving}>{saving ? "Salvataggio…" : "Crea fattura"}</Button>
          </div>
        </form>
      </SidebarInset>
    </SidebarProvider>
  );
}