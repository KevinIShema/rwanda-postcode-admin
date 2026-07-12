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
import { createRoad, getRoads, updateRoad, type RoadPayload } from '@/services/roadService';
import type { AdminArea, Road } from '@/types';

const roadTypes = ['NATIONAL_ROAD', 'DISTRICT_ROAD_CLASS_1', 'URBAN_STREET', 'FEEDER_ROAD', 'UNKNOWN'];
const officialStatuses = ['VERIFIED_OFFICIAL', 'GOVERNMENT_HOSTED', 'USED_BUT_UNVERIFIED', 'DEVELOPMENT_ONLY', 'CONFLICTING', 'RETIRED'];

const emptyForm = {
  code: '',
  name: '',
  nameRw: '',
  nameFr: '',
  roadType: 'UNKNOWN',
  adminAreaId: '',
  sourceName: '',
  sourceUrl: '',
  officialStatus: 'DEVELOPMENT_ONLY',
  notes: '',
};

function hasGeometry(road: Road) {
  return Boolean(road.hasGeometry || road.geometry || road.geom);
}

function matchesSearch(road: Road, query: string) {
  if (!query) {
    return true;
  }
  const normalized = query.toLowerCase();
  return [road.code, road.name].some((value) => value?.toLowerCase().includes(normalized));
}

export default function RoadsPage() {
  const [roads, setRoads] = useState<Road[]>([]);
  const [adminAreas, setAdminAreas] = useState<AdminArea[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [roadTypeFilter, setRoadTypeFilter] = useState('');
  const [officialStatusFilter, setOfficialStatusFilter] = useState('');
  const [adminAreaFilter, setAdminAreaFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRoad, setEditingRoad] = useState<Road | null>(null);
  const [form, setForm] = useState(emptyForm);

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [roadRows, areaRows] = await Promise.all([getRoads(), getAdminAreas()]);
      setRoads(roadRows);
      setAdminAreas(areaRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load roads.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const adminAreaOptions = useMemo(
    () => adminAreas.map((area) => ({ value: area.id, label: `${area.code} - ${area.name}` })),
    [adminAreas],
  );

  const filteredRoads = useMemo(
    () =>
      roads.filter(
        (road) =>
          matchesSearch(road, search) &&
          (!roadTypeFilter || road.roadType === roadTypeFilter) &&
          (!officialStatusFilter || road.officialStatus === officialStatusFilter) &&
          (!adminAreaFilter || road.adminAreaId === adminAreaFilter),
      ),
    [roads, search, roadTypeFilter, officialStatusFilter, adminAreaFilter],
  );

  const columns: Array<DataTableColumn<Road>> = [
    { key: 'code', header: 'Code', render: (road) => displayValue(road.code) },
    { key: 'name', header: 'Name', render: (road) => displayValue(road.name) },
    { key: 'roadType', header: 'Road type', render: (road) => displayValue(road.roadType) },
    { key: 'adminArea', header: 'Admin area', render: (road) => displayValue(road.adminArea?.name) },
    { key: 'officialStatus', header: 'Official status', render: (road) => <StatusBadge status={road.officialStatus} /> },
    { key: 'sourceName', header: 'Source', render: (road) => displayValue(road.sourceName) },
    { key: 'importedAt', header: 'Imported', render: (road) => formatDate(road.importedAt) },
    {
      key: 'actions',
      header: 'Actions',
      render: (road) => (
        <div className="button-row">
          <PrimaryButton type="button" variant="secondary" onClick={() => openEdit(road)}>
            Edit
          </PrimaryButton>
          {hasGeometry(road) ? (
            <a className="button button-secondary" href={`/map?roadId=${encodeURIComponent(road.id)}`}>
              View on map
            </a>
          ) : null}
        </div>
      ),
    },
  ];

  function openCreate() {
    setEditingRoad(null);
    setForm(emptyForm);
    setMessage('');
    setIsModalOpen(true);
  }

  function openEdit(road: Road) {
    setEditingRoad(road);
    setForm({
      code: road.code ?? '',
      name: road.name ?? '',
      nameRw: road.nameRw ?? '',
      nameFr: road.nameFr ?? '',
      roadType: road.roadType ?? 'UNKNOWN',
      adminAreaId: road.adminAreaId ?? '',
      sourceName: road.sourceName ?? '',
      sourceUrl: road.sourceUrl ?? '',
      officialStatus: road.officialStatus ?? 'DEVELOPMENT_ONLY',
      notes: road.notes ?? '',
    });
    setMessage('');
    setIsModalOpen(true);
  }

  function toPayload(): RoadPayload {
    return {
      code: form.code,
      name: form.name,
      nameRw: form.nameRw,
      nameFr: form.nameFr,
      roadType: form.roadType,
      adminAreaId: form.adminAreaId,
      sourceName: form.sourceName,
      sourceUrl: form.sourceUrl,
      officialStatus: form.officialStatus,
      notes: form.notes,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');

    try {
      if (editingRoad) {
        await updateRoad(editingRoad.id, toPayload());
        setMessage('Road updated.');
      } else {
        await createRoad(toPayload());
        setMessage('Road created.');
      }
      setIsModalOpen(false);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save road.');
    } finally {
      setIsSaving(false);
    }
  }

  function clearFilters() {
    setSearch('');
    setRoadTypeFilter('');
    setOfficialStatusFilter('');
    setAdminAreaFilter('');
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Roads</h1>
          <p>Manage road code records imported from verified or labelled source datasets.</p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          Create Road
        </PrimaryButton>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading roads..." /> : null}

      {!isLoading && !error ? (
        <div className="card table-card">
          <div className="filter-grid">
            <FormInput label="Search code or name" value={search} onChange={(event) => setSearch(event.target.value)} />
            <SelectInput
              label="Road type"
              value={roadTypeFilter}
              placeholder="All road types"
              options={roadTypes.map((type) => ({ value: type, label: type }))}
              onChange={(event) => setRoadTypeFilter(event.target.value)}
            />
            <SelectInput
              label="Official status"
              value={officialStatusFilter}
              placeholder="All statuses"
              options={officialStatuses.map((status) => ({ value: status, label: status }))}
              onChange={(event) => setOfficialStatusFilter(event.target.value)}
            />
            <SelectInput
              label="Admin area"
              value={adminAreaFilter}
              placeholder="All admin areas"
              options={adminAreaOptions}
              onChange={(event) => setAdminAreaFilter(event.target.value)}
            />
          </div>
          <div className="table-toolbar">
            <span className="muted">{filteredRoads.length} roads shown</span>
            <PrimaryButton type="button" variant="secondary" onClick={clearFilters}>
              Clear filters
            </PrimaryButton>
          </div>
          {filteredRoads.length > 0 ? (
            <DataTable columns={columns} rows={filteredRoads} getRowKey={(road) => road.id} />
          ) : (
            <EmptyState title="No roads" message="Create a road or adjust the filters." />
          )}
        </div>
      ) : null}

      <Modal title={editingRoad ? `Edit ${editingRoad.code ?? editingRoad.name ?? 'Road'}` : 'Create Road'} isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput label="Code" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} />
            <FormInput label="Name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            <FormInput label="Name RW" value={form.nameRw} onChange={(event) => setForm({ ...form, nameRw: event.target.value })} />
            <FormInput label="Name FR" value={form.nameFr} onChange={(event) => setForm({ ...form, nameFr: event.target.value })} />
            <SelectInput
              label="Road type"
              required
              value={form.roadType}
              options={roadTypes.map((type) => ({ value: type, label: type }))}
              onChange={(event) => setForm({ ...form, roadType: event.target.value })}
            />
            <SelectInput
              label="Admin area"
              value={form.adminAreaId}
              placeholder="No admin area"
              options={adminAreaOptions}
              onChange={(event) => setForm({ ...form, adminAreaId: event.target.value })}
            />
            <FormInput label="Source name" value={form.sourceName} onChange={(event) => setForm({ ...form, sourceName: event.target.value })} />
            <FormInput label="Source URL" type="url" value={form.sourceUrl} onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })} />
            <SelectInput
              label="Official status"
              required
              value={form.officialStatus}
              options={officialStatuses.map((status) => ({ value: status, label: status }))}
              onChange={(event) => setForm({ ...form, officialStatus: event.target.value })}
            />
            <FormInput label="Notes" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
          </div>
          <p className="readonly-note">Geometry is imported from the data pipeline and is not edited here.</p>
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
