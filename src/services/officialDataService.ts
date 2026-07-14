import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { OfficialDataConflict, OfficialDataImportRun, OfficialDataSource } from '@/types';

export type OfficialDataSourcePayload = {
  sourceKey: string;
  name: string;
  sourceType: string;
  datasetType: string;
  url?: string;
  license?: string;
  officialStatus: string;
  notes?: string;
  lastDownloadedAt?: string;
};

export type OfficialDataImportRunPayload = {
  sourceId: string;
  status?: string;
  recordsSeen?: number;
  recordsInserted?: number;
  recordsUpdated?: number;
  recordsSkipped?: number;
  recordsConflicting?: number;
  reportPath?: string;
  logJson?: Record<string, unknown>;
  startedAt?: string;
  finishedAt?: string;
};

export async function getOfficialDataSources() {
  const response = await apiRequest<unknown>('/official-data/sources');
  return normalizeList<OfficialDataSource>(response);
}

export function createOfficialDataSource(payload: OfficialDataSourcePayload) {
  return apiRequest<OfficialDataSource>('/official-data/sources', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function updateOfficialDataSource(id: string, payload: Partial<OfficialDataSourcePayload>) {
  return apiRequest<OfficialDataSource>(`/official-data/sources/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export async function getOfficialDataImportRuns() {
  const response = await apiRequest<unknown>('/official-data/import-runs');
  return normalizeList<OfficialDataImportRun>(response);
}

export function createOfficialDataImportRun(payload: OfficialDataImportRunPayload) {
  return apiRequest<OfficialDataImportRun>('/official-data/import-runs', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function updateOfficialDataImportRun(id: string, payload: Partial<OfficialDataImportRunPayload>) {
  return apiRequest<OfficialDataImportRun>(`/official-data/import-runs/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export async function getOfficialDataConflicts() {
  const response = await apiRequest<unknown>('/official-data/conflicts');
  return normalizeList<OfficialDataConflict>(response);
}

export function reviewOfficialDataConflict(id: string) {
  return apiRequest<OfficialDataConflict>(`/official-data/conflicts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'REVIEWED' }),
  });
}

export function resolveOfficialDataConflict(id: string) {
  return apiRequest<OfficialDataConflict>(`/official-data/conflicts/${id}/resolve`, { method: 'POST' });
}

export function ignoreOfficialDataConflict(id: string) {
  return apiRequest<OfficialDataConflict>(`/official-data/conflicts/${id}/ignore`, { method: 'POST' });
}
