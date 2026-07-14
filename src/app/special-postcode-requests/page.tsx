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
import { displayValue, formatDate } from '@/lib/display';
import { getPublicPlaces } from '@/services/publicPlaceService';
import {
  adoptSpecialPostcodeRequest,
  approveSpecialPostcodeRequest,
  createSpecialPostcodeRequest,
  getSpecialPostcodeRequests,
  rejectSpecialPostcodeRequest,
  submitSpecialPostcodeRequestReview,
  updateSpecialPostcodeRequest,
  type SpecialPostcodeRequestPayload,
} from '@/services/specialPostcodeRequestService';
import type { PublicPlace, SpecialPostcodeRequest } from '@/types';

const statuses = ['DRAFT', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'ADOPTED', 'CANCELLED'];

const emptyForm = {
  publicPlaceId: '',
  requestedCode: '',
  reason: '',
  expectedDeliveryVolume: '',
  status: 'DRAFT',
  reviewNotes: '',
  adoptedPostcodeId: '',
};

function numberOrUndefined(value: string) {
  if (!value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export default function SpecialPostcodeRequestsPage() {
  const [requests, setRequests] = useState<SpecialPostcodeRequest[]>([]);
  const [publicPlaces, setPublicPlaces] = useState<PublicPlace[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<SpecialPostcodeRequest | null>(null);
  const [actionId, setActionId] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [requestRows, placeRows] = await Promise.all([getSpecialPostcodeRequests(), getPublicPlaces()]);
      setRequests(requestRows);
      setPublicPlaces(placeRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load special postcode requests.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const publicPlaceOptions = useMemo(
    () => publicPlaces.map((place) => ({ value: place.id, label: `${place.placeUid} - ${place.name}` })),
    [publicPlaces],
  );

  async function runAction(request: SpecialPostcodeRequest, label: string, action: (id: string) => Promise<unknown>, confirmMessage?: string) {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    setActionId(`${label}-${request.id}`);
    setError('');
    setMessage('');
    try {
      await action(request.id);
      setMessage(`${label} completed.`);
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : `Unable to ${label.toLowerCase()}.`);
    } finally {
      setActionId('');
    }
  }

  const columns: Array<DataTableColumn<SpecialPostcodeRequest>> = [
    { key: 'publicPlace', header: 'Public place', render: (request) => displayValue(request.publicPlace?.name ?? request.publicPlace?.placeUid) },
    { key: 'requestedCode', header: 'Requested code', render: (request) => displayValue(request.requestedCode) },
    { key: 'reason', header: 'Reason', render: (request) => displayValue(request.reason) },
    { key: 'expectedDeliveryVolume', header: 'Volume', render: (request) => displayValue(request.expectedDeliveryVolume) },
    { key: 'status', header: 'Status', render: (request) => <StatusBadge status={request.status} /> },
    { key: 'approvedAt', header: 'Approved', render: (request) => formatDate(request.approvedAt) },
    {
      key: 'actions',
      header: 'Actions',
      render: (request) => (
        <div className="button-row">
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => openEdit(request)}>
            Edit
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runAction(request, 'Submit review', submitSpecialPostcodeRequestReview)}>
            Submit review
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runAction(request, 'Approve', approveSpecialPostcodeRequest, 'Approve this special postcode request?')}>
            Approve
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runAction(request, 'Reject', rejectSpecialPostcodeRequest)}>
            Reject
          </PrimaryButton>
          <PrimaryButton type="button" disabled={Boolean(actionId) || request.status !== 'APPROVED'} onClick={() => runAction(request, 'Adopt', adoptSpecialPostcodeRequest, 'Adopting this request creates or links an official postcode.')}>
            Adopt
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

  function openEdit(request: SpecialPostcodeRequest) {
    setEditing(request);
    setForm({
      publicPlaceId: request.publicPlaceId ?? '',
      requestedCode: request.requestedCode ?? '',
      reason: request.reason ?? '',
      expectedDeliveryVolume: request.expectedDeliveryVolume == null ? '' : String(request.expectedDeliveryVolume),
      status: request.status ?? 'DRAFT',
      reviewNotes: request.reviewNotes ?? '',
      adoptedPostcodeId: request.adoptedPostcodeId ?? '',
    });
    setMessage('');
    setIsModalOpen(true);
  }

  function toPayload(): SpecialPostcodeRequestPayload {
    return {
      ...form,
      expectedDeliveryVolume: numberOrUndefined(form.expectedDeliveryVolume),
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');
    try {
      if (editing) {
        await updateSpecialPostcodeRequest(editing.id, toPayload());
        setMessage('Special postcode request updated.');
      } else {
        await createSpecialPostcodeRequest(toPayload());
        setMessage('Special postcode request created.');
      }
      setIsModalOpen(false);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save special postcode request.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Special Postcode Requests</h1>
          <p>Review postcode requests for public institutions and high-volume special places.</p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          Create Request
        </PrimaryButton>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading special postcode requests..." /> : null}
      {!isLoading && !error ? (
        <div className="card table-card">
          {requests.length > 0 ? <DataTable columns={columns} rows={requests} getRowKey={(request) => request.id} /> : <EmptyState title="No special postcode requests" message="Create a request for a public place when needed." />}
        </div>
      ) : null}

      <Modal title={editing ? 'Edit Special Postcode Request' : 'Create Special Postcode Request'} isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <SelectInput label="Public place" required value={form.publicPlaceId} placeholder="Select public place" options={publicPlaceOptions} onChange={(event) => setForm({ ...form, publicPlaceId: event.target.value })} />
            <FormInput label="Requested code" value={form.requestedCode} onChange={(event) => setForm({ ...form, requestedCode: event.target.value })} />
            <FormInput label="Reason" required value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} />
            <FormInput label="Expected delivery volume" type="number" value={form.expectedDeliveryVolume} onChange={(event) => setForm({ ...form, expectedDeliveryVolume: event.target.value })} />
            <SelectInput label="Status" value={form.status} options={statuses.map((status) => ({ value: status, label: status }))} onChange={(event) => setForm({ ...form, status: event.target.value })} />
            <FormInput label="Review notes" value={form.reviewNotes} onChange={(event) => setForm({ ...form, reviewNotes: event.target.value })} />
            <FormInput label="Adopted postcode ID" value={form.adoptedPostcodeId} onChange={(event) => setForm({ ...form, adoptedPostcodeId: event.target.value })} />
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
