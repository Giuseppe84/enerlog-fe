import api from './axiosInstance';
import { PracticesFilter ,PracticesData, Practice, CTPractice, PracticeEvent, PracticeEventInput,PracticeStatusUpdate} from '@/types/practices';


export const fetchPractices = async (filters: PracticesFilter): Promise<PracticesData> => {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== "" && v !== undefined && v !== null)
  )
  const response = await api.get('/practices', { params })
  return response.data
}
export const createOrUpdatePractice  = async (practice: Practice) => {
  const response = practice.id
    ? await api.put(`/practices/${practice.id}`, practice)
    : await api.post('/practices', practice);
  return response.data;
};
export const createOrUpdateCTPractice  = async (practice: CTPractice) => {
  const response = practice.id
    ? await api.put(`/practices/${practice.id}`, practice)
    : await api.post('/practices', practice);
  return response.data;
};
export const deletePractices  = async (id: string) => {
  const response = await api.delete(`/practices/${id}`);
  return response.data;
};

export const fetchPracticeById = async (id: string) => {
  const response = await api.get(`/practices/${id}`);
  return response.data;
};


export const fetchPracticeEvents = async (practiceId: string): Promise<PracticeEvent[]> => {
  const response = await api.get(`/practices/${practiceId}/events`)
  const body = response.data
  return Array.isArray(body) ? body : body?.data ?? []
}

export const createPracticeEvent = async (practiceId: string, input: PracticeEventInput) => {
  const response = await api.post(`/practices/${practiceId}/events`, input)
  return response.data
}

// Il server aggiorna lo stato e registra da solo un evento STATUS_CHANGE
export const updatePracticeStatus = async (practiceId: string, payload: PracticeStatusUpdate) => {
  const response = await api.patch(`/practices/${practiceId}/status`, payload)
  return response.data
}