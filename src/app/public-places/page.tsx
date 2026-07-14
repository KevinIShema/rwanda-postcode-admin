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
import { displayValue } from '@/lib/display';
import { getAdminAreas } from '@/services/adminAreaService';
import { getPostcodes } from '@/services/postcodeService';
import {
  activatePublicPlace,
  approvePublicPlace,
  createPublicPlace,
  getPublicPlaces,
  retirePublicPlace,
  submitPublicPlaceReview,
  updatePublicPlace,
  type PublicPlacePayload,
} from '@/services/publicPlaceService';
import { getRoads } from '@/services/roadService';
import type { AdminArea, Postcode, PublicPlace, Road } from '@/types';

const placeTypes = ['SCHOOL', 'HOSPITAL', 'HEALTH_CENTER', 'GOVERNMENT_OFFICE', 'EMBASSY', 'OFFICIAL_RESIDENCE', 'MARKET', 'POST_OFFICE', 'POLICE_STATION', 'COURT', 'UNIVERSITY', 'RELIGIOUS_SITE', 'BUS_PARK', 'AIRPORT', 'LANDMARK', 'COMMUNITY_FACILITY', 'OTHER'];
const visibilities = ['PUBLIC', 'APPROXIMATE_ONLY', 'AUTHORIZED_ONLY', 'INTERNAL_ONLY'];
const statuses = ['DRAFT', 'UNDER_REVIEW', 'APPROVED', 'ACTIVE', 'REJECTED', 'RETIRED'];
const officialStatuses = ['VERIFIED_OFFICIAL', 'GOVERNMENT_HOSTED', 'USED_BUT_UNVERIFIED', 'DEVELOPMENT_ONLY', 'CONFLICTING', 'RETIRED'];

const emptyForm = {
  placeUid: '',
  name: '',
  nameRw: '',
  nameFr: '',
  placeType: 'OTHER',
  adminAreaId: '',
  roadId: '',
  postcodeId: '',
  latitude: '',
  longitude: '',
  landmark: '',
  publicDescription: '',
  sourceName: '',
  sourceUrl: '',
  officialStatus: 'DEVELOPMENT_ONLY',
  visibility: 'PUBLIC',
  status: 'DRAFT',
};

function matchesSearch(place: PublicPlace, query: string) {
  if (!query) return true;
  const normalized = query.toLowerCase();
  return [place.name, place.nameRw, place.nameFr, place.placeUid].some((value) => value?.toLowerCase().includes(normalized));
}

function numberOrUndefined(value: string) {
  if (!value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export default function PublicPlacesPage() {
  const [places, setPlaces] = useState<PublicPlace[]>([]);
  const [adminAreas, setAdminAreas] = useState<AdminArea[]>([]);
  const [roads, setRoads] = useState<Road[]>([]);
  const [postcodes, setPostcodes] = useState<Postcode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<PublicPlace | null>(null);
  const [actionId, setActionId] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [placeTypeFilter, setPlaceTypeFilter] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [adminAreaFilter, setAdminAreaFilter] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [placeRows, areaRows, roadRows, postcodeRows] = await Promise.all([getPublicPlaces(), getAdminAreas(), getRoads(), getPostcodes()]);
      setPlaces(placeRows);
      setAdminAreas(areaRows);
      setRoads(roadRows);
      setPostcodes(postcodeRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load public places.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const adminAreaOptions = useMemo(() => adminAreas.map((area) => ({ value: area.id, label: `${area.code} - ${area.name}` })), [adminAreas]);
  const roadOptions = useMemo(() => roads.map((road) => ({ value: road.id, label: `${road.code ?? 'No code'} - ${road.name ?? 'Unnamed road'}` })), [roads]);
  const postcodeOptions = useMemo(() => postcodes.map((postcode) => ({ value: postcode.id, label: `${postcode.code} - ${postcode.adminArea?.name ?? 'No area'}` })), [postcodes]);

  const filteredPlaces = useMemo(
    () =>
      places.filter(
        (place) =>
          matchesSearch(place, search) &&
          (!placeTypeFilter || place.placeType === placeTypeFilter) &&
          (!visibilityFilter || place.visibility === visibilityFilter) &&
          (!statusFilter || place.status === statusFilter) &&
          (!adminAreaFilter || place.adminAreaId === adminAreaFilter),
      ),
    [places, search, placeTypeFilter, visibilityFilter, statusFilter, adminAreaFilter],
  );

  async function runAction(place: PublicPlace, label: string, action: (id: string) => Promise<unknown>, confirmMessage?: string) {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    setActionId(`${label}-${place.id}`);
    setError('');
    setMessage('');
    try {
      await action(place.id);
      setMessage(`${label} completed.`);
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : `Unable to ${label.toLowerCase()}.`);
    } finally {
      setActionId('');
    }
  }

  const columns: Array<DataTableColumn<PublicPlace>> = [
    { key: 'placeUid', header: 'UID', render: (place) => place.placeUid },
    { key: 'name', header: 'Name', render: (place) => place.name },
    { key: 'placeType', header: 'Type', render: (place) => displayValue(place.placeType) },
    { key: 'adminArea', header: 'Admin area', render: (place) => displayValue(place.adminArea?.name ?? place.adminArea?.code) },
    { key: 'postcode', header: 'Postcode', render: (place) => displayValue(place.postcode?.code) },
    { key: 'visibility', header: 'Visibility', render: (place) => <StatusBadge status={place.visibility} /> },
    { key: 'status', header: 'Status', render: (place) => <StatusBadge status={place.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (place) => (
        <div className="button-row">
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => openEdit(place)}>
            Edit
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runAction(place, 'Submit review', submitPublicPlaceReview)}>
            Submit review
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runAction(place, 'Approve', approvePublicPlace, 'Approve this public place for activation?')}>
            Approve
          </PrimaryButton>
          <PrimaryButton type="button" disabled={Boolean(actionId)} onClick={() => runAction(place, 'Activate', activatePublicPlace, 'Activating this public place can make it visible in admin/public-safe workflows. Continue?')}>
            Activate
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runAction(place, 'Retire', retirePublicPlace)}>
            Retire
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

  function openEdit(place: PublicPlace) {
    setEditing(place);
    setForm({
      placeUid: place.placeUid,
      name: place.name,
      nameRw: place.nameRw ?? '',
      nameFr: place.nameFr ?? '',
      placeType: place.placeType ?? 'OTHER',
      adminAreaId: place.adminAreaId ?? '',
      roadId: place.roadId ?? '',
      postcodeId: place.postcodeId ?? '',
      latitude: place.latitude == null ? '' : String(place.latitude),
      longitude: place.longitude == null ? '' : String(place.longitude),
      landmark: place.landmark ?? '',
      publicDescription: place.publicDescription ?? '',
      sourceName: place.sourceName ?? '',
      sourceUrl: place.sourceUrl ?? '',
      officialStatus: place.officialStatus ?? 'DEVELOPMENT_ONLY',
      visibility: place.visibility ?? 'PUBLIC',
      status: place.status ?? 'DRAFT',
    });
    setMessage('');
    setIsModalOpen(true);
  }

  function toPayload(): PublicPlacePayload {
    return {
      ...form,
      latitude: numberOrUndefined(form.latitude),
      longitude: numberOrUndefined(form.longitude),
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');
    try {
      if (editing) {
        await updatePublicPlace(editing.id, toPayload());
        setMessage('Public place updated.');
      } else {
        await createPublicPlace(toPayload());
        setMessage('Public place created.');
      }
      setIsModalOpen(false);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save public place.');
    } finally {
      setIsSaving(false);
    }
  }

  function clearFilters() {
    setSearch('');
    setPlaceTypeFilter('');
    setVisibilityFilter('');
    setStatusFilter('');
    setAdminAreaFilter('');
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Public Places</h1>
          <p>Manage schools, health facilities, government offices, landmarks, and other public-safe place records.</p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          Create Public Place
        </PrimaryButton>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading public places..." /> : null}

      {!isLoading && !error ? (
        <div className="card table-card">
          <div className="filter-grid">
            <FormInput label="Search name or UID" value={search} onChange={(event) => setSearch(event.target.value)} />
            <SelectInput label="Type" value={placeTypeFilter} placeholder="All types" options={placeTypes.map((type) => ({ value: type, label: type }))} onChange={(event) => setPlaceTypeFilter(event.target.value)} />
            <SelectInput label="Visibility" value={visibilityFilter} placeholder="All visibility" options={visibilities.map((visibility) => ({ value: visibility, label: visibility }))} onChange={(event) => setVisibilityFilter(event.target.value)} />
            <SelectInput label="Status" value={statusFilter} placeholder="All statuses" options={statuses.map((status) => ({ value: status, label: status }))} onChange={(event) => setStatusFilter(event.target.value)} />
            <SelectInput label="Admin area" value={adminAreaFilter} placeholder="All admin areas" options={adminAreaOptions} onChange={(event) => setAdminAreaFilter(event.target.value)} />
          </div>
          <div className="table-toolbar">
            <span className="muted">{filteredPlaces.length} public places shown</span>
            <PrimaryButton type="button" variant="secondary" onClick={clearFilters}>
              Clear filters
            </PrimaryButton>
          </div>
          {filteredPlaces.length > 0 ? <DataTable columns={columns} rows={filteredPlaces} getRowKey={(place) => place.id} /> : <EmptyState title="No public places" message="Create a public place or adjust filters." />}
        </div>
      ) : null}

      <Modal title={editing ? `Edit ${editing.name}` : 'Create Public Place'} isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput label="Place UID" required value={form.placeUid} onChange={(event) => setForm({ ...form, placeUid: event.target.value })} />
            <FormInput label="Name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            <FormInput label="Name RW" value={form.nameRw} onChange={(event) => setForm({ ...form, nameRw: event.target.value })} />
            <FormInput label="Name FR" value={form.nameFr} onChange={(event) => setForm({ ...form, nameFr: event.target.value })} />
            <SelectInput label="Place type" required value={form.placeType} options={placeTypes.map((type) => ({ value: type, label: type }))} onChange={(event) => setForm({ ...form, placeType: event.target.value })} />
            <SelectInput label="Admin area" required value={form.adminAreaId} placeholder="Select admin area" options={adminAreaOptions} onChange={(event) => setForm({ ...form, adminAreaId: event.target.value })} />
            <SelectInput label="Road" value={form.roadId} placeholder="No road" options={roadOptions} onChange={(event) => setForm({ ...form, roadId: event.target.value })} />
            <SelectInput label="Postcode" value={form.postcodeId} placeholder="No postcode" options={postcodeOptions} onChange={(event) => setForm({ ...form, postcodeId: event.target.value })} />
            <FormInput label="Latitude" type="number" step="any" value={form.latitude} onChange={(event) => setForm({ ...form, latitude: event.target.value })} />
            <FormInput label="Longitude" type="number" step="any" value={form.longitude} onChange={(event) => setForm({ ...form, longitude: event.target.value })} />
            <FormInput label="Landmark" value={form.landmark} onChange={(event) => setForm({ ...form, landmark: event.target.value })} />
            <FormInput label="Public description" value={form.publicDescription} onChange={(event) => setForm({ ...form, publicDescription: event.target.value })} />
            <FormInput label="Source name" value={form.sourceName} onChange={(event) => setForm({ ...form, sourceName: event.target.value })} />
            <FormInput label="Source URL" type="url" value={form.sourceUrl} onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })} />
            <SelectInput label="Official status" value={form.officialStatus} options={officialStatuses.map((status) => ({ value: status, label: status }))} onChange={(event) => setForm({ ...form, officialStatus: event.target.value })} />
            <SelectInput label="Visibility" value={form.visibility} options={visibilities.map((visibility) => ({ value: visibility, label: visibility }))} onChange={(event) => setForm({ ...form, visibility: event.target.value })} />
            <SelectInput label="Status" value={form.status} options={statuses.map((status) => ({ value: status, label: status }))} onChange={(event) => setForm({ ...form, status: event.target.value })} />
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
