import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { Road } from '@/types';

export type RoadFilters = {
  search?: string;
  roadType?: string;
  officialStatus?: string;
  adminAreaId?: string;
};

export type RoadPayload = {
  code?: string;
  name?: string;
  nameRw?: string;
  nameFr?: string;
  roadType?: string;
  adminAreaId?: string;
  sourceName?: string;
  sourceUrl?: string;
  officialStatus?: string;
  notes?: string;
};

function toQueryString(filters?: RoadFilters) {
  const params = new URLSearchParams();
  Object.entries(filters ?? {}).forEach(([key, value]) => {
    if (value) {
      params.set(key, value);
    }
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function getRoads(filters?: RoadFilters) {
  const response = await apiRequest<unknown>(`/roads${toQueryString(filters)}`);
  return normalizeList<Road>(response);
}

export function createRoad(payload: RoadPayload) {
  return apiRequest<Road>('/roads', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function updateRoad(id: string, payload: Partial<RoadPayload>) {
  return apiRequest<Road>(`/roads/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cleanPayload(payload)),
  });
}
