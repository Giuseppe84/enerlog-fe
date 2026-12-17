
import api from './axiosInstance';




export interface UserRole {
  id: string;
  name: string;
  email: string;
  roles: ('admin' | 'moderator' | 'user')[];
}

export const fetchUserRoles = async (): Promise<UserRole[]> => {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('Token non trovato');
  }
  
  const response = await api.get(`/roles/users`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

export const assignRole = async (
  userId: string,
  role: 'admin' | 'moderator' | 'user'
): Promise<void> => {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('Token non trovato');
  }
  
  await api.post(`/roles/assign`, { userId, role }, {
    headers: { Authorization: `Bearer ${token}` }
  });
};

export const removeRole = async (
  userId: string,
  role: 'admin' | 'moderator' | 'user'
): Promise<void> => {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('Token non trovato');
  }
  
  await api.delete(`/roles/remove`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { userId, role },
  });
};
