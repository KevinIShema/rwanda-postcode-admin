'use client';

import { useEffect, useState } from 'react';
import { DataTable, EmptyState, ErrorState, LoadingState, StatusBadge, type DataTableColumn } from '@/components/ui';
import { displayValue, formatDate } from '@/lib/display';
import { getApprovals } from '@/services/approvalService';
import type { Approval } from '@/types';

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getApprovals()
      .then(setApprovals)
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load approvals.'))
      .finally(() => setIsLoading(false));
  }, []);

  const columns: Array<DataTableColumn<Approval>> = [
    { key: 'id', header: 'ID', render: (approval) => approval.id },
    { key: 'entityType', header: 'Entity type', render: (approval) => displayValue(approval.entityType) },
    { key: 'entityId', header: 'Entity ID', render: (approval) => displayValue(approval.entityId) },
    { key: 'requestedBy', header: 'Requested by', render: (approval) => displayValue(approval.requestedBy?.fullName ?? approval.requestedBy?.email) },
    { key: 'approvedBy', header: 'Approved by', render: (approval) => displayValue(approval.approvedBy?.fullName ?? approval.approvedBy?.email) },
    { key: 'status', header: 'Status', render: (approval) => <StatusBadge status={approval.status} /> },
    { key: 'createdAt', header: 'Created', render: (approval) => formatDate(approval.createdAt) },
  ];

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Approvals</h1>
          <p>Read-only view of approval records from the API.</p>
        </div>
      </div>

      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading approvals..." /> : null}
      {!isLoading && !error && approvals.length === 0 ? <EmptyState title="No approval records" /> : null}
      {!isLoading && approvals.length > 0 ? (
        <div className="card">
          <DataTable columns={columns} rows={approvals} getRowKey={(approval) => approval.id} />
          <p className="readonly-note">Approval actions are read-only until the backend exposes write endpoints.</p>
        </div>
      ) : null}
    </main>
  );
}
