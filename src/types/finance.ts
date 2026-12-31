export const BANK_ACCOUNT_TYPES = ['CASH', 'BANK', 'POSTAL', 'CARD', 'PAYPAL', 'OTHER'] as const;
export type BankAccountType = (typeof BANK_ACCOUNT_TYPES)[number];
export type CategoryKind = 'INCOME' | 'EXPENSE';
export type MovementType = 'INCOME' | 'EXPENSE' | 'TRANSFER';
export type MovementStatus = 'PENDING' | 'COMPLETED';

export interface BankAccount {
  id: string;
  name: string;
  type: BankAccountType;
  iban: string | null;
  currency: string;
  openingBalance: string;
  openingDate: string;
  color: string | null;
  isActive: boolean;
  balance: string; // calcolato dal server
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  color: string | null;
  isActive: boolean;
  parentId: string | null;
}

export interface Movement {
  id: string;
  date: string;
  type: MovementType;
  status: MovementStatus;
  amount: string; // con segno: positivo = entrata, negativo = uscita
  description: string;
  accountId: string;
  categoryId: string | null;
  transferId: string | null;
  clientId: string | null;
  counterparty: string | null;
  paymentId: string | null;
  invoiceId: string | null;
  notes: string | null;
  account?: { id: string; name: string; type: BankAccountType; color: string | null };
  category?: { id: string; name: string; color: string | null; parentId: string | null } | null;
  client?: { id: string; firstName: string | null; lastName: string | null; companyName: string | null } | null;
}

export interface MovementFilter {
  from?: string;
  to?: string;
  accountId?: string;
  categoryId?: string;
  type?: MovementType;
  status?: MovementStatus;
  clientId?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export interface MovementsResponse {
  data: Movement[];
  meta: { page: number; limit: number; total: number; totalPages: number };
  summary: { income: string; expense: string; net: string };
}

// L'importo si invia sempre positivo: il segno lo decide il tipo
export interface MovementInput {
  type: 'INCOME' | 'EXPENSE';
  amount: number;
  date: string;
  description: string;
  accountId: string;
  categoryId: string;
  status?: MovementStatus;
  clientId?: string | null;
  counterparty?: string | null;
  invoiceId?: string | null;
  paymentId?: string | null;
  notes?: string | null;
}

export interface TransferInput {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  date: string;
  description?: string | null;
  notes?: string | null;
}

export interface ReportParams {
  from?: string;
  to?: string;
  accountId?: string;
}

export interface BalancesReport {
  accounts: { id: string; name: string; type: BankAccountType; color: string | null; balance: string }[];
  byType: { type: BankAccountType; balance: string }[];
  total: string;
}

export interface SummaryReport {
  income: string;
  expense: string;
  net: string;
}

export interface TrendReport {
  openingBalance: string;
  months: { month: string; income: number; expense: number; net: number; balance: number }[];
}

export interface CategoryReportItem {
  categoryId: string | null;
  name: string;
  color?: string | null;
  total: string;
  percentage: number;
}
export interface CategoryReport {
  kind: CategoryKind;
  total: string;
  items: (CategoryReportItem & { children: CategoryReportItem[] })[];
}