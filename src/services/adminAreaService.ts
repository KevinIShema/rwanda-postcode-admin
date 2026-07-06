import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { AdminArea } from '@/types';

export type AdminAreaPayload = {
  code: string;
  name: string;
  nameRw?: string;
  nameFr?: string;
  level: string;
  parentId?: string;
  centroidLat?: number;
  centroidLng?: number;
};

export async function getAdminAreas() {
  const response = await apiRequest<unknown>('/admin-areas');
  return normalizeList<AdminArea>(response);
}

export function createAdminArea(payload: AdminAreaPayload) {
  return apiRequest<AdminArea>('/admin-areas', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function updateAdminArea(id: string, payload: Partial<AdminAreaPayload>) {
  return apiRequest<AdminArea>(`/admin-areas/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cleanPayload(payload)),
  });
}
