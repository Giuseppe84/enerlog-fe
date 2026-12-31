export type Severity = "critical" | "warning";

export interface UrgentItem {
  id: string;
  kind: "INVOICE_OVERDUE" | "INVOICE_DUE" | "EVENT";
  severity: Severity;
  title: string;
  subtitle: string;
  date: string | null;
  href: string;
}

export interface DashboardEvent {
  id: string;
  name: string;
  description: string | null;
  date: string;
  createdAt: string;
  client: string;
  practice: { id: string; name: string };
  type: { name: string; color: string; severity: string } | null;
}

export interface DashboardOverview {
  me: { firstName: string | null; lastName: string | null; email: string } | null;
  toCollect: {
    count: number;
    total: string;
    items: { id: string; code: string; client: string; residual: string; createdAt: string }[];
  };
  pendingPayments: { count: number; total: string };
  practices: {
    openCount: number;
    byStatus: { status: string; count: number }[];
    items: { id: string; name: string; status: string; type: string; updatedAt: string; client: string; service: string | null }[];
  };
  finance: { balance: string; monthIncome: string; monthExpense: string };
  urgent: UrgentItem[];
  latestEvents: DashboardEvent[];
  upcomingEvents: DashboardEvent[];
}



// Interface per i dati della dashboard
export interface DashboardKPIResponse {
  activeWorks: {
    total: number;
    toStart: number;
    trend: string;
    isPositive: boolean;
  };
  monthlyRevenue: {
    current: number;
    target: number;
    trend: string;
    isPositive: boolean;
  };
  activeClients: {
    total: number;
    newThisMonth: number;
    trend: string;
    isPositive: boolean;
  };
  pendingPayments: {
    total: number;
    count: number;
    trend: string;
    isPositive: boolean;
  };
}

export interface RevenueChartResponse {
  monthlyData: {
    month: string;
    revenue: number;
  }[];
}

export interface RecentWork {
  id: string;
  description: string;
  acquisitionDate: string;
  completionDate: string | null;
  status: "TO_START" | "IN_PROGRESS" | "COMPLETED" | "CANCELED";
  amount: number;
  amountPaid: number;
  paymentStatus: "PENDING" | "PARTIALLY_PAID" | "PAID";
  subjectId: string;
  clientId: string;
  propertyId: string;
  serviceId: string;
  createdAt: string;
  updatedAt: string;
  userId: string | null;
  client: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  property: {
    id: string;
    address: string;
    city: string;
  };
  service: {
    id: string;
    name: string;
  };
  subject: {
    id: string;
    firstName: string;
    lastName: string;
    taxCode: string;
  };
}

export interface RecentWorksResponse {
  works: RecentWork[];
}

export interface PendingPayment {
  id: string;
  description: string;
  status: string;
  amount: number;
  amountPaid: number;
  paymentStatus: "PENDING" | "PARTIALLY_PAID";
  client: {
    firstName: string;
    lastName: string;
    email: string;
  };
  property: {
    address: string;
    city: string;
  };
  service: {
    name: string;
  };
  remainingAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PendingPaymentsResponse {
  payments: PendingPayment[];
}

