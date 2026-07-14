import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { PublicPlace } from '@/types';

export type PublicPlacePayload = {
  placeUid?: string;
  name?: string;
  nameRw?: string;
  nameFr?: string;
  placeType?: string;
  adminAreaId?: string;
  roadId?: string;
  postcodeId?: string;
  addressId?: string;
  latitude?: number;
  longitude?: number;
  landmark?: string;
  publicDescription?: string;
  sourceName?: string;
  sourceUrl?: string;
  officialStatus?: string;
  visibility?: string;
  status?: string;
};

export type PublicPlaceFilters = {
  q?: string;
  placeType?: string;
  visibility?: string;
  status?: string;
  adminAreaId?: string;
};

function toQueryString(filters?: PublicPlaceFilters) {
  const params = new URLSearchParams();
  Object.entries(filters ?? {}).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function getPublicPlaces(filters?: PublicPlaceFilters) {
  const response = await apiRequest<unknown>(`/public-places${toQueryString(filters)}`);
  return normalizeList<PublicPlace>(response);
}

export function createPublicPlace(payload: PublicPlacePayload) {
  return apiRequest<PublicPlace>('/public-places', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function updatePublicPlace(id: string, payload: Partial<PublicPlacePayload>) {
  return apiRequest<PublicPlace>(`/public-places/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function submitPublicPlaceReview(id: string) {
  return apiRequest<PublicPlace>(`/public-places/${id}/submit-review`, { method: 'POST' });
}

export function approvePublicPlace(id: string) {
  return apiRequest<PublicPlace>(`/public-places/${id}/approve`, { method: 'POST' });
}

export function activatePublicPlace(id: string) {
  return apiRequest<PublicPlace>(`/public-places/${id}/activate`, { method: 'POST' });
}

export function retirePublicPlace(id: string) {
  return apiRequest<PublicPlace>(`/public-places/${id}/retire`, { method: 'POST' });
}
