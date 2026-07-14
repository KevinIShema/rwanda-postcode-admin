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
import { getAdminAreas } from '@/services/adminAreaService';
import {
  completePilot,
  createPilotArea,
  createPilotSnapshot,
  getPilotAreas,
  markPilotReady,
  pausePilot,
  runPilotReadinessChecks,
  startPublicPilot,
  updatePilotArea,
  type PilotAreaPayload,
} from '@/services/pilotAreaService';
import type { AdminArea, PilotArea } from '@/types';

const statuses = ['PLANNED', 'DATA_PREPARATION', 'UNDER_REVIEW', 'READY_FOR_PUBLIC_PILOT', 'PUBLIC_PILOT_ACTIVE', 'PAUSED', 'COMPLETED'];

const emptyForm = {
  pilotKey: '',
  name: '',
  description: '',
  adminAreaId: '',
  status: 'PLANNED',
  startDate: '',
  endDate: '',
  allowTestData: false,
};

export default function PilotAreasPage() {
  const [pilots, setPilots] = useState<PilotArea[]>([]);
  const [adminAreas, setAdminAreas] = useState<AdminArea[]>([]);
  const [editing, setEditing] = useState<PilotArea | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [actionId, setActionId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [pilotRows, areaRows] = await Promise.all([getPilotAreas(), getAdminAreas()]);
      setPilots(pilotRows);
      setAdminAreas(areaRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load pilot areas.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const adminAreaOptions = useMemo(() => adminAreas.map((area) => ({ value: area.id, label: `${area.code} - ${area.name}` })), [adminAreas]);

  async function runPilotAction(pilot: PilotArea, label: string, action: (id: string) => Promise<unknown>, confirmMessage?: string) {
    if (confirmMessage && !window.confirm(confirmMessage)) {
      return;
    }
    setActionId(`${label}-${pilot.id}`);
    setError('');
    setMessage('');
    try {
      await action(pilot.id);
      setMessage(`${label} completed.`);
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : `Unable to ${label.toLowerCase()}.`);
    } finally {
      setActionId('');
    }
  }

  const columns: Array<DataTableColumn<PilotArea>> = [
    { key: 'pilotKey', header: 'Pilot key', render: (pilot) => pilot.pilotKey },
    { key: 'name', header: 'Name', render: (pilot) => pilot.name },
    { key: 'adminArea', header: 'Admin area', render: (pilot) => displayValue(pilot.adminArea?.name ?? pilot.adminAreaId) },
    { key: 'status', header: 'Status', render: (pilot) => <StatusBadge status={pilot.status} /> },
    { key: 'startDate', header: 'Start date', render: (pilot) => formatDate(pilot.startDate) },
    { key: 'endDate', header: 'End date', render: (pilot) => formatDate(pilot.endDate) },
    {
      key: 'actions',
      header: 'Actions',
      render: (pilot) => (
        <div className="button-row">
          <a className="button button-secondary" href={`/pilot-areas/${pilot.id}`}>
            Readiness
          </a>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => openEdit(pilot)}>
            Edit
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runPilotAction(pilot, 'Readiness checks', runPilotReadinessChecks)}>
            Run Checks
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runPilotAction(pilot, 'Snapshot', createPilotSnapshot)}>
            Create Snapshot
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runPilotAction(pilot, 'Mark ready', markPilotReady)}>
            Mark Ready
          </PrimaryButton>
          <PrimaryButton type="button" disabled={Boolean(actionId)} onClick={() => runPilotAction(pilot, 'Start public pilot', startPublicPilot, 'Starting a public pilot makes this pilot area visible to public lookup. Continue?')}>
            Start Public Pilot
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runPilotAction(pilot, 'Pause', pausePilot)}>
            Pause
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runPilotAction(pilot, 'Complete', completePilot)}>
            Complete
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

  function openEdit(pilot: PilotArea) {
    setEditing(pilot);
    setForm({
      pilotKey: pilot.pilotKey,
      name: pilot.name,
      description: pilot.description ?? '',
      adminAreaId: pilot.adminAreaId,
      status: pilot.status,
      startDate: pilot.startDate ? pilot.startDate.slice(0, 10) : '',
      endDate: pilot.endDate ? pilot.endDate.slice(0, 10) : '',
      allowTestData: Boolean(pilot.allowTestData),
    });
    setIsModalOpen(true);
  }

  function toPayload(): PilotAreaPayload {
    return {
      ...form,
      startDate: form.startDate ? new Date(form.startDate).toISOString() : undefined,
      endDate: form.endDate ? new Date(form.endDate).toISOString() : undefined,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');
    try {
      if (editing) {
        await updatePilotArea(editing.id, toPayload());
        setMessage('Pilot area updated.');
      } else {
        await createPilotArea(toPayload());
        setMessage('Pilot area created.');
      }
      setIsModalOpen(false);
      setEditing(null);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save pilot area.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Pilot Areas</h1>
          <p>Prepare, review, snapshot, and launch controlled public pilot areas.</p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          Create Pilot Area
        </PrimaryButton>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading pilot areas..." /> : null}
      {!isLoading && !error && pilots.length === 0 ? <EmptyState title="No pilot areas" /> : null}
      {!isLoading && pilots.length > 0 ? (
        <div className="card">
          <DataTable columns={columns} rows={pilots} getRowKey={(pilot) => pilot.id} />
        </div>
      ) : null}

      <Modal title={editing ? 'Edit Pilot Area' : 'Create Pilot Area'} isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput label="Pilot key" required value={form.pilotKey} onChange={(event) => setForm({ ...form, pilotKey: event.target.value })} />
            <FormInput label="Name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            <SelectInput label="Admin area" required value={form.adminAreaId} placeholder="Select admin area" options={adminAreaOptions} onChange={(event) => setForm({ ...form, adminAreaId: event.target.value })} />
            <SelectInput label="Status" value={form.status} options={statuses.map((status) => ({ value: status, label: status }))} onChange={(event) => setForm({ ...form, status: event.target.value })} />
            <FormInput label="Start date" type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} />
            <FormInput label="End date" type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} />
            <FormInput label="Description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            <label className="field checkbox-field">
              <input type="checkbox" checked={form.allowTestData} onChange={(event) => setForm({ ...form, allowTestData: event.target.checked })} />
              <span>Allow test data</span>
            </label>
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
