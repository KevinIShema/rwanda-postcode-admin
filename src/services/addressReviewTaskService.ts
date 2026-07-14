import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { AddressReviewTask } from '@/types';

export type AddressReviewTaskFilters = {
  priority?: string;
  status?: string;
  assignedToId?: string;
  addressId?: string;
};

export type AddressReviewDecisionPayload = {
  notes?: string;
  assignedToId?: string;
  assignedToUserId?: string;
};

function toQueryString(filters?: AddressReviewTaskFilters) {
  const params = new URLSearchParams();
  Object.entries(filters ?? {}).forEach(([key, value]) => {
    if (value) {
      params.set(key, value);
    }
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

function postTaskAction(id: string, action: string, payload: AddressReviewDecisionPayload = {}) {
  return apiRequest<AddressReviewTask>(`/address-review-tasks/${id}/${action}`, {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

function patchTask(id: string, payload: { status?: string; priority?: string; decisionNotes?: string }) {
  return apiRequest<AddressReviewTask>(`/address-review-tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

function postDecision(id: string, decision: 'APPROVE' | 'REJECT' | 'REQUEST_CORRECTION' | 'NEEDS_FIELD_VERIFICATION', notes?: string) {
  return apiRequest<AddressReviewTask>(`/address-review-tasks/${id}/decision`, {
    method: 'POST',
    body: JSON.stringify(cleanPayload({ decision, decisionNotes: notes })),
  });
}

export async function getAddressReviewTasks(filters?: AddressReviewTaskFilters) {
  const response = await apiRequest<unknown>(`/address-review-tasks${toQueryString(filters)}`);
  return normalizeList<AddressReviewTask>(response);
}

export function assignAddressReviewTask(id: string, assignedToId: string, notes?: string) {
  return postTaskAction(id, 'assign', { assignedToUserId: assignedToId, notes });
}

export function startAddressReviewTask(id: string, notes?: string) {
  return patchTask(id, { status: 'IN_PROGRESS', decisionNotes: notes });
}

export function approveAddressReviewTask(id: string, notes?: string) {
  return postDecision(id, 'APPROVE', notes);
}

export function rejectAddressReviewTask(id: string, notes?: string) {
  return postDecision(id, 'REJECT', notes);
}

export function requestAddressReviewCorrection(id: string, notes?: string) {
  return postDecision(id, 'REQUEST_CORRECTION', notes);
}

export function closeAddressReviewTask(id: string, notes?: string) {
  return patchTask(id, { status: 'CLOSED', decisionNotes: notes });
}
