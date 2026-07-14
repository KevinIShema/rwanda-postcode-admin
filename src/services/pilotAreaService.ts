import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { PilotArea, PilotDatasetSnapshot, PilotReadinessSummary } from '@/types';

export type PilotAreaPayload = {
  pilotKey: string;
  name: string;
  description?: string;
  adminAreaId: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  allowTestData?: boolean;
};

export async function getPilotAreas() {
  const response = await apiRequest<unknown>('/pilot-areas');
  return normalizeList<PilotArea>(response);
}

export function getPilotArea(id: string) {
  return apiRequest<PilotArea>(`/pilot-areas/${id}`);
}

export function createPilotArea(payload: PilotAreaPayload) {
  return apiRequest<PilotArea>('/pilot-areas', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function updatePilotArea(id: string, payload: Partial<PilotAreaPayload>) {
  return apiRequest<PilotArea>(`/pilot-areas/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function runPilotReadinessChecks(id: string) {
  return apiRequest<PilotReadinessSummary>(`/pilot-areas/${id}/run-readiness-checks`, { method: 'POST' });
}

export function getPilotReadiness(id: string) {
  return apiRequest<PilotReadinessSummary>(`/pilot-areas/${id}/readiness`);
}

export function createPilotSnapshot(id: string) {
  return apiRequest<PilotDatasetSnapshot>(`/pilot-areas/${id}/create-snapshot`, { method: 'POST' });
}

export async function getPilotSnapshots(id: string) {
  const response = await apiRequest<unknown>(`/pilot-areas/${id}/snapshots`);
  return normalizeList<PilotDatasetSnapshot>(response);
}

export function markPilotReady(id: string) {
  return apiRequest<PilotArea>(`/pilot-areas/${id}/mark-ready`, { method: 'POST' });
}

export function startPublicPilot(id: string) {
  return apiRequest<PilotArea>(`/pilot-areas/${id}/start-public-pilot`, { method: 'POST' });
}

export function pausePilot(id: string) {
  return apiRequest<PilotArea>(`/pilot-areas/${id}/pause`, { method: 'POST' });
}

export function completePilot(id: string) {
  return apiRequest<PilotArea>(`/pilot-areas/${id}/complete`, { method: 'POST' });
}
