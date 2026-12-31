"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { createTransfer } from "@/api/finance";
import { apiError, inputToIso, num, todayInput } from "@/lib/finance";
import type { BankAccount } from "@/types/finance";

const selectClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: BankAccount[];
  onSaved: () => void;
}

export function TransferDialog({ open, onOpenChange, accounts, onSaved }: Props) {
  const [form, setForm] = useState({ from: "", to: "", amount: "", date: todayInput(), description: "", notes: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm({ from: accounts[0]?.id ?? "", to: accounts[1]?.id ?? "", amount: "", date: todayInput(), description: "", notes: "" });
  }, [open, accounts]);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.from === form.to) return setError("Scegli due conti diversi.");
    if (!(num(form.amount) > 0)) return setError("Inserisci un importo maggiore di zero.");
    setSaving(true);
    setError("");
    try {
      await createTransfer({
        fromAccountId: form.from, toAccountId: form.to, amount: num(form.amount), date: inputToIso(form.date),
        description: form.description.trim() || null, notes: form.notes.trim() || null,
      });
      toast.success("Giroconto registrato");
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setError(apiError(err, "Salvataggio non riuscito. Riprova."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nuovo giroconto</DialogTitle>
          <DialogDescription>Sposta denaro tra due tuoi conti: non conta come entrata né come uscita.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Dal conto *">
            <select required className={selectClass} value={form.from} onChange={set("from")}>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <Field label="Al conto *">
            <select required className={selectClass} value={form.to} onChange={set("to")}>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <Field label="Importo (€) *">
            <Input required type="number" min={0} step="0.01" value={form.amount} onChange={set("amount")} />
          </Field>
          <Field label="Data *">
            <Input required type="date" value={form.date} onChange={set("date")} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descrizione (facoltativa)">
              <Input placeholder="es. Prelievo contanti" value={form.description} onChange={set("description")} />
            </Field>
          </div>
          {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annulla</Button>
            <Button type="submit" disabled={saving}>{saving ? "Salvataggio…" : "Registra giroconto"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}