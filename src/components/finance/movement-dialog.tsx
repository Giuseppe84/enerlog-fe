"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { createMovement, updateMovement } from "@/api/finance";
import { apiError, categoryOptions, inputToIso, isoToInput, num, STATUS_LABELS, todayInput } from "@/lib/finance";
import type { BankAccount, Category, Movement, MovementStatus } from "@/types/finance";

const selectClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50";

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
  type: "INCOME" | "EXPENSE"; // usato in creazione
  movement?: Movement | null; // se presente, si modifica
  accounts: BankAccount[];
  categories: Category[];
  onSaved: () => void;
}

const emptyForm = (accounts: BankAccount[]) => ({
  date: todayInput(), amount: "", description: "", accountId: accounts[0]?.id ?? "",
  categoryId: "", status: "COMPLETED" as MovementStatus, counterparty: "", notes: "",
});

export function MovementDialog({ open, onOpenChange, type, movement, accounts, categories, onSaved }: Props) {
  const [form, setForm] = useState(emptyForm(accounts));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const effectiveType = (movement?.type === "INCOME" || movement?.type === "EXPENSE" ? movement.type : type);
  // Un movimento nato da un pagamento ne segue importo, data e stato
  const locked = Boolean(movement?.paymentId);

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(
      movement
        ? {
            date: isoToInput(movement.date), amount: String(Math.abs(num(movement.amount))),
            description: movement.description, accountId: movement.accountId,
            categoryId: movement.categoryId ?? "", status: movement.status,
            counterparty: movement.counterparty ?? "", notes: movement.notes ?? "",
          }
        : emptyForm(accounts),
    );
  }, [open, movement, accounts]);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.categoryId) return setError("Seleziona una categoria.");
    if (!locked && !(num(form.amount) > 0)) return setError("Inserisci un importo maggiore di zero.");
    setSaving(true);
    setError("");
    const common = {
      description: form.description.trim(), accountId: form.accountId, categoryId: form.categoryId,
      counterparty: form.counterparty.trim() || null, notes: form.notes.trim() || null,
    };
    try {
      if (movement) {
        await updateMovement(
          movement.id,
          locked
            ? common
            : { ...common, type: effectiveType, amount: num(form.amount), date: inputToIso(form.date), status: form.status },
        );
      } else {
        await createMovement({ ...common, type: effectiveType, amount: num(form.amount), date: inputToIso(form.date), status: form.status });
      }
      toast.success(movement ? "Movimento aggiornato" : "Movimento registrato");
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setError(apiError(err, "Salvataggio non riuscito. Riprova."));
    } finally {
      setSaving(false);
    }
  };

  const options = categoryOptions(categories, effectiveType);
  const title = `${movement ? "Modifica" : "Nuova"} ${effectiveType === "INCOME" ? "entrata" : "uscita"}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {locked ? "Importo, data e stato si modificano dal pagamento collegato." : "L'importo va inserito sempre positivo."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Data *">
            <Input required type="date" disabled={locked} value={form.date} onChange={set("date")} />
          </Field>
          <Field label="Importo (€) *">
            <Input required={!locked} type="number" min={0} step="0.01" disabled={locked} value={form.amount} onChange={set("amount")} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descrizione *">
              <Input required value={form.description} onChange={set("description")} />
            </Field>
          </div>
          <Field label="Conto *">
            <select required className={selectClass} value={form.accountId} onChange={set("accountId")}>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <Field label="Categoria *">
            <select required className={selectClass} value={form.categoryId} onChange={set("categoryId")}>
              <option value="">Seleziona una categoria</option>
              {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Stato">
            <select className={selectClass} disabled={locked} value={form.status} onChange={set("status")}>
              {(Object.keys(STATUS_LABELS) as MovementStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
          </Field>
          <Field label={effectiveType === "INCOME" ? "Da chi (facoltativo)" : "A chi (facoltativo)"}>
            <Input value={form.counterparty} onChange={set("counterparty")} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Note">
              <textarea rows={2} className="rounded-md border border-input bg-background p-3 text-sm" value={form.notes} onChange={set("notes")} />
            </Field>
          </div>
          {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annulla</Button>
            <Button type="submit" disabled={saving}>{saving ? "Salvataggio…" : "Salva"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}