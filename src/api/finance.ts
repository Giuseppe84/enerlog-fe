import api from './axiosInstance';
import type {
  BalancesReport, BankAccount, Category, CategoryKind, CategoryReport, Movement, MovementFilter,
  MovementInput, MovementsResponse, ReportParams, SummaryReport, TransferInput, TrendReport,
} from '@/types/finance';

// Conti
export const fetchAccounts = async (params: { includeInactive?: boolean; asOf?: string } = {}): Promise<BankAccount[]> =>
  (await api.get('/finance/accounts', { params })).data;
export const createAccount = async (data: Partial<BankAccount>): Promise<BankAccount> =>
  (await api.post('/finance/accounts', { data })).data;
export const updateAccount = async (id: string, data: Partial<BankAccount>): Promise<BankAccount> =>
  (await api.put(`/finance/accounts/${id}`, { data })).data;
export const deleteAccount = async (id: string): Promise<{ deactivated?: boolean } | void> =>
  (await api.delete(`/finance/accounts/${id}`)).data;

// Categorie (elenco piatto: l'albero si costruisce con parentId)
export const fetchCategories = async (params: { kind?: CategoryKind; includeInactive?: boolean } = {}): Promise<Category[]> =>
  (await api.get('/finance/categories', { params })).data;
export const createCategory = async (data: Partial<Category>): Promise<Category> =>
  (await api.post('/finance/categories', { data })).data;
export const updateCategory = async (id: string, data: Partial<Category>): Promise<Category> =>
  (await api.put(`/finance/categories/${id}`, { data })).data;
export const deleteCategory = async (id: string): Promise<{ deactivated?: boolean } | void> =>
  (await api.delete(`/finance/categories/${id}`)).data;

// Movimenti
export const fetchMovements = async (params: MovementFilter = {}): Promise<MovementsResponse> =>
  (await api.get('/finance/movements', { params })).data;
export const createMovement = async (data: MovementInput): Promise<Movement> =>
  (await api.post('/finance/movements', { data })).data;
export const updateMovement = async (id: string, data: Partial<MovementInput>): Promise<Movement> =>
  (await api.put(`/finance/movements/${id}`, { data })).data;
export const deleteMovement = async (id: string): Promise<void> => {
  await api.delete(`/finance/movements/${id}`);
};
export const createTransfer = async (data: TransferInput): Promise<{ transferId: string; movements: Movement[] }> =>
  (await api.post('/finance/movements/transfer', { data })).data;

// Report
export const fetchBalances = async (params: { asOf?: string } = {}): Promise<BalancesReport> =>
  (await api.get('/finance/reports/balances', { params })).data;
export const fetchSummary = async (params: ReportParams = {}): Promise<SummaryReport> =>
  (await api.get('/finance/reports/summary', { params })).data;
export const fetchTrend = async (params: ReportParams = {}): Promise<TrendReport> =>
  (await api.get('/finance/reports/trend', { params })).data;
export const fetchByCategory = async (params: ReportParams & { kind: CategoryKind }): Promise<CategoryReport> =>
  (await api.get('/finance/reports/by-category', { params })).data;