import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { ImportJob } from '@/types';

export type ImportJobPayload = {
  type?: string;
  source?: string;
  fileName?: string;
};

export async function getImports() {
  const response = await apiRequest<unknown>('/imports');
  return normalizeList<ImportJob>(response);
}

export function createImportJob(payload: ImportJobPayload) {
  return apiRequest<ImportJob>('/imports', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}
