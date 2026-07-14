'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  DataTable,
  EmptyState,
  ErrorState,
  LoadingState,
  PrimaryButton,
  SelectInput,
  StatusBadge,
  type DataTableColumn,
} from '@/components/ui';
import { displayValue, formatDate } from '@/lib/display';
import { getAddresses } from '@/services/addressService';
import { getAddressQualityChecks, getAddressQualitySummary, runAddressQualityChecks } from '@/services/addressQualityService';
import { getAddressReviewTasks } from '@/services/addressReviewTaskService';
import { getAdminAreas } from '@/services/adminAreaService';
import { getPostcodes } from '@/services/postcodeService';
import type { Address, AddressQualityCheck, AddressQualitySummary, AddressReviewTask, AdminArea, Postcode } from '@/types';

const emptySummary: AddressQualitySummary = {
  totalAddresses: 0,
  activeAddresses: 0,
  underReview: 0,
  failedQualityChecks: 0,
  warnings: 0,
  openReviewTasks: 0,
  criticalIssues: 0,
};

const summaryCards: Array<{ key: keyof AddressQualitySummary; title: string }> = [
  { key: 'totalAddresses', title: 'Total addresses' },
  { key: 'activeAddresses', title: 'Active addresses' },
  { key: 'underReview', title: 'Under review' },
  { key: 'failedQualityChecks', title: 'Failed quality checks' },
  { key: 'warnings', title: 'Warnings' },
  { key: 'openReviewTasks', title: 'Open review tasks' },
  { key: 'criticalIssues', title: 'Critical issues' },
];

function uniqueOptions(values: Array<string | number | null | undefined>) {
  return Array.from(new Set(values.filter((value): value is string | number => value !== null && value !== undefined && value !== '')))
    .map(String)
    .sort()
    .map((value) => ({ value, label: value }));
}

function getAddressId(check: AddressQualityCheck) {
  return check.addressId ?? check.address?.id ?? '';
}

export default function AddressQualityPage() {
  const [summary, setSummary] = useState<AddressQualitySummary>(emptySummary);
  const [checks, setChecks] = useState<AddressQualityCheck[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [reviewTasks, setReviewTasks] = useState<AddressReviewTask[]>([]);
  const [adminAreas, setAdminAreas] = useState<AdminArea[]>([]);
  const [postcodes, setPostcodes] = useState<Postcode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionId, setActionId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [checkTypeFilter, setCheckTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [adminAreaFilter, setAdminAreaFilter] = useState('');
  const [postcodeFilter, setPostcodeFilter] = useState('');

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [summaryResult, checkRows, addressRows, reviewTaskRows, areaRows, postcodeRows] = await Promise.all([
        getAddressQualitySummary(),
        getAddressQualityChecks(),
        getAddresses(),
        getAddressReviewTasks(),
        getAdminAreas(),
        getPostcodes(),
      ]);
      setChecks(checkRows);
      setAddresses(addressRows);
      setReviewTasks(reviewTaskRows);
      setAdminAreas(areaRows);
      setPostcodes(postcodeRows);
      setSummary({
        ...summaryResult,
        totalAddresses: addressRows.length,
        activeAddresses: addressRows.filter((address) => address.status === 'ACTIVE').length,
        underReview: addressRows.filter((address) => address.status === 'UNDER_REVIEW').length,
        failedQualityChecks: checkRows.filter((check) => check.status === 'FAILED').length || summaryResult.failedQualityChecks,
        warnings: checkRows.filter((check) => check.status === 'WARNING').length || summaryResult.warnings,
        openReviewTasks: reviewTaskRows.filter((task) => ['OPEN', 'IN_PROGRESS'].includes(task.status ?? '')).length,
        criticalIssues: checkRows.filter((check) => check.status === 'FAILED' && Number(check.severity ?? 0) >= 5).length,
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load address quality data.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const filteredChecks = useMemo(
    () =>
      checks.filter((check) => {
        const address = check.address;
        const adminAreaId = check.adminAreaId ?? address?.adminAreaId ?? '';
        const postcodeId = check.postcodeId ?? address?.postcodeId ?? '';
        return (
          (!checkTypeFilter || check.checkType === checkTypeFilter) &&
          (!statusFilter || check.status === statusFilter) &&
          (!severityFilter || String(check.severity ?? '') === severityFilter) &&
          (!adminAreaFilter || adminAreaId === adminAreaFilter) &&
          (!postcodeFilter || postcodeId === postcodeFilter)
        );
      }),
    [checks, checkTypeFilter, statusFilter, severityFilter, adminAreaFilter, postcodeFilter],
  );

  const visibleAddressIds = useMemo(() => {
    const idsFromChecks = Array.from(new Set(filteredChecks.map(getAddressId).filter(Boolean)));
    return idsFromChecks.length > 0 ? idsFromChecks : addresses.map((address) => address.id);
  }, [addresses, filteredChecks]);
  const adminAreaOptions = useMemo(() => adminAreas.map((area) => ({ value: area.id, label: `${area.code} - ${area.name}` })), [adminAreas]);
  const postcodeOptions = useMemo(() => postcodes.map((postcode) => ({ value: postcode.id, label: postcode.code })), [postcodes]);
  const checkTypeOptions = useMemo(() => uniqueOptions(checks.map((check) => check.checkType)), [checks]);
  const statusOptions = useMemo(() => uniqueOptions(checks.map((check) => check.status)), [checks]);
  const severityOptions = useMemo(() => uniqueOptions(checks.map((check) => check.severity)), [checks]);

  const columns: Array<DataTableColumn<AddressQualityCheck>> = [
    { key: 'addressUid', header: 'Address UID', render: (check) => displayValue(check.addressUid ?? check.address?.addressUid) },
    { key: 'checkType', header: 'Check type', render: (check) => displayValue(check.checkType) },
    { key: 'status', header: 'Status', render: (check) => <StatusBadge status={check.status} /> },
    { key: 'severity', header: 'Severity', render: (check) => displayValue(check.severity) },
    { key: 'message', header: 'Message', render: (check) => displayValue(check.message) },
    { key: 'createdAt', header: 'Created', render: (check) => formatDate(check.createdAt) },
  ];

  async function runVisibleChecks() {
    setActionId('run-visible');
    setError('');
    setMessage('');
    try {
      await runAddressQualityChecks({ addressIds: visibleAddressIds.length > 0 ? visibleAddressIds : undefined });
      setMessage('Quality checks requested.');
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Unable to run quality checks from the admin portal.');
    } finally {
      setActionId('');
    }
  }

  function clearFilters() {
    setCheckTypeFilter('');
    setStatusFilter('');
    setSeverityFilter('');
    setAdminAreaFilter('');
    setPostcodeFilter('');
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Address Quality</h1>
          <p>Review failed checks, warnings, and quality signals before approving public-visible address records.</p>
        </div>
        <PrimaryButton type="button" disabled={Boolean(actionId) || addresses.length === 0} onClick={runVisibleChecks}>
          {actionId ? 'Running...' : 'Run visible checks'}
        </PrimaryButton>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading address quality data..." /> : null}

      {!isLoading && !error ? (
        <>
          <div className="grid">
            {summaryCards.map((card) => (
              <div className="card" key={card.key}>
                <h2>{card.title}</h2>
                <span className="metric">{summary[card.key]}</span>
              </div>
            ))}
          </div>

          <section className="card table-card" style={{ marginTop: 16 }}>
            <div className="filter-grid">
              <SelectInput label="Check type" value={checkTypeFilter} placeholder="All check types" options={checkTypeOptions} onChange={(event) => setCheckTypeFilter(event.target.value)} />
              <SelectInput label="Status" value={statusFilter} placeholder="All statuses" options={statusOptions} onChange={(event) => setStatusFilter(event.target.value)} />
              <SelectInput label="Severity" value={severityFilter} placeholder="All severities" options={severityOptions} onChange={(event) => setSeverityFilter(event.target.value)} />
              <SelectInput label="Admin area" value={adminAreaFilter} placeholder="All admin areas" options={adminAreaOptions} onChange={(event) => setAdminAreaFilter(event.target.value)} />
              <SelectInput label="Postcode" value={postcodeFilter} placeholder="All postcodes" options={postcodeOptions} onChange={(event) => setPostcodeFilter(event.target.value)} />
            </div>
            <div className="table-toolbar">
              <span className="muted">{filteredChecks.length} issues shown</span>
              <PrimaryButton type="button" variant="secondary" onClick={clearFilters}>
                Clear filters
              </PrimaryButton>
            </div>
            {filteredChecks.length > 0 ? (
              <DataTable columns={columns} rows={filteredChecks} getRowKey={(check) => check.id} />
            ) : (
              <EmptyState title="No quality issues" message="Run quality checks or adjust the filters." />
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}
