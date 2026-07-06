import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { Correction } from '@/types';

export type PublicCorrectionPayload = {
  addressId?: string;
  addressUid?: string;
  type?: string;
  description: string;
  requestedByName?: string;
  requestedByEmail?: string;
};

export async function getCorrections() {
  const response = await apiRequest<unknown>('/corrections');
  return normalizeList<Correction>(response);
}

export function createPublicCorrection(payload: PublicCorrectionPayload) {
  return apiRequest<Correction>('/public/corrections', {
    method: 'POST',
    auth: false,
    body: JSON.stringify(cleanPayload(payload)),
  });
}
