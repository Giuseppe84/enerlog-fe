// Verifica che i valori coincidano con gli enum di schema.prisma
export const INVOICE_TYPES = ['INVOICE', 'CREDIT_NOTE', 'PROFORMA'] as const;
export const INVOICE_STATUSES = ['DRAFT', 'ISSUED', 'PAID', 'CANCELLED'] as const;
export type InvoiceType = (typeof INVOICE_TYPES)[number];
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export interface InvoiceClient {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  avatar?: string | null;
  companyName?: string | null;
  taxCode?: string | null;
  vatNumber?: string | null;
}

// Elemento di GET /orders
export interface OrderOption {
  id: string;
  code: string;
  status: string;
  totalAmount: string;
  paidAmount: string;
  paymentCompleted: boolean;
  clientId: string;
  createdAt: string;
  updatedAt: string;
  client?: InvoiceClient;
  _count?: { practices: number; payments: number; invoices: number };
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface BillingProfileInput {
  name: string;
  companyName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  taxId?: string | null;
  vatNumber?: string | null;
  address: string;
  city: string;
  postalCode: string;
  province: string;
  country?: string;
  email?: string | null;
  pecEmail?: string | null;
  sdiCode?: string | null;
  isDefault?: boolean;
  isActive?: boolean;
  clientId: string;
}

export interface BillingProfile extends BillingProfileInput {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateInvoiceInput {
  number: number;
  year: number;
  fullNumber: string;
  type: InvoiceType;
  status: InvoiceStatus;
  issueDate: string; // ISO completo
  dueDate: string | null;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  notes: string | null;
  clientId: string;
  orderId: string | null;
  billingProfileId: string;
}

export interface Invoice
  extends Omit<CreateInvoiceInput, 'subtotal' | 'taxAmount' | 'totalAmount' | 'paidAmount'> {
  id: string;
  // i Decimal di Prisma arrivano come stringa
  subtotal: string;
  taxAmount: string;
  totalAmount: string;
  paidAmount: string;
  client?: InvoiceClient;
  createdAt: string;
  updatedAt: string;
}

export interface InvoicesFilter {
  from?: string; // YYYY-MM-DD
  to?: string;
  dateField?: 'issueDate' | 'dueDate';
}

export interface DueInvoicesResponse {
  upcomingDue: Invoice[];
  overdue: Invoice[];
}

export interface InvoiceReport {
  period: string;
  totalInvoices: number;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  overdueAmount: number;
  averageInvoiceValue: number;
  paymentRate: number;
  topClients: Array<{ clientName: string; totalAmount: number; invoiceCount: number }>;
  monthlyTrend: Array<{ month: string; count: number; amount: number }>;
}