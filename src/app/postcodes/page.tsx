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
import { displayValue, optionalNumber } from '@/lib/display';
import { getAdminAreas } from '@/services/adminAreaService';
import { createPostcode, generatePostcode, getPostcodes, type PostcodePayload } from '@/services/postcodeService';
import type { AdminArea, Postcode } from '@/types';

const emptyForm = {
  code: '',
  prefix: '',
  districtPart: '',
  sectorPart: '',
  unitPart: '',
  type: 'STANDARD',
  adminAreaId: '',
  centroidLat: '',
  centroidLng: '',
};

export default function PostcodesPage() {
  const [postcodes, setPostcodes] = useState<Postcode[]>([]);
  const [adminAreas, setAdminAreas] = useState<AdminArea[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<'create' | 'generate'>('create');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [postcodeRows, areaRows] = await Promise.all([getPostcodes(), getAdminAreas()]);
      setPostcodes(postcodeRows);
      setAdminAreas(areaRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load postcodes.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const adminAreaOptions = useMemo(
    () => adminAreas.map((area) => ({ value: area.id, label: `${area.code} - ${area.name} (${area.level})` })),
    [adminAreas],
  );

  const columns: Array<DataTableColumn<Postcode>> = [
    { key: 'code', header: 'Code', render: (postcode) => postcode.code },
    { key: 'prefix', header: 'Prefix', render: (postcode) => displayValue(postcode.prefix) },
    { key: 'districtPart', header: 'District', render: (postcode) => displayValue(postcode.districtPart) },
    { key: 'sectorPart', header: 'Sector', render: (postcode) => displayValue(postcode.sectorPart) },
    { key: 'unitPart', header: 'Unit', render: (postcode) => displayValue(postcode.unitPart) },
    { key: 'type', header: 'Type', render: (postcode) => displayValue(postcode.type) },
    { key: 'status', header: 'Status', render: (postcode) => <StatusBadge status={postcode.status} /> },
    { key: 'adminArea', header: 'Admin area', render: (postcode) => displayValue(postcode.adminArea?.name) },
    { key: 'lat', header: 'Latitude', render: (postcode) => displayValue(postcode.centroidLat) },
    { key: 'lng', header: 'Longitude', render: (postcode) => displayValue(postcode.centroidLng) },
  ];

  function openModal(nextMode: 'create' | 'generate') {
    setMode(nextMode);
    setForm(emptyForm);
    setMessage('');
    setIsModalOpen(true);
  }

  function toPayload(): PostcodePayload {
    return {
      code: form.code,
      prefix: form.prefix,
      districtPart: form.districtPart,
      sectorPart: form.sectorPart,
      unitPart: form.unitPart,
      type: form.type,
      adminAreaId: form.adminAreaId,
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
      if (mode === 'generate') {
        await generatePostcode({ adminAreaId: form.adminAreaId, type: form.type });
        setMessage('Postcode generated.');
      } else {
        await createPostcode(toPayload());
        setMessage('Postcode created.');
      }

      setIsModalOpen(false);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save postcode.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Postcodes</h1>
          <p>Create and manage public postcode records.</p>
        </div>
        <div className="button-row">
          <PrimaryButton type="button" onClick={() => openModal('create')}>
            Create Postcode
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" onClick={() => openModal('generate')}>
            Generate Postcode
          </PrimaryButton>
        </div>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading postcodes..." /> : null}
      {!isLoading && !error && postcodes.length === 0 ? (
        <EmptyState title="No postcodes" message="Create or generate a postcode to begin." />
      ) : null}
      {!isLoading && postcodes.length > 0 ? (
        <div className="card">
          <DataTable columns={columns} rows={postcodes} getRowKey={(postcode) => postcode.id} />
        </div>
      ) : null}

      <Modal
        title={mode === 'generate' ? 'Generate Postcode' : 'Create Postcode'}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            {mode === 'create' ? (
              <>
                <FormInput label="Code" required value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} />
                <FormInput label="Prefix" required value={form.prefix} onChange={(event) => setForm({ ...form, prefix: event.target.value })} />
                <FormInput
                  label="District part"
                  required
                  value={form.districtPart}
                  onChange={(event) => setForm({ ...form, districtPart: event.target.value })}
                />
                <FormInput
                  label="Sector part"
                  required
                  value={form.sectorPart}
                  onChange={(event) => setForm({ ...form, sectorPart: event.target.value })}
                />
                <FormInput label="Unit part" required value={form.unitPart} onChange={(event) => setForm({ ...form, unitPart: event.target.value })} />
              </>
            ) : null}
            <FormInput label="Type" required value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} />
            <SelectInput
              label="Admin area"
              required
              value={form.adminAreaId}
              placeholder="Select admin area"
              options={adminAreaOptions}
              onChange={(event) => setForm({ ...form, adminAreaId: event.target.value })}
            />
            {mode === 'create' ? (
              <>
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
              </>
            ) : null}
          </div>
          <div className="form-actions">
            <PrimaryButton type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </PrimaryButton>
            <PrimaryButton type="submit" disabled={isSaving}>
              {isSaving ? 'Saving...' : mode === 'generate' ? 'Generate' : 'Save'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </main>
  );
}
