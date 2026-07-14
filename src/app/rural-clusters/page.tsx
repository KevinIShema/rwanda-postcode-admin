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
  activateRuralCluster,
  approveRuralCluster,
  createRuralCluster,
  getRuralClusters,
  updateRuralCluster,
  type RuralClusterPayload,
} from '@/services/ruralClusterService';
import type { AdminArea, Postcode, RuralCluster } from '@/types';

const clusterTypes = ['VILLAGE', 'SETTLEMENT', 'TRADING_CENTER', 'ISLAND', 'REMOTE_COMMUNITY', 'OTHER'];
const visibilities = ['PUBLIC', 'APPROXIMATE_ONLY', 'AUTHORIZED_ONLY', 'INTERNAL_ONLY'];
const statuses = ['DRAFT', 'UNDER_REVIEW', 'APPROVED', 'ACTIVE', 'REJECTED', 'RETIRED'];

const emptyForm = {
  clusterUid: '',
  name: '',
  nameRw: '',
  nameFr: '',
  clusterType: 'VILLAGE',
  adminAreaId: '',
  postcodeId: '',
  centroidLat: '',
  centroidLng: '',
  boundarySource: '',
  sourceName: '',
  sourceUrl: '',
  visibility: 'PUBLIC',
  status: 'DRAFT',
  notes: '',
};

function matchesSearch(cluster: RuralCluster, query: string) {
  if (!query) return true;
  const normalized = query.toLowerCase();
  return [cluster.name, cluster.nameRw, cluster.nameFr, cluster.clusterUid].some((value) => value?.toLowerCase().includes(normalized));
}

function numberOrUndefined(value: string) {
  if (!value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export default function RuralClustersPage() {
  const [clusters, setClusters] = useState<RuralCluster[]>([]);
  const [adminAreas, setAdminAreas] = useState<AdminArea[]>([]);
  const [postcodes, setPostcodes] = useState<Postcode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<RuralCluster | null>(null);
  const [actionId, setActionId] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [clusterTypeFilter, setClusterTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [adminAreaFilter, setAdminAreaFilter] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [clusterRows, areaRows, postcodeRows] = await Promise.all([getRuralClusters(), getAdminAreas(), getPostcodes()]);
      setClusters(clusterRows);
      setAdminAreas(areaRows);
      setPostcodes(postcodeRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load rural clusters.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const adminAreaOptions = useMemo(() => adminAreas.map((area) => ({ value: area.id, label: `${area.code} - ${area.name}` })), [adminAreas]);
  const postcodeOptions = useMemo(() => postcodes.map((postcode) => ({ value: postcode.id, label: `${postcode.code} - ${postcode.adminArea?.name ?? 'No area'}` })), [postcodes]);

  const filteredClusters = useMemo(
    () =>
      clusters.filter(
        (cluster) =>
          matchesSearch(cluster, search) &&
          (!clusterTypeFilter || cluster.clusterType === clusterTypeFilter) &&
          (!statusFilter || cluster.status === statusFilter) &&
          (!adminAreaFilter || cluster.adminAreaId === adminAreaFilter),
      ),
    [clusters, search, clusterTypeFilter, statusFilter, adminAreaFilter],
  );

  async function runAction(cluster: RuralCluster, label: string, action: (id: string) => Promise<unknown>, confirmMessage?: string) {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    setActionId(`${label}-${cluster.id}`);
    setError('');
    setMessage('');
    try {
      await action(cluster.id);
      setMessage(`${label} completed.`);
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : `Unable to ${label.toLowerCase()}.`);
    } finally {
      setActionId('');
    }
  }

  const columns: Array<DataTableColumn<RuralCluster>> = [
    { key: 'clusterUid', header: 'UID', render: (cluster) => cluster.clusterUid },
    { key: 'name', header: 'Name', render: (cluster) => cluster.name },
    { key: 'clusterType', header: 'Type', render: (cluster) => displayValue(cluster.clusterType) },
    { key: 'adminArea', header: 'Admin area', render: (cluster) => displayValue(cluster.adminArea?.name ?? cluster.adminArea?.code) },
    { key: 'postcode', header: 'Postcode', render: (cluster) => displayValue(cluster.postcode?.code) },
    { key: 'visibility', header: 'Visibility', render: (cluster) => <StatusBadge status={cluster.visibility} /> },
    { key: 'status', header: 'Status', render: (cluster) => <StatusBadge status={cluster.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (cluster) => (
        <div className="button-row">
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => openEdit(cluster)}>
            Edit
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runAction(cluster, 'Approve', approveRuralCluster, 'Approve this rural cluster?')}>
            Approve
          </PrimaryButton>
          <PrimaryButton type="button" disabled={Boolean(actionId)} onClick={() => runAction(cluster, 'Activate', activateRuralCluster, 'Activating this rural cluster can make it visible in lookup workflows. Continue?')}>
            Activate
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

  function openEdit(cluster: RuralCluster) {
    setEditing(cluster);
    setForm({
      clusterUid: cluster.clusterUid,
      name: cluster.name,
      nameRw: cluster.nameRw ?? '',
      nameFr: cluster.nameFr ?? '',
      clusterType: cluster.clusterType ?? 'VILLAGE',
      adminAreaId: cluster.adminAreaId ?? '',
      postcodeId: cluster.postcodeId ?? '',
      centroidLat: cluster.centroidLat == null ? '' : String(cluster.centroidLat),
      centroidLng: cluster.centroidLng == null ? '' : String(cluster.centroidLng),
      boundarySource: cluster.boundarySource ?? '',
      sourceName: cluster.sourceName ?? '',
      sourceUrl: cluster.sourceUrl ?? '',
      visibility: cluster.visibility ?? 'PUBLIC',
      status: cluster.status ?? 'DRAFT',
      notes: cluster.notes ?? '',
    });
    setMessage('');
    setIsModalOpen(true);
  }

  function toPayload(): RuralClusterPayload {
    return {
      ...form,
      centroidLat: numberOrUndefined(form.centroidLat),
      centroidLng: numberOrUndefined(form.centroidLng),
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');
    try {
      if (editing) {
        await updateRuralCluster(editing.id, toPayload());
        setMessage('Rural cluster updated.');
      } else {
        await createRuralCluster(toPayload());
        setMessage('Rural cluster created.');
      }
      setIsModalOpen(false);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save rural cluster.');
    } finally {
      setIsSaving(false);
    }
  }

  function clearFilters() {
    setSearch('');
    setClusterTypeFilter('');
    setStatusFilter('');
    setAdminAreaFilter('');
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Rural Clusters</h1>
          <p>Manage village, settlement, and trading-centre clusters for rural addressing workflows.</p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          Create Rural Cluster
        </PrimaryButton>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading rural clusters..." /> : null}

      {!isLoading && !error ? (
        <div className="card table-card">
          <div className="filter-grid">
            <FormInput label="Search name or UID" value={search} onChange={(event) => setSearch(event.target.value)} />
            <SelectInput label="Type" value={clusterTypeFilter} placeholder="All types" options={clusterTypes.map((type) => ({ value: type, label: type }))} onChange={(event) => setClusterTypeFilter(event.target.value)} />
            <SelectInput label="Status" value={statusFilter} placeholder="All statuses" options={statuses.map((status) => ({ value: status, label: status }))} onChange={(event) => setStatusFilter(event.target.value)} />
            <SelectInput label="Admin area" value={adminAreaFilter} placeholder="All admin areas" options={adminAreaOptions} onChange={(event) => setAdminAreaFilter(event.target.value)} />
          </div>
          <div className="table-toolbar">
            <span className="muted">{filteredClusters.length} rural clusters shown</span>
            <PrimaryButton type="button" variant="secondary" onClick={clearFilters}>
              Clear filters
            </PrimaryButton>
          </div>
          {filteredClusters.length > 0 ? <DataTable columns={columns} rows={filteredClusters} getRowKey={(cluster) => cluster.id} /> : <EmptyState title="No rural clusters" message="Create a rural cluster or adjust filters." />}
        </div>
      ) : null}

      <Modal title={editing ? `Edit ${editing.name}` : 'Create Rural Cluster'} isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput label="Cluster UID" required value={form.clusterUid} onChange={(event) => setForm({ ...form, clusterUid: event.target.value })} />
            <FormInput label="Name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            <FormInput label="Name RW" value={form.nameRw} onChange={(event) => setForm({ ...form, nameRw: event.target.value })} />
            <FormInput label="Name FR" value={form.nameFr} onChange={(event) => setForm({ ...form, nameFr: event.target.value })} />
            <SelectInput label="Cluster type" required value={form.clusterType} options={clusterTypes.map((type) => ({ value: type, label: type }))} onChange={(event) => setForm({ ...form, clusterType: event.target.value })} />
            <SelectInput label="Admin area" required value={form.adminAreaId} placeholder="Select admin area" options={adminAreaOptions} onChange={(event) => setForm({ ...form, adminAreaId: event.target.value })} />
            <SelectInput label="Postcode" value={form.postcodeId} placeholder="No postcode" options={postcodeOptions} onChange={(event) => setForm({ ...form, postcodeId: event.target.value })} />
            <FormInput label="Centroid latitude" type="number" step="any" value={form.centroidLat} onChange={(event) => setForm({ ...form, centroidLat: event.target.value })} />
            <FormInput label="Centroid longitude" type="number" step="any" value={form.centroidLng} onChange={(event) => setForm({ ...form, centroidLng: event.target.value })} />
            <FormInput label="Boundary source" value={form.boundarySource} onChange={(event) => setForm({ ...form, boundarySource: event.target.value })} />
            <FormInput label="Source name" value={form.sourceName} onChange={(event) => setForm({ ...form, sourceName: event.target.value })} />
            <FormInput label="Source URL" type="url" value={form.sourceUrl} onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })} />
            <SelectInput label="Visibility" value={form.visibility} options={visibilities.map((visibility) => ({ value: visibility, label: visibility }))} onChange={(event) => setForm({ ...form, visibility: event.target.value })} />
            <SelectInput label="Status" value={form.status} options={statuses.map((status) => ({ value: status, label: status }))} onChange={(event) => setForm({ ...form, status: event.target.value })} />
            <FormInput label="Notes" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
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
