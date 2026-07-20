'use client';

import { useEffect, useState } from 'react';
import { DataTable, EmptyState, ErrorState, LoadingState, Modal, PrimaryButton, StatusBadge, type DataTableColumn } from '@/components/ui';
import { displayValue } from '@/lib/display';
import {
  getOfficialDataConflicts,
  ignoreOfficialDataConflict,
  resolveOfficialDataConflict,
  reviewOfficialDataConflict,
} from '@/services/officialDataService';
import type { OfficialDataConflict } from '@/types';

export default function OfficialDataConflictsPage() {
  const [conflicts, setConflicts] = useState<OfficialDataConflict[]>([]);
  const [selectedConflict, setSelectedConflict] = useState<OfficialDataConflict | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionId, setActionId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      setConflicts(await getOfficialDataConflicts());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load official data conflicts.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function runAction(conflict: OfficialDataConflict, label: string, action: (id: string) => Promise<OfficialDataConflict>) {
    setActionId(`${label}-${conflict.id}`);
    setError('');
    setMessage('');
    try {
      await action(conflict.id);
      setMessage(`Conflict ${label}.`);
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Unable to update conflict.');
    } finally {
      setActionId('');
    }
  }

  const columns: Array<DataTableColumn<OfficialDataConflict>> = [
    { key: 'datasetType', header: 'Dataset type', render: (conflict) => displayValue(conflict.datasetType) },
    { key: 'recordCode', header: 'Record code', render: (conflict) => displayValue(conflict.recordCode) },
    { key: 'recordName', header: 'Record name', render: (conflict) => displayValue(conflict.recordName) },
    { key: 'conflictType', header: 'Conflict type', render: (conflict) => displayValue(conflict.conflictType) },
    { key: 'severity', header: 'Severity', render: (conflict) => <StatusBadge status={conflict.severity} /> },
    { key: 'message', header: 'Message', render: (conflict) => conflict.message },
    { key: 'status', header: 'Status', render: (conflict) => <StatusBadge status={conflict.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (conflict) => (
        <div className="button-row">
          <PrimaryButton type="button" variant="secondary" onClick={() => setSelectedConflict(conflict)}>
            Details
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runAction(conflict, 'reviewed', reviewOfficialDataConflict)}>
            Review
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runAction(conflict, 'resolved', resolveOfficialDataConflict)}>
            Resolve
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runAction(conflict, 'ignored', ignoreOfficialDataConflict)}>
            Ignore
          </PrimaryButton>
        </div>
      ),
    },
  ];

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Official Data Conflicts</h1>
          <p>Review official source conflicts before treating imported records as production-ready.</p>
        </div>
      </div>

      <div className="warning-stack">
        <div className="warning-banner">Unverified data must not be used to activate official postcodes.</div>
        <div className="warning-banner">Existing postcode evidence is imported into audit first.</div>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading official data conflicts..." /> : null}
      {!isLoading && !error && conflicts.length === 0 ? <EmptyState title="No official data conflicts" /> : null}
      {!isLoading && conflicts.length > 0 ? (
        <div className="card">
          <DataTable columns={columns} rows={conflicts} getRowKey={(conflict) => conflict.id} />
        </div>
      ) : null}

      <Modal title="Conflict Details" isOpen={Boolean(selectedConflict)} onClose={() => setSelectedConflict(null)}>
        <div className="detail-grid">
          <p><strong>Record:</strong> {displayValue(selectedConflict?.recordCode ?? selectedConflict?.recordName)}</p>
          <p><strong>Import source:</strong> {displayValue(selectedConflict?.importRun?.source?.name)}</p>
          <p><strong>Message:</strong> {displayValue(selectedConflict?.message)}</p>
        </div>
        <pre className="json-panel">{JSON.stringify(selectedConflict?.details ?? {}, null, 2)}</pre>
      </Modal>
    </main>
  );
}
