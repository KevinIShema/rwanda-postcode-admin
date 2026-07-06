import { apiRequest, normalizeList } from './apiClient';
import type { Approval } from '@/types';

export async function getApprovals(status?: string) {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const response = await apiRequest<unknown>(`/approvals${query}`);
  return normalizeList<Approval>(response);
}
