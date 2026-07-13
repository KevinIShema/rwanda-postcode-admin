import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type {
  PostcodeCandidate,
  PostcodeGenerationPreviewRow,
  PostcodeGenerationRule,
} from '@/types';

export type PostcodeGenerationRulePayload = {
  name: string;
  description?: string;
  scope: string;
  formatPattern: string;
  countryCode?: string;
  prefixStrategy: string;
  unitStrategy: string;
  startSequence?: number;
  currentSequence?: number;
  allowRoadCodeLink?: boolean;
  requireExistingAuditCheck?: boolean;
  status?: string;
};

export type PilotGenerationPayload = {
  generationRuleId: string;
  adminAreaId: string;
  roadIds?: string[];
  count?: number;
  startSequence?: number;
  prefix?: string;
};

export type PostcodeCandidatePayload = {
  status?: string;
  type?: string;
  centroidLat?: number;
  centroidLng?: number;
  conflictReason?: string;
  reviewNotes?: string;
};

function toQueryString(filters?: Record<string, string | undefined>) {
  const params = new URLSearchParams();
  Object.entries(filters ?? {}).forEach(([key, value]) => {
    if (value) {
      params.set(key, value);
    }
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function getPostcodeGenerationRules() {
  const response = await apiRequest<unknown>('/postcode-generation/rules');
  return normalizeList<PostcodeGenerationRule>(response);
}

export function createPostcodeGenerationRule(payload: PostcodeGenerationRulePayload) {
  return apiRequest<PostcodeGenerationRule>('/postcode-generation/rules', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function updatePostcodeGenerationRule(id: string, payload: Partial<PostcodeGenerationRulePayload>) {
  return apiRequest<PostcodeGenerationRule>(`/postcode-generation/rules/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function activatePostcodeGenerationRule(id: string) {
  return apiRequest<PostcodeGenerationRule>(`/postcode-generation/rules/${id}/activate`, { method: 'POST' });
}

export function retirePostcodeGenerationRule(id: string) {
  return apiRequest<PostcodeGenerationRule>(`/postcode-generation/rules/${id}/retire`, { method: 'POST' });
}

export async function previewPilotPostcodes(payload: PilotGenerationPayload) {
  const response = await apiRequest<unknown>('/postcode-generation/preview', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
  return normalizeList<PostcodeGenerationPreviewRow>(response);
}

export async function generatePilotPostcodes(payload: PilotGenerationPayload) {
  const response = await apiRequest<unknown>('/postcode-generation/generate-pilot', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
  return normalizeList<PostcodeCandidate>(response);
}

export async function getPostcodeCandidates(filters?: Record<string, string | undefined>) {
  const response = await apiRequest<unknown>(`/postcode-generation/candidates${toQueryString(filters)}`);
  return normalizeList<PostcodeCandidate>(response);
}

export function updatePostcodeCandidate(id: string, payload: Partial<PostcodeCandidatePayload>) {
  return apiRequest<PostcodeCandidate>(`/postcode-generation/candidates/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function submitPostcodeCandidateReview(id: string) {
  return apiRequest<PostcodeCandidate>(`/postcode-generation/candidates/${id}/submit-review`, { method: 'POST' });
}

export function approvePostcodeCandidate(id: string) {
  return apiRequest<PostcodeCandidate>(`/postcode-generation/candidates/${id}/approve`, { method: 'POST' });
}

export function rejectPostcodeCandidate(id: string, reviewNotes?: string) {
  return apiRequest<PostcodeCandidate>(`/postcode-generation/candidates/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify(cleanPayload({ reviewNotes })),
  });
}

export function adoptPostcodeCandidate(id: string) {
  return apiRequest<{ postcode: unknown; candidate: PostcodeCandidate }>(`/postcode-generation/candidates/${id}/adopt`, { method: 'POST' });
}
