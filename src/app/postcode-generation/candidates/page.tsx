'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  DataTable,
  EmptyState,
  ErrorState,
  LoadingState,
  PrimaryButton,
  SelectInput,
  StatusBadge,
  type DataTableColumn,
} from '@/components/ui';
import { displayValue, formatDate } from '@/lib/display';
import { getAdminAreas } from '@/services/adminAreaService';
import {
  adoptPostcodeCandidate,
  approvePostcodeCandidate,
  getPostcodeCandidates,
  rejectPostcodeCandidate,
  submitPostcodeCandidateReview,
} from '@/services/postcodeGenerationService';
import { getRoads } from '@/services/roadService';
import type { AdminArea, PostcodeCandidate, Road } from '@/types';

const statuses = ['GENERATED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'ADOPTED', 'CONFLICTING'];

export default function PostcodeCandidatesPage() {
  const [candidates, setCandidates] = useState<PostcodeCandidate[]>([]);
  const [adminAreas, setAdminAreas] = useState<AdminArea[]>([]);
  const [roads, setRoads] = useState<Road[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionId, setActionId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [adminAreaFilter, setAdminAreaFilter] = useState('');
  const [roadFilter, setRoadFilter] = useState('');

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [candidateRows, areaRows, roadRows] = await Promise.all([getPostcodeCandidates(), getAdminAreas(), getRoads()]);
      setCandidates(candidateRows);
      setAdminAreas(areaRows);
      setRoads(roadRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load postcode candidates.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const adminAreaOptions = useMemo(() => adminAreas.map((area) => ({ value: area.id, label: `${area.code} - ${area.name}` })), [adminAreas]);
  const roadOptions = useMemo(() => roads.map((road) => ({ value: road.id, label: `${road.code ?? 'No code'} - ${road.name ?? 'Unnamed road'}` })), [roads]);

  const filteredCandidates = useMemo(
    () =>
      candidates.filter(
        (candidate) =>
          (!statusFilter || candidate.status === statusFilter) &&
          (!adminAreaFilter || candidate.adminAreaId === adminAreaFilter) &&
          (!roadFilter || candidate.roadId === roadFilter),
      ),
    [candidates, statusFilter, adminAreaFilter, roadFilter],
  );

  const columns: Array<DataTableColumn<PostcodeCandidate>> = [
    { key: 'code', header: 'Code', render: (candidate) => candidate.code },
    { key: 'adminArea', header: 'Admin area', render: (candidate) => displayValue(candidate.adminArea?.name ?? candidate.adminArea?.code) },
    { key: 'road', header: 'Road', render: (candidate) => displayValue(candidate.road?.name ?? candidate.road?.code) },
    { key: 'source', header: 'Source', render: (candidate) => displayValue(candidate.source) },
    { key: 'status', header: 'Status', render: (candidate) => <StatusBadge status={candidate.status} /> },
    { key: 'conflictReason', header: 'Conflict reason', render: (candidate) => displayValue(candidate.conflictReason) },
    { key: 'linkedPostcode', header: 'Linked postcode', render: (candidate) => displayValue(candidate.linkedPostcode?.code) },
    { key: 'createdAt', header: 'Created', render: (candidate) => formatDate(candidate.createdAt) },
    {
      key: 'actions',
      header: 'Actions',
      render: (candidate) => (
        <div className="button-row">
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runCandidateAction(candidate, 'submit')}>
            Submit Review
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId) || candidate.status === 'CONFLICTING'} onClick={() => runCandidateAction(candidate, 'approve')}>
            Approve
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={Boolean(actionId)} onClick={() => runCandidateAction(candidate, 'reject')}>
            Reject
          </PrimaryButton>
          <PrimaryButton type="button" disabled={Boolean(actionId) || candidate.status !== 'APPROVED'} onClick={() => runCandidateAction(candidate, 'adopt')}>
            Adopt
          </PrimaryButton>
        </div>
      ),
    },
  ];

  async function runCandidateAction(candidate: PostcodeCandidate, action: 'submit' | 'approve' | 'reject' | 'adopt') {
    if (action === 'adopt') {
      const confirmed = window.confirm('Adopting this candidate creates an official postcode visible to public lookup.');
      if (!confirmed) {
        return;
      }
    }

    setActionId(`${action}-${candidate.id}`);
    setError('');
    setMessage('');
    try {
      if (action === 'submit') {
        await submitPostcodeCandidateReview(candidate.id);
        setMessage('Candidate submitted for review.');
      }
      if (action === 'approve') {
        await approvePostcodeCandidate(candidate.id);
        setMessage('Candidate approved.');
      }
      if (action === 'reject') {
        await rejectPostcodeCandidate(candidate.id, 'Rejected from admin portal.');
        setMessage('Candidate rejected.');
      }
      if (action === 'adopt') {
        await adoptPostcodeCandidate(candidate.id);
        setMessage('Candidate adopted as an official postcode.');
      }
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Unable to update candidate.');
    } finally {
      setActionId('');
    }
  }

  function clearFilters() {
    setStatusFilter('');
    setAdminAreaFilter('');
    setRoadFilter('');
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Postcode Candidates</h1>
          <p>Review generated pilot candidates before approving and adopting official postcodes.</p>
        </div>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading postcode candidates..." /> : null}

      {!isLoading && !error ? (
        <div className="card table-card">
          <div className="filter-grid">
            <SelectInput label="Status" value={statusFilter} placeholder="All statuses" options={statuses.map((status) => ({ value: status, label: status }))} onChange={(event) => setStatusFilter(event.target.value)} />
            <SelectInput label="Admin area" value={adminAreaFilter} placeholder="All admin areas" options={adminAreaOptions} onChange={(event) => setAdminAreaFilter(event.target.value)} />
            <SelectInput label="Road" value={roadFilter} placeholder="All roads" options={roadOptions} onChange={(event) => setRoadFilter(event.target.value)} />
          </div>
          <div className="table-toolbar">
            <span className="muted">{filteredCandidates.length} candidates shown</span>
            <PrimaryButton type="button" variant="secondary" onClick={clearFilters}>
              Clear filters
            </PrimaryButton>
          </div>
          {filteredCandidates.length > 0 ? (
            <DataTable columns={columns} rows={filteredCandidates} getRowKey={(candidate) => candidate.id} />
          ) : (
            <EmptyState title="No postcode candidates" message="Generate pilot candidates or adjust the filters." />
          )}
        </div>
      ) : null}
    </main>
  );
}
