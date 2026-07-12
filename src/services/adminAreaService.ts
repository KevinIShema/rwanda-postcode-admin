import { apiRequest, cleanPayload, normalizeList } from './apiClient';
import type { AdminArea, AdminAreaBoundaryCollection, AdminAreaBoundaryFeature } from '@/types';

export type AdminAreaPayload = {
  code: string;
  name: string;
  nameRw?: string;
  nameFr?: string;
  level: string;
  parentId?: string;
  centroidLat?: number;
  centroidLng?: number;
};

export type AdminAreaBoundaryFilters = Record<string, string | number | boolean | null | undefined>;

export async function getAdminAreas() {
  const response = await apiRequest<unknown>('/admin-areas');
  return normalizeList<AdminArea>(response);
}

function isBoundaryFeature(value: unknown): value is AdminAreaBoundaryFeature {
  return Boolean(
    value &&
      typeof value === 'object' &&
      (value as { type?: unknown }).type === 'Feature' &&
      'geometry' in value &&
      'properties' in value,
  );
}

function isBoundaryCollection(value: unknown): value is AdminAreaBoundaryCollection {
  return Boolean(
    value &&
      typeof value === 'object' &&
      (value as { type?: unknown }).type === 'FeatureCollection' &&
      Array.isArray((value as { features?: unknown }).features),
  );
}

function normalizeBoundaryCollection(value: unknown): AdminAreaBoundaryCollection {
  if (isBoundaryCollection(value)) {
    return {
      type: 'FeatureCollection',
      features: value.features.filter(isBoundaryFeature),
    };
  }

  if (value && typeof value === 'object') {
    const container = value as { data?: unknown; value?: unknown; items?: unknown };
    const nested = container.data ?? container.value ?? container.items;

    if (isBoundaryCollection(nested)) {
      return normalizeBoundaryCollection(nested);
    }

    if (Array.isArray(nested)) {
      return {
        type: 'FeatureCollection',
        features: nested.filter(isBoundaryFeature),
      };
    }
  }

  if (Array.isArray(value)) {
    return {
      type: 'FeatureCollection',
      features: value.filter(isBoundaryFeature),
    };
  }

  return {
    type: 'FeatureCollection',
    features: [],
  };
}

function toQueryString(filters?: AdminAreaBoundaryFilters) {
  if (!filters) {
    return '';
  }

  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  });

  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function getAdminAreaBoundaries(filters?: AdminAreaBoundaryFilters) {
  const response = await apiRequest<unknown>(`/admin-areas/boundaries${toQueryString(filters)}`);
  return normalizeBoundaryCollection(response);
}

export function createAdminArea(payload: AdminAreaPayload) {
  return apiRequest<AdminArea>('/admin-areas', {
    method: 'POST',
    body: JSON.stringify(cleanPayload(payload)),
  });
}

export function updateAdminArea(id: string, payload: Partial<AdminAreaPayload>) {
  return apiRequest<AdminArea>(`/admin-areas/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cleanPayload(payload)),
  });
}
