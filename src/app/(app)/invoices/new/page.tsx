"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import {
  createInvoice, fetchBillingProfiles, fetchInvoices,
} from "@/api/invoices";
import { ClientSelector } from "@/components/selectors/client-selector";
import { OrderSelector } from "@/components/selectors/order-selector";
import { BillingProfileSelector } from "@/components/selectors/billing-profile-selector";
import type { Client } from "@/types/client";
import {
  INVOICE_STATUSES, INVOICE_TYPES, type BillingProfile,
  type InvoiceStatus, type InvoiceType, type OrderOption,
} from "@/types/invoice";

const LABELS: Record<string, string> = {
  INVOICE: "Fattura", CREDIT_NOTE: "Nota di credito", PROFORMA: "Proforma",
  DRAFT: "Bozza", ISSUED: "Emessa", PAID: "Pagata", CANCELLED: "Annullata",
};
const selectClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50";
const euro = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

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
  const [profiles, setProfiles] = useState<BillingProfile[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    billingProfileId: "",
    type: "INVOICE" as InvoiceType, status: "DRAFT" as InvoiceStatus,
    number: "", issueDate: new Date().toLocaleDateString("sv-SE"), dueDate: "",
    subtotal: "", vatRate: "22", paidAmount: "0", notes: "",
  });
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const year = Number(form.issueDate.slice(0, 4));
  const subtotal = round(Number(form.subtotal));
  const taxAmount = round((subtotal * Number(form.vatRate)) / 100);
  const totalAmount = round(subtotal + taxAmount);

  // Carica i profili del cliente e preseleziona quello predefinito
  useEffect(() => {
    setProfiles([]);
    setForm((f) => ({ ...f, billingProfileId: "" }));
    if (!client) return;
    let active = true;
    fetchBillingProfiles(client.id)
      .then((list) => {
        if (!active) return;
        setProfiles(list);
        setForm((f) => ({ ...f, billingProfileId: list.find((p) => p.isDefault)?.id ?? "" }));
      })
      .catch(() => active && setError("Impossibile caricare i profili. Riseleziona il cliente."));
    return () => {
      active = false;
    };
  }, [client]);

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

  // Considera il totale dell'ordine IVA inclusa e ricava l'imponibile
  const selectOrder = (selected: OrderOption | null) => {
    setOrder(selected);
    const sum = Number(selected?.totalAmount ?? 0);
    setForm((f) => ({ ...f, subtotal: sum ? String(round(sum / (1 + Number(f.vatRate) / 100))) : "" }));
  };

  const selectClient = (next: Client | null) => {
    setForm((f) => ({ ...f, billingProfileId: "" }));
    setClient(next);
    selectOrder(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!client) return setError("Seleziona un cliente.");
    const paidAmount = round(Number(form.paidAmount));
    if (form.dueDate && form.dueDate < form.issueDate)
      return setError("La scadenza non può precedere la data di emissione.");
    if (paidAmount > totalAmount) return setError("L'importo pagato supera il totale.");
    setError("");
    setSaving(true);
    try {
      await createInvoice({
        number: Number(form.number),
        year,
        fullNumber: `${year}/${Number(form.number)}`,
        type: form.type,
        status: form.status,
        issueDate: `${form.issueDate}T00:00:00.000Z`,
        dueDate: form.dueDate ? `${form.dueDate}T00:00:00.000Z` : null,
        subtotal,
        taxAmount,
        totalAmount,
        paidAmount,
        notes: form.notes.trim() || null,
        clientId: client.id,
        orderId: order?.id ?? null,
        billingProfileId: form.billingProfileId,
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
        <form onSubmit={submit} onKeyDown={(e) => e.key === "Enter" && e.target instanceof HTMLInputElement && e.preventDefault()} className="max-w-3xl space-y-6 p-4 md:p-6">
          <h1 className="text-2xl font-bold">Nuova fattura</h1>

          <Card>
            <CardHeader><CardTitle className="text-base">Cliente e ordine</CardTitle></CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2 space-y-4">
                {client ? (
                  <>
                    <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
                      <span className="font-semibold">
                        {client.companyName || `${client.lastName ?? ""} ${client.firstName ?? ""}`}
                      </span>
                      <Button type="button" variant="outline" size="sm" onClick={() => selectClient(null)}>
                        Cambia cliente
                      </Button>
                    </div>
                    <OrderSelector clientId={client.id} selected={order} onChange={selectOrder} />
                  </>
                ) : (
                  <ClientSelector onSelectClient={selectClient} />
                )}
              </div>
             {client && (
  <BillingProfileSelector
    key={client.id}
    client={client}
    value={form.billingProfileId}
    onChange={(id) => setForm((f) => ({ ...f, billingProfileId: id }))}
  />
)}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Dati fattura</CardTitle></CardHeader>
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
              <Field label="Imponibile (€)">
                <Input required type="number" min={0} step="0.01" value={form.subtotal} onChange={set("subtotal")} />
              </Field>
              <Field label="Aliquota IVA (%)">
                <Input required type="number" min={0} step="0.01" value={form.vatRate} onChange={set("vatRate")} />
              </Field>
              <Field label="Importo pagato (€)">
                <Input type="number" min={0} step="0.01" value={form.paidAmount} onChange={set("paidAmount")} />
              </Field>
              <p className="self-end text-sm tabular-nums">
                IVA {euro.format(taxAmount)}, totale <strong>{euro.format(totalAmount)}</strong>
              </p>
              <div className="md:col-span-2">
                <Field label="Note">
                  <textarea rows={3} className="rounded-md border border-input bg-background p-3 text-sm"
                    value={form.notes} onChange={set("notes")} />
                </Field>
              </div>
            </CardContent>
          </Card>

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