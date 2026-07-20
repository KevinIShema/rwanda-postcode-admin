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
  SelectInput,
  StatusBadge,
  TrustBadge,
  type DataTableColumn,
} from '@/components/ui';
import { displayValue, formatDate } from '@/lib/display';
import {
  createOfficialDataSource,
  getOfficialDataSources,
  updateOfficialDataSource,
  type OfficialDataSourcePayload,
} from '@/services/officialDataService';
import type { OfficialDataSource } from '@/types';

const sourceTypes = ['OFFICIAL_GOVERNMENT', 'GOVERNMENT_HOSTED', 'PUBLIC_DATASET', 'DEVELOPMENT_SAMPLE', 'FIELD_SURVEY'];
const datasetTypes = ['ADMIN_BOUNDARIES', 'ROADS', 'POSTCODES', 'ADDRESSES', 'BUILDINGS', 'PARCELS'];
const officialStatuses = ['VERIFIED_OFFICIAL', 'GOVERNMENT_HOSTED', 'USED_BUT_UNVERIFIED', 'DEVELOPMENT_ONLY', 'CONFLICTING', 'RETIRED'];

const emptyForm = {
  sourceKey: '',
  name: '',
  sourceType: 'GOVERNMENT_HOSTED',
  datasetType: 'ADMIN_BOUNDARIES',
  url: '',
  license: '',
  officialStatus: 'GOVERNMENT_HOSTED',
  notes: '',
  lastDownloadedAt: '',
};

export default function OfficialDataSourcesPage() {
  const [sources, setSources] = useState<OfficialDataSource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState<OfficialDataSource | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      setSources(await getOfficialDataSources());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load official data sources.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const columns: Array<DataTableColumn<OfficialDataSource>> = [
    { key: 'sourceKey', header: 'Source key', render: (source) => source.sourceKey },
    { key: 'name', header: 'Name', render: (source) => source.name },
    { key: 'sourceType', header: 'Source type', render: (source) => <StatusBadge status={source.sourceType} /> },
    { key: 'datasetType', header: 'Dataset type', render: (source) => displayValue(source.datasetType) },
    { key: 'officialStatus', header: 'Official status', render: (source) => <TrustBadge status={source.officialStatus} /> },
    { key: 'lastDownloadedAt', header: 'Last downloaded', render: (source) => formatDate(source.lastDownloadedAt) },
    { key: 'notes', header: 'Notes', render: (source) => displayValue(source.notes) },
    {
      key: 'actions',
      header: 'Actions',
      render: (source) => (
        <div className="button-row">
          {source.url ? (
            <a className="button button-secondary" href={source.url} target="_blank" rel="noreferrer">
              Open URL
            </a>
          ) : null}
          <PrimaryButton type="button" variant="secondary" onClick={() => openEdit(source)}>
            Edit
          </PrimaryButton>
        </div>
      ),
    },
  ];

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setMessage('');
    setIsModalOpen(true);
  }

  function openEdit(source: OfficialDataSource) {
    setEditing(source);
    setForm({
      sourceKey: source.sourceKey,
      name: source.name,
      sourceType: source.sourceType,
      datasetType: source.datasetType,
      url: source.url ?? '',
      license: source.license ?? '',
      officialStatus: source.officialStatus,
      notes: source.notes ?? '',
      lastDownloadedAt: source.lastDownloadedAt ? source.lastDownloadedAt.slice(0, 16) : '',
    });
    setMessage('');
    setIsModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setForm(emptyForm);
    setIsModalOpen(false);
  }

  function toPayload(): OfficialDataSourcePayload {
    return {
      ...form,
      lastDownloadedAt: form.lastDownloadedAt ? new Date(form.lastDownloadedAt).toISOString() : undefined,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');
    try {
      if (editing) {
        await updateOfficialDataSource(editing.id, toPayload());
        setMessage('Official data source updated.');
      } else {
        await createOfficialDataSource(toPayload());
        setMessage('Official data source created.');
      }
      closeModal();
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save official data source.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Official Data Sources</h1>
          <p>Register official, government-hosted, public fallback, and field survey sources for traceable imports.</p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          Create Source
        </PrimaryButton>
      </div>

      <div className="warning-stack">
        <div className="warning-banner">Unverified data must not be used to activate official postcodes.</div>
        <div className="warning-banner">Existing postcode evidence is imported into audit first.</div>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading official data sources..." /> : null}
      {!isLoading && !error && sources.length === 0 ? <EmptyState title="No official data sources" /> : null}
      {!isLoading && sources.length > 0 ? (
        <div className="card">
          <DataTable columns={columns} rows={sources} getRowKey={(source) => source.id} />
        </div>
      ) : null}

      <Modal title={editing ? 'Edit Source' : 'Create Source'} isOpen={isModalOpen} onClose={closeModal}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput label="Source key" required value={form.sourceKey} onChange={(event) => setForm({ ...form, sourceKey: event.target.value })} />
            <FormInput label="Name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            <SelectInput label="Source type" value={form.sourceType} options={sourceTypes.map((value) => ({ value, label: value }))} onChange={(event) => setForm({ ...form, sourceType: event.target.value })} />
            <SelectInput label="Dataset type" value={form.datasetType} options={datasetTypes.map((value) => ({ value, label: value }))} onChange={(event) => setForm({ ...form, datasetType: event.target.value })} />
            <SelectInput label="Official status" value={form.officialStatus} options={officialStatuses.map((value) => ({ value, label: value }))} onChange={(event) => setForm({ ...form, officialStatus: event.target.value })} />
            <FormInput label="URL" value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })} />
            <FormInput label="License" value={form.license} onChange={(event) => setForm({ ...form, license: event.target.value })} />
            <FormInput label="Last downloaded" type="datetime-local" value={form.lastDownloadedAt} onChange={(event) => setForm({ ...form, lastDownloadedAt: event.target.value })} />
            <FormInput label="Notes" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
          </div>
          <div className="form-actions">
            <PrimaryButton type="button" variant="secondary" onClick={closeModal}>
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
