import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { ExistingPostcodeAudit } from '@/types';

export type ExistingPostcodeAuditPayload = {
  code?: string;
  areaName?: string;
  adminAreaCode?: string;
  adminAreaId?: string;
  sourceName?: string;
  sourceUrl?: string;
  sourceType?: string;
  officialStatus?: string;
  confidenceScore?: number;
  evidenceNotes?: string;
};

export async function getExistingPostcodeAudits() {
  const response = await apiRequest<unknown>('/existing-postcode-audits');
  return normalizeList<ExistingPostcodeAudit>(response);
}

export function createExistingPostcodeAudit(payload: ExistingPostcodeAuditPayload) {
  return apiRequest<ExistingPostcodeAudit>('/existing-postcode-audits', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function updateExistingPostcodeAudit(id: string, payload: Partial<ExistingPostcodeAuditPayload>) {
  return apiRequest<ExistingPostcodeAudit>(`/existing-postcode-audits/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function verifyExistingPostcodeAudit(id: string) {
  return apiRequest<ExistingPostcodeAudit>(`/existing-postcode-audits/${id}/verify`, { method: 'POST' });
}

export function linkExistingPostcodeAudit(id: string, officialPostcodeId: string) {
  return apiRequest<ExistingPostcodeAudit>(`/existing-postcode-audits/${id}/link-postcode`, {
    method: 'POST',
    body: JSON.stringify({ officialPostcodeId }),
  });
}
