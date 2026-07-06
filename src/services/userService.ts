import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { User } from '@/types';

export type UserPayload = {
  fullName: string;
  email: string;
  password: string;
  role: string;
  status?: string;
};

export async function getUsers() {
  const response = await apiRequest<unknown>('/users');
  return normalizeList<User>(response);
}

export function createUser(payload: UserPayload) {
  return apiRequest<User>('/users', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}
