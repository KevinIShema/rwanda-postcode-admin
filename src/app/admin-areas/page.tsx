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
import { createAdminArea, getAdminAreas, updateAdminArea, type AdminAreaPayload } from '@/services/adminAreaService';
import type { AdminArea } from '@/types';

const levels = ['COUNTRY', 'PROVINCE', 'CITY', 'DISTRICT', 'SECTOR', 'CELL', 'VILLAGE'];

const emptyForm = {
  code: '',
  name: '',
  nameRw: '',
  nameFr: '',
  level: 'DISTRICT',
  parentId: '',
  centroidLat: '',
  centroidLng: '',
};

export default function AdminAreasPage() {
  const [adminAreas, setAdminAreas] = useState<AdminArea[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingArea, setEditingArea] = useState<AdminArea | null>(null);
  const [form, setForm] = useState(emptyForm);

  async function loadAdminAreas() {
    setError('');
    setIsLoading(true);
    try {
      setAdminAreas(await getAdminAreas());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load admin areas.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadAdminAreas();
  }, []);

  const parentOptions = useMemo(
    () =>
      adminAreas
        .filter((area) => area.id !== editingArea?.id)
        .map((area) => ({ value: area.id, label: `${area.code} - ${area.name} (${area.level})` })),
    [adminAreas, editingArea],
  );

  const columns: Array<DataTableColumn<AdminArea>> = [
    { key: 'code', header: 'Code', render: (area) => area.code },
    { key: 'name', header: 'Name', render: (area) => area.name },
    { key: 'level', header: 'Level', render: (area) => area.level },
    { key: 'parent', header: 'Parent', render: (area) => displayValue(area.parent?.name) },
    { key: 'status', header: 'Status', render: (area) => <StatusBadge status={area.status} /> },
    { key: 'createdAt', header: 'Created', render: (area) => formatDate(area.createdAt) },
    {
      key: 'actions',
      header: 'Actions',
      render: (area) => (
        <PrimaryButton type="button" variant="secondary" onClick={() => openEdit(area)}>
          Edit
        </PrimaryButton>
      ),
    },
  ];

  function openCreate() {
    setEditingArea(null);
    setForm(emptyForm);
    setMessage('');
    setIsModalOpen(true);
  }

  function openEdit(area: AdminArea) {
    setEditingArea(area);
    setForm({
      code: area.code ?? '',
      name: area.name ?? '',
      nameRw: area.nameRw ?? '',
      nameFr: area.nameFr ?? '',
      level: area.level ?? 'DISTRICT',
      parentId: area.parentId ?? '',
      centroidLat: area.centroidLat?.toString() ?? '',
      centroidLng: area.centroidLng?.toString() ?? '',
    });
    setMessage('');
    setIsModalOpen(true);
  }

  function toPayload(): AdminAreaPayload {
    return {
      code: form.code,
      name: form.name,
      nameRw: form.nameRw,
      nameFr: form.nameFr,
      level: form.level,
      parentId: form.parentId,
      centroidLat: optionalNumber(form.centroidLat),
      centroidLng: optionalNumber(form.centroidLng),
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');

    try {
      if (editingArea) {
        await updateAdminArea(editingArea.id, toPayload());
        setMessage('Admin area updated.');
      } else {
        await createAdminArea(toPayload());
        setMessage('Admin area created.');
      }

      setIsModalOpen(false);
      await loadAdminAreas();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save admin area.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Admin Areas</h1>
          <p>Manage the Rwanda administrative hierarchy used by postcodes and addresses.</p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          Create Admin Area
        </PrimaryButton>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading admin areas..." /> : null}
      {!isLoading && !error && adminAreas.length === 0 ? (
        <EmptyState title="No admin areas" message="Create the first hierarchy record to begin." />
      ) : null}
      {!isLoading && adminAreas.length > 0 ? (
        <div className="card">
          <DataTable columns={columns} rows={adminAreas} getRowKey={(area) => area.id} />
        </div>
      ) : null}

      <Modal
        title={editingArea ? `Edit ${editingArea.name}` : 'Create Admin Area'}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput label="Code" required value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} />
            <FormInput label="Name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            <FormInput label="Name RW" value={form.nameRw} onChange={(event) => setForm({ ...form, nameRw: event.target.value })} />
            <FormInput label="Name FR" value={form.nameFr} onChange={(event) => setForm({ ...form, nameFr: event.target.value })} />
            <SelectInput
              label="Level"
              required
              value={form.level}
              options={levels.map((level) => ({ value: level, label: level }))}
              onChange={(event) => setForm({ ...form, level: event.target.value })}
            />
            <SelectInput
              label="Parent"
              value={form.parentId}
              placeholder="No parent"
              options={parentOptions}
              onChange={(event) => setForm({ ...form, parentId: event.target.value })}
            />
            <FormInput
              label="Centroid latitude"
              type="number"
              step="any"
              value={form.centroidLat}
              onChange={(event) => setForm({ ...form, centroidLat: event.target.value })}
            />
            <FormInput
              label="Centroid longitude"
              type="number"
              step="any"
              value={form.centroidLng}
              onChange={(event) => setForm({ ...form, centroidLng: event.target.value })}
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
