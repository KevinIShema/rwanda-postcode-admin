import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { RuralCluster } from '@/types';

export type RuralClusterPayload = {
  clusterUid?: string;
  name?: string;
  nameRw?: string;
  nameFr?: string;
  clusterType?: string;
  adminAreaId?: string;
  postcodeId?: string;
  centroidLat?: number;
  centroidLng?: number;
  boundarySource?: string;
  sourceName?: string;
  sourceUrl?: string;
  visibility?: string;
  status?: string;
  notes?: string;
};

export type RuralClusterFilters = {
  q?: string;
  clusterType?: string;
  status?: string;
  visibility?: string;
  adminAreaId?: string;
};

function toQueryString(filters?: RuralClusterFilters) {
  const params = new URLSearchParams();
  Object.entries(filters ?? {}).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function getRuralClusters(filters?: RuralClusterFilters) {
  const response = await apiRequest<unknown>(`/rural-clusters${toQueryString(filters)}`);
  return normalizeList<RuralCluster>(response);
}

export function createRuralCluster(payload: RuralClusterPayload) {
  return apiRequest<RuralCluster>('/rural-clusters', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function updateRuralCluster(id: string, payload: Partial<RuralClusterPayload>) {
  return apiRequest<RuralCluster>(`/rural-clusters/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function approveRuralCluster(id: string) {
  return apiRequest<RuralCluster>(`/rural-clusters/${id}/approve`, { method: 'POST' });
}

export function activateRuralCluster(id: string) {
  return apiRequest<RuralCluster>(`/rural-clusters/${id}/activate`, { method: 'POST' });
}
