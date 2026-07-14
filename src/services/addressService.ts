import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { Address } from '@/types';

export type AddressPayload = {
  addressUid?: string;
  postcodeId: string;
  adminAreaId: string;
  roadId?: string;
  parcelId?: string;
  buildingId?: string;
  houseNumber?: string;
  unitNumber?: string;
  buildingName?: string;
  landmark?: string;
  latitude?: number;
  longitude?: number;
};

export async function getAddresses() {
  const response = await apiRequest<unknown>('/addresses');
  return normalizeList<Address>(response);
}

export function getAddress(id: string) {
  return apiRequest<Address>(`/addresses/${id}`);
}

export function createAddress(payload: AddressPayload) {
  return apiRequest<Address>('/addresses', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function submitAddressReview(id: string) {
  return apiRequest<Address>(`/addresses/${id}/submit-review`, { method: 'POST' });
}

export function approveAddress(id: string) {
  return apiRequest<Address>(`/addresses/${id}/approve`, { method: 'POST' });
}

export function activateAddress(id: string) {
  return apiRequest<Address>(`/addresses/${id}/activate`, { method: 'POST' });
}

export function rejectAddress(id: string, notes?: string) {
  return apiRequest<Address>(`/addresses/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify(cleanPayload({ notes })),
  });
}

export function requestAddressCorrection(id: string, notes?: string) {
  return apiRequest<Address>(`/addresses/${id}/request-correction`, {
    method: 'POST',
    body: JSON.stringify(cleanPayload({ notes })),
  });
}
