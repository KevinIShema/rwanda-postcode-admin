import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { SpecialPostcodeRequest } from '@/types';

export type SpecialPostcodeRequestPayload = {
  publicPlaceId?: string;
  requestedCode?: string;
  reason?: string;
  expectedDeliveryVolume?: number;
  status?: string;
  reviewNotes?: string;
  adoptedPostcodeId?: string;
};

export async function getSpecialPostcodeRequests() {
  const response = await apiRequest<unknown>('/special-postcode-requests');
  return normalizeList<SpecialPostcodeRequest>(response);
}

export function createSpecialPostcodeRequest(payload: SpecialPostcodeRequestPayload) {
  return apiRequest<SpecialPostcodeRequest>('/special-postcode-requests', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function updateSpecialPostcodeRequest(id: string, payload: Partial<SpecialPostcodeRequestPayload>) {
  return apiRequest<SpecialPostcodeRequest>(`/special-postcode-requests/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function submitSpecialPostcodeRequestReview(id: string) {
  return apiRequest<SpecialPostcodeRequest>(`/special-postcode-requests/${id}/submit-review`, { method: 'POST' });
}

export function approveSpecialPostcodeRequest(id: string) {
  return apiRequest<SpecialPostcodeRequest>(`/special-postcode-requests/${id}/approve`, { method: 'POST' });
}

export function rejectSpecialPostcodeRequest(id: string) {
  return apiRequest<SpecialPostcodeRequest>(`/special-postcode-requests/${id}/reject`, { method: 'POST' });
}

export function adoptSpecialPostcodeRequest(id: string) {
  return apiRequest<{ postcode: unknown; request: SpecialPostcodeRequest }>(`/special-postcode-requests/${id}/adopt`, { method: 'POST' });
}
