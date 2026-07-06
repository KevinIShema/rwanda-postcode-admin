'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  DataTable,
  EmptyState,
  ErrorState,
  FormInput,
  LoadingState,
  Modal,
  PrimaryButton,
  StatusBadge,
  type DataTableColumn,
} from '@/components/ui';
import { displayValue, formatDate } from '@/lib/display';
import { createImportJob, getImports } from '@/services/importService';
import type { ImportJob } from '@/types';

const emptyForm = {
  type: '',
  source: '',
  fileName: '',
};

export default function ImportsPage() {
  const [imports, setImports] = useState<ImportJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  async function loadImports() {
    setError('');
    setIsLoading(true);
    try {
      setImports(await getImports());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load import jobs.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadImports();
  }, []);

  const columns: Array<DataTableColumn<ImportJob>> = [
    { key: 'id', header: 'ID', render: (job) => job.id },
    { key: 'type', header: 'Type', render: (job) => displayValue(job.type) },
    { key: 'source', header: 'Source', render: (job) => displayValue(job.source) },
    { key: 'fileName', header: 'File', render: (job) => displayValue(job.fileName) },
    { key: 'processed', header: 'Processed', render: (job) => `${job.processedRows ?? 0}/${job.totalRows ?? 0}` },
    { key: 'errors', header: 'Errors', render: (job) => displayValue(job.errorRows ?? 0) },
    { key: 'status', header: 'Status', render: (job) => <StatusBadge status={job.status} /> },
    { key: 'createdAt', header: 'Created', render: (job) => formatDate(job.createdAt) },
  ];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');

    try {
      await createImportJob(form);
      setMessage('Import job created.');
      setIsModalOpen(false);
      await loadImports();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to create import job.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Imports</h1>
          <p>Track GIS and addressing import jobs.</p>
        </div>
        <PrimaryButton type="button" onClick={() => setIsModalOpen(true)}>
          Create Import Job
        </PrimaryButton>
      </div>

      <div className="state">
        Upload and import processing is coming later. This page only creates and lists import jobs exposed by the current API.
      </div>
      <br />
      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading import jobs..." /> : null}
      {!isLoading && !error && imports.length === 0 ? <EmptyState title="No import jobs" /> : null}
      {!isLoading && imports.length > 0 ? (
        <div className="card">
          <DataTable columns={columns} rows={imports} getRowKey={(job) => job.id} />
        </div>
      ) : null}

      <Modal title="Create Import Job" isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput label="Type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} />
            <FormInput label="Source" value={form.source} onChange={(event) => setForm({ ...form, source: event.target.value })} />
            <FormInput label="File name" value={form.fileName} onChange={(event) => setForm({ ...form, fileName: event.target.value })} />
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
    </main>
  );
}
