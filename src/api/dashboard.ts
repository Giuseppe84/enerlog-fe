import axiosInstance from './axiosInstance';
import { dashboardMockAPI } from './dashboardMock';
import api from './axiosInstance';
import type { DashboardOverview, DashboardKPIResponse,RevenueChartResponse,RecentWork ,RecentWorksResponse, PendingPayment, PendingPaymentsResponse} from '@/types/dashboard';




export const fetchOverview = async (): Promise<DashboardOverview> =>
  (await api.get('/dashboard/overview')).data;


// Dashboard API client
export const dashboardAPI = {
  // KPI principali della dashboard
  getKPIs: async (): Promise<DashboardKPIResponse> => {
    try {
      const response = await axiosInstance.get('/dashboard/kpi');
      return response.data;
    } catch (error) {
      console.warn('API dashboard/kpi non disponibile, uso dati mock:', error);
      return dashboardMockAPI.getKPIs();
    }
  },

  // Dati per il grafico del revenue
  getRevenue: async (period: string = 'monthly', year: number = new Date().getFullYear()): Promise<RevenueChartResponse> => {
    try {
      const response = await axiosInstance.get(`/dashboard/revenue?period=${period}&year=${year}`);
      return response.data;
    } catch (error) {
      console.warn('API dashboard/revenue non disponibile, uso dati mock:', error);
      return dashboardMockAPI.getRevenue();
    }
  },

  // Lavori recenti
  getRecentWorks: async (limit: number = 4): Promise<RecentWorksResponse> => {
    try {
      const response = await axiosInstance.get(`/dashboard/recent-works?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.warn('API dashboard/recent-works non disponibile, uso dati mock:', error);
      return dashboardMockAPI.getRecentWorks();
    }
  },

  // Pagamenti in sospeso
  getPendingPayments: async (limit: number = 3): Promise<PendingPaymentsResponse> => {
    try {
      const response = await axiosInstance.get(`/dashboard/pending-payments?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.warn('API dashboard/pending-payments non disponibile, uso dati mock:', error);
      return dashboardMockAPI.getPendingPayments();
    }
  },

  // Metodo combinato per ottenere tutti i dati della dashboard in una sola chiamata
  getDashboardData: async () => {
    try {
      const [kpiData, revenueData, recentWorksData, pendingPaymentsData] = await Promise.all([
        dashboardAPI.getKPIs(),
        dashboardAPI.getRevenue(),
        dashboardAPI.getRecentWorks(),
        dashboardAPI.getPendingPayments()
      ]);

      return {
        kpis: kpiData,
        revenue: revenueData,
        recentWorks: recentWorksData,
        pendingPayments: pendingPaymentsData
      };
    } catch (error) {
      console.error('Errore nel caricamento dei dati della dashboard:', error);
      throw error;
    }
  }
};

export default dashboardAPI;