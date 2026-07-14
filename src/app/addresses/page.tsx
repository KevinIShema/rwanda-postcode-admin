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
import { formatDate } from '@/lib/display';
import {
  activateAddress,
  approveAddress,
  createAddress,
  getAddresses,
  submitAddressReview,
  type AddressPayload,
} from '@/services/addressService';
import { getAdminAreas } from '@/services/adminAreaService';
import { getPostcodes } from '@/services/postcodeService';
import type { Address, AdminArea, Postcode } from '@/types';

const emptyForm = {
  addressUid: '',
  postcodeId: '',
  adminAreaId: '',
  roadId: '',
  parcelId: '',
  buildingId: '',
  houseNumber: '',
  unitNumber: '',
  buildingName: '',
  landmark: '',
  latitude: '',
  longitude: '',
};

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [postcodes, setPostcodes] = useState<Postcode[]>([]);
  const [adminAreas, setAdminAreas] = useState<AdminArea[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [actionId, setActionId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [addressRows, postcodeRows, areaRows] = await Promise.all([getAddresses(), getPostcodes(), getAdminAreas()]);
      setAddresses(addressRows);
      setPostcodes(postcodeRows);
      setAdminAreas(areaRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load addresses.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('create') !== '1') {
      return;
    }

    setForm({
      ...emptyForm,
      latitude: params.get('lat') ?? '',
      longitude: params.get('lng') ?? '',
    });
    setMessage('');
    setIsModalOpen(true);
  }, []);

  const postcodeOptions = useMemo(
    () => postcodes.map((postcode) => ({ value: postcode.id, label: postcode.code })),
    [postcodes],
  );
  const adminAreaOptions = useMemo(
    () => adminAreas.map((area) => ({ value: area.id, label: `${area.code} - ${area.name} (${area.level})` })),
    [adminAreas],
  );

  async function runAction(id: string, label: string, action: (addressId: string) => Promise<Address>, confirmMessage?: string) {
    if (confirmMessage && !window.confirm(confirmMessage)) {
      return;
    }

    setActionId(`${label}-${id}`);
    setError('');
    setMessage('');
    try {
      await action(id);
      setMessage(`Address ${label}.`);
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : `Unable to ${label} address.`);
    } finally {
      setActionId('');
    }
  }

  const columns: Array<DataTableColumn<Address>> = [
    { key: 'uid', header: 'Address UID', render: (address) => address.addressUid },
    { key: 'houseNumber', header: 'House', render: (address) => displayValue(address.houseNumber) },
    { key: 'buildingName', header: 'Building', render: (address) => displayValue(address.buildingName) },
    { key: 'landmark', header: 'Landmark', render: (address) => displayValue(address.landmark) },
    { key: 'postcode', header: 'Postcode', render: (address) => displayValue(address.postcode?.code) },
    { key: 'adminArea', header: 'Admin area', render: (address) => displayValue(address.adminArea?.name) },
    { key: 'qualityStatus', header: 'Quality', render: (address) => <StatusBadge status={address.qualityStatus ?? 'UNKNOWN'} /> },
    { key: 'reviewStatus', header: 'Review', render: (address) => <StatusBadge status={address.reviewStatus ?? 'UNKNOWN'} /> },
    { key: 'issueCount', header: 'Issues', render: (address) => displayValue(address.issueCount) },
    { key: 'lastCheckedAt', header: 'Last checked', render: (address) => formatDate(address.lastCheckedAt) },
    { key: 'latitude', header: 'Latitude', render: (address) => displayValue(address.latitude) },
    { key: 'longitude', header: 'Longitude', render: (address) => displayValue(address.longitude) },
    { key: 'status', header: 'Status', render: (address) => <StatusBadge status={address.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (address) => (
        <div className="button-row">
          {address.status === 'DRAFT' ? (
            <PrimaryButton
              type="button"
              variant="secondary"
              disabled={actionId === `submitted-${address.id}`}
              onClick={() => runAction(address.id, 'submitted', submitAddressReview)}
            >
              Submit Review
            </PrimaryButton>
          ) : null}
          {address.status === 'UNDER_REVIEW' ? (
            <PrimaryButton
              type="button"
              variant="secondary"
              disabled={actionId === `approved-${address.id}`}
              onClick={() => runAction(address.id, 'approved', approveAddress, 'Approve this address?')}
            >
              Approve
            </PrimaryButton>
          ) : null}
          {address.status === 'APPROVED' ? (
            <PrimaryButton
              type="button"
              variant="secondary"
              disabled={actionId === `activated-${address.id}`}
              onClick={() => runAction(address.id, 'activated', activateAddress, 'Activating this address makes it visible to public lookup. Continue?')}
            >
              Activate
            </PrimaryButton>
          ) : null}
          <a className="button button-secondary" href={`/addresses/${address.id}`}>
            Detail
          </a>
          {!['DRAFT', 'UNDER_REVIEW', 'APPROVED'].includes(address.status ?? '') ? <span className="muted">No actions</span> : null}
        </div>
      ),
    },
  ];

  function toPayload(): AddressPayload {
    return {
      addressUid: form.addressUid,
      postcodeId: form.postcodeId,
      adminAreaId: form.adminAreaId,
      roadId: form.roadId,
      parcelId: form.parcelId,
      buildingId: form.buildingId,
      houseNumber: form.houseNumber,
      unitNumber: form.unitNumber,
      buildingName: form.buildingName,
      landmark: form.landmark,
      latitude: optionalNumber(form.latitude),
      longitude: optionalNumber(form.longitude),
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');

    try {
      await createAddress(toPayload());
      setMessage('Address created.');
      setIsModalOpen(false);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to create address.');
    } finally {
      setIsSaving(false);
    }
  }

  function openCreate() {
    setForm(emptyForm);
    setMessage('');
    setIsModalOpen(true);
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Addresses</h1>
          <p>Create, review, approve, and activate national address records.</p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          Create Address
        </PrimaryButton>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading addresses..." /> : null}
      {!isLoading && !error && addresses.length === 0 ? (
        <EmptyState title="No addresses" message="Create the first address record to begin." />
      ) : null}
      {!isLoading && addresses.length > 0 ? (
        <div className="card">
          <DataTable columns={columns} rows={addresses} getRowKey={(address) => address.id} />
        </div>
      ) : null}

      <Modal title="Create Address" isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput label="Address UID" value={form.addressUid} onChange={(event) => setForm({ ...form, addressUid: event.target.value })} />
            <SelectInput
              label="Postcode"
              required
              value={form.postcodeId}
              placeholder="Select postcode"
              options={postcodeOptions}
              onChange={(event) => setForm({ ...form, postcodeId: event.target.value })}
            />
            <SelectInput
              label="Admin area"
              required
              value={form.adminAreaId}
              placeholder="Select admin area"
              options={adminAreaOptions}
              onChange={(event) => setForm({ ...form, adminAreaId: event.target.value })}
            />
            <FormInput label="Road ID" value={form.roadId} onChange={(event) => setForm({ ...form, roadId: event.target.value })} />
            <FormInput label="Parcel ID" value={form.parcelId} onChange={(event) => setForm({ ...form, parcelId: event.target.value })} />
            <FormInput label="Building ID" value={form.buildingId} onChange={(event) => setForm({ ...form, buildingId: event.target.value })} />
            <FormInput label="House number" value={form.houseNumber} onChange={(event) => setForm({ ...form, houseNumber: event.target.value })} />
            <FormInput label="Unit number" value={form.unitNumber} onChange={(event) => setForm({ ...form, unitNumber: event.target.value })} />
            <FormInput label="Building name" value={form.buildingName} onChange={(event) => setForm({ ...form, buildingName: event.target.value })} />
            <FormInput label="Landmark" value={form.landmark} onChange={(event) => setForm({ ...form, landmark: event.target.value })} />
            <FormInput
              label="Latitude"
              type="number"
              step="any"
              value={form.latitude}
              onChange={(event) => setForm({ ...form, latitude: event.target.value })}
            />
            <FormInput
              label="Longitude"
              type="number"
              step="any"
              value={form.longitude}
              onChange={(event) => setForm({ ...form, longitude: event.target.value })}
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
