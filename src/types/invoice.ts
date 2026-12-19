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

export const TAX_REGIMES = ['ORDINARY', 'FORFETTARIO'] as const;
export type TaxRegime = (typeof TAX_REGIMES)[number];

export interface InvoiceItemInput {
  description: string;
  quantity: number;
  unit?: string | null;
  unitPrice: number; // negativo = sconto
  vatRate?: number; // ignorata in forfettario
  vatNature?: string | null; // obbligatoria se l'aliquota è 0 nel regime ordinario
}

export interface InvoiceItem {
  id: string;
  position: number;
  description: string;
  quantity: string;
  unit: string | null;
  unitPrice: string;
  taxableAmount: string;
  vatRate: string;
  vatNature: string | null;
}

// I totali non si inviano: li calcola il server dalle righe
export interface CreateInvoiceInput {
  number: number;
  issueDate: string; // ISO completo
  dueDate: string | null;
  type?: InvoiceType;
  status?: InvoiceStatus;
  taxRegime: TaxRegime;
  taxNote?: string | null;
  notes: string | null;
  clientId: string;
  orderId: string | null;
  billingProfileId: string;
  items: InvoiceItemInput[];
  pensionFundType?: string | null;
  pensionFundRate?: number | null;
  pensionFundVatRate?: number | null;
  pensionFundVatNature?: string | null;
  withholdingRate?: number | null;
  stampDutyApplies?: boolean; // omesso = automatico
  chargeStampDuty?: boolean; // addebita il bollo al cliente (default sì)
  paidAmount?: number;
}

export interface Invoice {
  id: string;
  number: number;
  year: number;
  fullNumber: string;
  type: InvoiceType;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string | null;
  taxRegime: TaxRegime;
  taxNote: string | null;
  // i Decimal di Prisma arrivano come stringa
  subtotal: string;
  taxAmount: string;
  totalAmount: string;
  paidAmount: string;
  pensionFundType: string | null;
  pensionFundRate: string | null;
  pensionFundAmount: string;
  pensionFundVatRate: string | null;
  pensionFundVatNature: string | null;
  withholdingRate: string | null;
  withholdingAmount: string;
  stampDutyApplies: boolean;
  stampDutyAmount: string;
  notes: string | null;
  clientId: string;
  orderId: string | null;
  billingProfileId: string;
  client?: InvoiceClient;
  billingProfile?: BillingProfile;
  order?: { id: string; code: string } | null;
  items?: InvoiceItem[];
  createdAt: string;
  updatedAt: string;
}

export interface InvoicesFilter {
  orderId?: string;
  clientId?: string;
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