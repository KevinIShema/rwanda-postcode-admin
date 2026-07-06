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
import { createPublicCorrection, getCorrections } from '@/services/correctionService';
import type { Correction } from '@/types';

const emptyForm = {
  addressId: '',
  addressUid: '',
  type: '',
  description: '',
  requestedByName: '',
  requestedByEmail: '',
};

export default function CorrectionsPage() {
  const [corrections, setCorrections] = useState<Correction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  async function loadCorrections() {
    setError('');
    setIsLoading(true);
    try {
      setCorrections(await getCorrections());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load corrections.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadCorrections();
  }, []);

  const columns: Array<DataTableColumn<Correction>> = [
    { key: 'id', header: 'ID', render: (correction) => correction.id },
    { key: 'address', header: 'Address', render: (correction) => displayValue(correction.address?.addressUid ?? correction.addressUid) },
    { key: 'type', header: 'Type', render: (correction) => displayValue(correction.type) },
    { key: 'description', header: 'Description', render: (correction) => displayValue(correction.description) },
    { key: 'requester', header: 'Requester', render: (correction) => displayValue(correction.requestedByName ?? correction.requestedByEmail) },
    { key: 'status', header: 'Status', render: (correction) => <StatusBadge status={correction.status} /> },
    { key: 'createdAt', header: 'Created', render: (correction) => formatDate(correction.createdAt) },
    {
      key: 'actions',
      header: 'Actions',
      render: () => (
        <div className="button-row">
          {/* TODO: Enable these when the backend exposes correction approve/reject endpoints. */}
          <PrimaryButton type="button" variant="secondary" disabled>
            Approve
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled>
            Reject
          </PrimaryButton>
        </div>
      ),
    },
  ];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');

    try {
      await createPublicCorrection(form);
      setMessage('Correction request created.');
      setIsModalOpen(false);
      await loadCorrections();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to create correction request.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Corrections</h1>
          <p>Review public correction requests submitted against address records.</p>
        </div>
        <PrimaryButton type="button" onClick={() => setIsModalOpen(true)}>
          Create Public Correction
        </PrimaryButton>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading corrections..." /> : null}
      {!isLoading && !error && corrections.length === 0 ? <EmptyState title="No correction requests" /> : null}
      {!isLoading && corrections.length > 0 ? (
        <div className="card">
          <DataTable columns={columns} rows={corrections} getRowKey={(correction) => correction.id} />
        </div>
      ) : null}

      <Modal title="Create Public Correction" isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput label="Address ID" value={form.addressId} onChange={(event) => setForm({ ...form, addressId: event.target.value })} />
            <FormInput label="Address UID" value={form.addressUid} onChange={(event) => setForm({ ...form, addressUid: event.target.value })} />
            <FormInput label="Type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} />
            <FormInput
              label="Description"
              required
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
            <FormInput
              label="Requester name"
              value={form.requestedByName}
              onChange={(event) => setForm({ ...form, requestedByName: event.target.value })}
            />
            <FormInput
              label="Requester email"
              type="email"
              value={form.requestedByEmail}
              onChange={(event) => setForm({ ...form, requestedByEmail: event.target.value })}
            />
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
