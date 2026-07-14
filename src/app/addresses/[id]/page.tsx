'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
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
import { activateAddress, approveAddress, getAddress } from '@/services/addressService';
import { getAddressQualityChecks, runAddressQualityChecksForAddress } from '@/services/addressQualityService';
import { getAddressReviewTasks, rejectAddressReviewTask, requestAddressReviewCorrection } from '@/services/addressReviewTaskService';
import type { Address, AddressQualityCheck, AddressReviewTask } from '@/types';

type NoteAction = 'reject' | 'request-correction';

const noteActionLabels: Record<NoteAction, string> = {
  reject: 'Reject address',
  'request-correction': 'Request correction',
};

export default function AddressDetailPage() {
  const params = useParams<{ id: string }>();
  const addressId = params.id;
  const [address, setAddress] = useState<Address | null>(null);
  const [qualityChecks, setQualityChecks] = useState<AddressQualityCheck[]>([]);
  const [reviewTasks, setReviewTasks] = useState<AddressReviewTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionId, setActionId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [noteAction, setNoteAction] = useState<NoteAction | null>(null);
  const [notes, setNotes] = useState('');

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [addressRow, checkRows, taskRows] = await Promise.all([
        getAddress(addressId),
        getAddressQualityChecks({ addressId }),
        getAddressReviewTasks({ addressId }),
      ]);
      setAddress(addressRow);
      setQualityChecks(checkRows);
      setReviewTasks(taskRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load address detail.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, [addressId]);

  const qualityColumns: Array<DataTableColumn<AddressQualityCheck>> = [
    { key: 'checkType', header: 'Check type', render: (check) => displayValue(check.checkType) },
    { key: 'status', header: 'Status', render: (check) => <StatusBadge status={check.status} /> },
    { key: 'severity', header: 'Severity', render: (check) => displayValue(check.severity) },
    { key: 'message', header: 'Message', render: (check) => displayValue(check.message) },
    { key: 'createdAt', header: 'Created', render: (check) => formatDate(check.createdAt) },
  ];

  const taskColumns: Array<DataTableColumn<AddressReviewTask>> = [
    { key: 'priority', header: 'Priority', render: (task) => <StatusBadge status={task.priority} /> },
    { key: 'status', header: 'Status', render: (task) => <StatusBadge status={task.status} /> },
    { key: 'assignedTo', header: 'Assigned to', render: (task) => displayValue(task.assignedTo?.fullName ?? task.assignedTo?.name ?? task.assignedTo?.email ?? task.assignedToUser?.fullName ?? task.assignedToUser?.name ?? task.assignedToUser?.email) },
    { key: 'notes', header: 'Notes', render: (task) => displayValue(task.decisionNotes ?? task.notes) },
    { key: 'createdAt', header: 'Created', render: (task) => formatDate(task.createdAt) },
    { key: 'updatedAt', header: 'Updated', render: (task) => formatDate(task.updatedAt) },
  ];

  async function runAddressAction(label: string, action: () => Promise<unknown>, confirmMessage?: string) {
    if (confirmMessage && !window.confirm(confirmMessage)) {
      return;
    }

    setActionId(label);
    setError('');
    setMessage('');
    try {
      await action();
      setMessage(`${label} completed.`);
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : `Unable to ${label.toLowerCase()}.`);
    } finally {
      setActionId('');
    }
  }

  function openNoteAction(action: NoteAction) {
    setNoteAction(action);
    setNotes('');
    setMessage('');
  }

  function closeNoteModal() {
    setNoteAction(null);
    setNotes('');
  }

  function getOpenReviewTask() {
    return reviewTasks.find((task) => ['OPEN', 'IN_PROGRESS'].includes(task.status ?? ''));
  }

  async function submitNoteAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!noteAction) {
      return;
    }

    const action = noteAction;
    setActionId(action);
    setError('');
    setMessage('');
    try {
      if (action === 'reject') {
        const task = getOpenReviewTask();
        if (!task) {
          throw new Error('This address does not have an open review task to reject.');
        }
        await rejectAddressReviewTask(task.id, notes);
      }
      if (action === 'request-correction') {
        const task = getOpenReviewTask();
        if (!task) {
          throw new Error('This address does not have an open review task to request correction.');
        }
        await requestAddressReviewCorrection(task.id, notes);
      }
      setMessage(`${noteActionLabels[action]} completed.`);
      closeNoteModal();
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Unable to update address.');
    } finally {
      setActionId('');
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>{address?.addressUid ?? 'Address detail'}</h1>
          <p>Quality checks, review history, and status transitions for this address record.</p>
        </div>
        <a className="button button-secondary" href="/addresses">
          Back to addresses
        </a>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading address detail..." /> : null}

      {!isLoading && !error && address ? (
        <>
          <section className="card">
            <div className="grid">
              <div>
                <h2>Address</h2>
                <p className="muted">{displayValue(address.displayAddress ?? address.landmark ?? address.buildingName)}</p>
              </div>
              <div>
                <h2>Status</h2>
                <StatusBadge status={address.status} />
              </div>
              <div>
                <h2>Quality</h2>
                <StatusBadge status={address.qualityStatus ?? 'UNKNOWN'} />
              </div>
              <div>
                <h2>Review</h2>
                <StatusBadge status={address.reviewStatus ?? 'UNKNOWN'} />
              </div>
            </div>
            <div className="button-row" style={{ marginTop: 16 }}>
              <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runAddressAction('Quality checks', () => runAddressQualityChecksForAddress(addressId))}>
                Run quality checks
              </PrimaryButton>
              <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runAddressAction('Approve', () => approveAddress(addressId), 'Approve this address?')}>
                Approve
              </PrimaryButton>
              <PrimaryButton type="button" disabled={Boolean(actionId)} onClick={() => runAddressAction('Activate', () => activateAddress(addressId), 'Activating this address makes it visible to public lookup. Continue?')}>
                Activate
              </PrimaryButton>
              <PrimaryButton type="button" variant="danger" disabled={Boolean(actionId)} onClick={() => openNoteAction('reject')}>
                Reject
              </PrimaryButton>
              <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => openNoteAction('request-correction')}>
                Request correction
              </PrimaryButton>
            </div>
          </section>

          <section className="card table-card" style={{ marginTop: 16 }}>
            <h2>Quality checks</h2>
            {qualityChecks.length > 0 ? (
              <DataTable columns={qualityColumns} rows={qualityChecks} getRowKey={(check) => check.id} />
            ) : (
              <EmptyState title="No quality checks" message="Run quality checks for this address when the API supports it." />
            )}
          </section>

          <section className="card table-card" style={{ marginTop: 16 }}>
            <h2>Review task history</h2>
            {reviewTasks.length > 0 ? (
              <DataTable columns={taskColumns} rows={reviewTasks} getRowKey={(task) => task.id} />
            ) : (
              <EmptyState title="No review tasks" message="No review task history has been recorded for this address." />
            )}
          </section>
        </>
      ) : null}

      <Modal title={noteAction ? noteActionLabels[noteAction] : 'Address decision'} isOpen={Boolean(noteAction)} onClose={closeNoteModal}>
        <form onSubmit={submitNoteAction}>
          <FormInput label="Notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
          <div className="form-actions">
            <PrimaryButton type="button" variant="secondary" onClick={closeNoteModal}>
              Cancel
            </PrimaryButton>
            <PrimaryButton type="submit" disabled={Boolean(actionId)}>
              {actionId ? 'Saving...' : 'Save decision'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </main>
  );
}
