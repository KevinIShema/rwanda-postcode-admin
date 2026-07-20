'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  DataTable,
  EmptyState,
  ErrorState,
  FormInput,
  LoadingState,
  Modal,
  PrimaryButton,
  SelectInput,
  StatusBadge,
  type DataTableColumn,
} from '@/components/ui';
import { displayValue, formatDate, optionalNumber } from '@/lib/display';
import {
  createOfficialDataImportRun,
  getOfficialDataImportRuns,
  getOfficialDataSources,
  type OfficialDataImportRunPayload,
} from '@/services/officialDataService';
import type { OfficialDataImportRun, OfficialDataSource } from '@/types';

const statuses = ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'COMPLETED_WITH_WARNINGS'];

const emptyForm = {
  sourceId: '',
  status: 'PENDING',
  recordsSeen: '',
  recordsInserted: '',
  recordsUpdated: '',
  recordsSkipped: '',
  recordsConflicting: '',
  reportPath: '',
  startedAt: '',
  finishedAt: '',
};

export default function OfficialDataImportRunsPage() {
  const [runs, setRuns] = useState<OfficialDataImportRun[]>([]);
  const [sources, setSources] = useState<OfficialDataSource[]>([]);
  const [selectedRun, setSelectedRun] = useState<OfficialDataImportRun | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState(emptyForm);

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [runRows, sourceRows] = await Promise.all([getOfficialDataImportRuns(), getOfficialDataSources()]);
      setRuns(runRows);
      setSources(sourceRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load official import runs.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const sourceOptions = useMemo(() => sources.map((source) => ({ value: source.id, label: `${source.sourceKey} - ${source.name}` })), [sources]);

  function logSummary(logJson: unknown) {
    if (!logJson || typeof logJson !== 'object') return 'No log summary';
    const entries = Object.entries(logJson as Record<string, unknown>);
    if (entries.length === 0) return 'No log summary';
    return entries
      .slice(0, 3)
      .map(([key, value]) => `${key}: ${typeof value === 'object' ? 'details' : String(value)}`)
      .join(', ');
  }

  const columns: Array<DataTableColumn<OfficialDataImportRun>> = [
    { key: 'source', header: 'Source', render: (run) => displayValue(run.source?.name ?? run.sourceId) },
    { key: 'status', header: 'Status', render: (run) => <StatusBadge status={run.status} /> },
    { key: 'recordsSeen', header: 'Records seen', render: (run) => displayValue(run.recordsSeen) },
    { key: 'inserted', header: 'Inserted', render: (run) => displayValue(run.recordsInserted) },
    { key: 'updated', header: 'Updated', render: (run) => displayValue(run.recordsUpdated) },
    { key: 'skipped', header: 'Skipped', render: (run) => displayValue(run.recordsSkipped) },
    { key: 'conflicting', header: 'Conflicting', render: (run) => displayValue(run.recordsConflicting) },
    { key: 'startedAt', header: 'Started', render: (run) => formatDate(run.startedAt) },
    { key: 'finishedAt', header: 'Finished', render: (run) => formatDate(run.finishedAt) },
    { key: 'reportPath', header: 'Report path', render: (run) => displayValue(run.reportPath) },
    { key: 'logSummary', header: 'Log summary', render: (run) => logSummary(run.logJson) },
    {
      key: 'actions',
      header: 'Actions',
      render: (run) => (
        <PrimaryButton type="button" variant="secondary" onClick={() => setSelectedRun(run)}>
          View details
        </PrimaryButton>
      ),
    },
  ];

  function openCreate() {
    setForm(emptyForm);
    setMessage('');
    setIsModalOpen(true);
  }

  function toPayload(): OfficialDataImportRunPayload {
    return {
      sourceId: form.sourceId,
      status: form.status,
      recordsSeen: optionalNumber(form.recordsSeen),
      recordsInserted: optionalNumber(form.recordsInserted),
      recordsUpdated: optionalNumber(form.recordsUpdated),
      recordsSkipped: optionalNumber(form.recordsSkipped),
      recordsConflicting: optionalNumber(form.recordsConflicting),
      reportPath: form.reportPath,
      startedAt: form.startedAt ? new Date(form.startedAt).toISOString() : undefined,
      finishedAt: form.finishedAt ? new Date(form.finishedAt).toISOString() : undefined,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');
    try {
      await createOfficialDataImportRun(toPayload());
      setMessage('Official data import run logged.');
      setIsModalOpen(false);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to log import run.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Official Data Import Runs</h1>
          <p>Track repeatable official source imports, counts, reports, and log metadata.</p>
        </div>
        <PrimaryButton type="button" onClick={openCreate} disabled={sources.length === 0}>
          Create Import Run
        </PrimaryButton>
      </div>

      <div className="warning-stack">
        <div className="warning-banner">Unverified data must not be used to activate official postcodes.</div>
        <div className="warning-banner">Existing postcode evidence is imported into audit first.</div>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading import runs..." /> : null}
      {!isLoading && !error && runs.length === 0 ? <EmptyState title="No import runs" message="Create a source before logging official import runs." /> : null}
      {!isLoading && runs.length > 0 ? (
        <div className="card">
          <DataTable columns={columns} rows={runs} getRowKey={(run) => run.id} />
        </div>
      ) : null}

      <Modal title="Create Import Run" isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <SelectInput label="Source" required value={form.sourceId} placeholder="Select source" options={sourceOptions} onChange={(event) => setForm({ ...form, sourceId: event.target.value })} />
            <SelectInput label="Status" value={form.status} options={statuses.map((status) => ({ value: status, label: status }))} onChange={(event) => setForm({ ...form, status: event.target.value })} />
            <FormInput label="Records seen" type="number" value={form.recordsSeen} onChange={(event) => setForm({ ...form, recordsSeen: event.target.value })} />
            <FormInput label="Inserted" type="number" value={form.recordsInserted} onChange={(event) => setForm({ ...form, recordsInserted: event.target.value })} />
            <FormInput label="Updated" type="number" value={form.recordsUpdated} onChange={(event) => setForm({ ...form, recordsUpdated: event.target.value })} />
            <FormInput label="Skipped" type="number" value={form.recordsSkipped} onChange={(event) => setForm({ ...form, recordsSkipped: event.target.value })} />
            <FormInput label="Conflicting" type="number" value={form.recordsConflicting} onChange={(event) => setForm({ ...form, recordsConflicting: event.target.value })} />
            <FormInput label="Report path" value={form.reportPath} onChange={(event) => setForm({ ...form, reportPath: event.target.value })} />
            <FormInput label="Started at" type="datetime-local" value={form.startedAt} onChange={(event) => setForm({ ...form, startedAt: event.target.value })} />
            <FormInput label="Finished at" type="datetime-local" value={form.finishedAt} onChange={(event) => setForm({ ...form, finishedAt: event.target.value })} />
          </div>
          <div className="form-actions">
            <PrimaryButton type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </PrimaryButton>
            <PrimaryButton type="submit" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Import Run Details" isOpen={Boolean(selectedRun)} onClose={() => setSelectedRun(null)}>
        <div className="detail-grid">
          <p><strong>Report path:</strong> {displayValue(selectedRun?.reportPath)}</p>
          <p><strong>Started:</strong> {formatDate(selectedRun?.startedAt)}</p>
          <p><strong>Finished:</strong> {formatDate(selectedRun?.finishedAt)}</p>
        </div>
        <pre className="json-panel">{JSON.stringify(selectedRun?.logJson ?? {}, null, 2)}</pre>
      </Modal>
    </main>
  );
}
