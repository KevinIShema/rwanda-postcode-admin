import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { Postcode } from '@/types';

export type PostcodePayload = {
  code: string;
  prefix: string;
  districtPart: string;
  sectorPart: string;
  unitPart: string;
  type: string;
  adminAreaId: string;
  centroidLat?: number;
  centroidLng?: number;
};

export type GeneratePostcodePayload = {
  adminAreaId: string;
  type?: string;
};

export async function getPostcodes() {
  const response = await apiRequest<unknown>('/postcodes');
  return normalizeList<Postcode>(response);
}

export function createPostcode(payload: PostcodePayload) {
  return apiRequest<Postcode>('/postcodes', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function generatePostcode(payload: GeneratePostcodePayload) {
  return apiRequest<Postcode>('/postcodes/generate', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function getPostcodeByCode(code: string) {
  return apiRequest<Postcode>(`/postcodes/${encodeURIComponent(code)}`);
}
