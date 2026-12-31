import type { BankAccountType, Category, CategoryKind, MovementStatus } from "@/types/finance";

export const euro = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
export const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export const toDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Primo giorno di (mesi - 1) mesi fa fino a fine mese corrente
export function periodRange(months: number) {
  const now = new Date();
  return {
    from: toDay(new Date(now.getFullYear(), now.getMonth() - months + 1, 1)),
    to: toDay(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
}

// Le date sono salvate a mezzogiorno UTC: si leggono in UTC per non slittare di giorno
export const dayLabel = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString("it-IT", { timeZone: "UTC" }) : "-";
export const todayInput = () => toDay(new Date());
export const isoToInput = (iso: string) => iso.slice(0, 10);
export const inputToIso = (day: string) => `${day}T12:00:00.000Z`;

export const monthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString("it-IT", { month: "short", year: "2-digit" });

export const ACCOUNT_TYPE_LABELS: Record<BankAccountType, string> = {
  CASH: "Contanti", BANK: "Conto bancario", POSTAL: "Conto postale",
  CARD: "Carta", PAYPAL: "PayPal", OTHER: "Altro",
};
export const STATUS_LABELS: Record<MovementStatus, string> = { PENDING: "Previsto", COMPLETED: "Completato" };
export const TYPE_LABELS = { INCOME: "Entrata", EXPENSE: "Uscita", TRANSFER: "Giroconto" } as const;

export const INCOME_COLOR = "#10b981";
export const EXPENSE_COLOR = "#f43f5e";
export const BALANCE_COLOR = "#6366f1";
export const PALETTE = ["#6366f1", "#f59e0b", "#10b981", "#f43f5e", "#0ea5e9", "#a855f7", "#14b8a6", "#f97316", "#84cc16", "#64748b"];

// Elenco per i menu a tendina: categorie principali seguite dalle loro sottocategorie
export function categoryOptions(categories: Category[], kind: CategoryKind) {
  const list = categories.filter((c) => c.kind === kind);
  const byName = (a: Category, b: Category) => a.name.localeCompare(b.name, "it");
  return list
    .filter((c) => !c.parentId)
    .sort(byName)
    .flatMap((top) => [
      { id: top.id, label: top.name },
      ...list.filter((c) => c.parentId === top.id).sort(byName).map((c) => ({ id: c.id, label: `${top.name} › ${c.name}` })),
    ]);
}

export const apiError = (err: any, fallback: string) => err?.response?.data?.message ?? fallback;