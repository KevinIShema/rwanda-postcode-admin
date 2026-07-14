import { apiRequest, normalizeList } from './apiClient';
import type { AddressQualityCheck, AddressQualitySummary } from '@/types';

export type AddressQualityFilters = {
  checkType?: string;
  status?: string;
  severity?: string;
  adminAreaId?: string;
  postcodeId?: string;
  addressId?: string;
};

export type RunAddressQualityPayload = {
  addressIds?: string[];
};

const emptySummary: AddressQualitySummary = {
  totalAddresses: 0,
  activeAddresses: 0,
  underReview: 0,
  failedQualityChecks: 0,
  warnings: 0,
  openReviewTasks: 0,
  criticalIssues: 0,
};

function toQueryString(filters?: AddressQualityFilters) {
  const params = new URLSearchParams();
  Object.entries(filters ?? {}).forEach(([key, value]) => {
    if (value) {
      params.set(key, value);
    }
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

function normalizeSummary(value: unknown): AddressQualitySummary {
  if (Array.isArray(value)) {
    return value.reduce<AddressQualitySummary>((summary, row) => {
      const record = row && typeof row === 'object' ? (row as Record<string, unknown>) : {};
      const status = String(record.status ?? '').toUpperCase();
      const countRecord = record._count && typeof record._count === 'object' ? (record._count as Record<string, unknown>) : {};
      const count = Number(countRecord._all ?? record.count ?? 0);

      if (status === 'FAILED') {
        summary.failedQualityChecks += count;
      }
      if (status === 'WARNING') {
        summary.warnings += count;
      }
      return summary;
    }, { ...emptySummary });
  }

  const source = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

  return {
    ...emptySummary,
    totalAddresses: Number(source.totalAddresses ?? source.total_addresses ?? 0),
    activeAddresses: Number(source.activeAddresses ?? source.active_addresses ?? 0),
    underReview: Number(source.underReview ?? source.under_review ?? 0),
    failedQualityChecks: Number(source.failedQualityChecks ?? source.failed_quality_checks ?? 0),
    warnings: Number(source.warnings ?? 0),
    openReviewTasks: Number(source.openReviewTasks ?? source.open_review_tasks ?? 0),
    criticalIssues: Number(source.criticalIssues ?? source.critical_issues ?? 0),
  };
}

export async function getAddressQualitySummary() {
  const response = await apiRequest<unknown>('/address-quality/summary');
  return normalizeSummary(response);
}

export async function getAddressQualityChecks(filters?: AddressQualityFilters) {
  if (filters?.addressId) {
    const response = await apiRequest<unknown>(`/addresses/${filters.addressId}/quality-checks`);
    return normalizeList<AddressQualityCheck>(response);
  }

  const response = await apiRequest<unknown>(`/address-quality/issues${toQueryString({ status: filters?.status })}`);
  return normalizeList<AddressQualityCheck>(response);
}

export async function runAddressQualityChecks(payload: RunAddressQualityPayload = {}) {
  const addressIds = payload.addressIds ?? [];
  if (addressIds.length === 0) {
    return { created: 0, updated: 0, skipped: 0, message: 'No visible address IDs were available to run.' };
  }

  await Promise.all(addressIds.map((addressId) => runAddressQualityChecksForAddress(addressId)));
  return { created: addressIds.length, updated: 0, skipped: 0, message: 'Address quality checks requested.' };
}

export function runAddressQualityChecksForAddress(addressId: string) {
  return apiRequest<{ created?: number; updated?: number; skipped?: number; message?: string }>(`/addresses/${addressId}/run-quality-checks`, {
    method: 'POST',
  });
}
