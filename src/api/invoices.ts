import api from './axiosInstance';
import type {
  BillingProfile, BillingProfileInput, CreateInvoiceInput, DueInvoicesResponse, Invoice,
  InvoiceClient, InvoiceReport, InvoicesFilter, OrderOption, Paginated,
} from '@/types/invoice';

export const fetchInvoices = async (filter: InvoicesFilter = {}): Promise<Invoice[]> =>
  (await api.get('/invoices', { params: filter })).data;

export const fetchInvoiceById = async (id: string): Promise<Invoice> =>
  (await api.get(`/invoices/${id}`)).data;

// Il controller legge req.body.data
export const createInvoice = async (data: CreateInvoiceInput): Promise<Invoice> =>
  (await api.post('/invoices', { data })).data;

export const updateInvoice = async (id: string, data: Partial<CreateInvoiceInput>): Promise<Invoice> =>
  (await api.put(`/invoices/${id}`, { data })).data;

export const deleteInvoice = async (id: string): Promise<void> => {
  await api.delete(`/invoices/${id}`);
};

// Dati per il form: verifica i percorsi (devono restituire un array)
export const fetchClientOptions = async (): Promise<InvoiceClient[]> => (await api.get('/clients')).data;
// L'elenco è paginato: legge tutte le pagine e filtra per cliente
export const fetchOrderOptions = async (clientId: string): Promise<OrderOption[]> => {
  const orders: OrderOption[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const { data } = await api.get<Paginated<OrderOption>>('/orders', {
      params: { clientId, page, limit: 100 },
    });
    orders.push(...data.data);
    totalPages = data.meta.totalPages;
    page += 1;
  } while (page <= totalPages);
  return orders.filter((o) => o.clientId === clientId);
};
export const fetchBillingProfiles = async (clientId: string): Promise<BillingProfile[]> =>
  (await api.get('/billing-profiles', { params: { clientId } })).data;

export const createBillingProfile = async (data: BillingProfileInput): Promise<BillingProfile> =>
  (await api.post('/billing-profiles', { data })).data;

export const updateBillingProfile = async (id: string, data: Partial<BillingProfileInput>): Promise<BillingProfile> =>
  (await api.put(`/billing-profiles/${id}`, { data })).data;

export const deleteBillingProfile = async (id: string): Promise<void> => {
  await api.delete(`/billing-profiles/${id}`);
};

// Scadenze, solleciti e report
export const fetchDueInvoices = async (): Promise<DueInvoicesResponse> =>
  (await api.get('/invoices/due')).data;

export const sendDueInvoiceNotifications = async (): Promise<{ sent: number; failed: number }> =>
  (await api.post('/invoices/send-notifications')).data;

export const fetchInvoiceReport = async (startDate: string, endDate: string): Promise<InvoiceReport> =>
  (await api.get('/invoices/report', { params: { startDate, endDate } })).data;