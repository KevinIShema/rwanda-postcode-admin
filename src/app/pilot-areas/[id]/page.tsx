'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { DataTable, EmptyState, ErrorState, LoadingState, PrimaryButton, StatusBadge, type DataTableColumn } from '@/components/ui';
import { displayValue, formatDate } from '@/lib/display';
import { getPilotArea, getPilotReadiness, runPilotReadinessChecks } from '@/services/pilotAreaService';
import type { PilotArea, PilotReadinessCheck, PilotReadinessSummary } from '@/types';

export default function PilotAreaDetailPage() {
  const params = useParams<{ id: string }>();
  const pilotId = params.id;
  const [pilot, setPilot] = useState<PilotArea | null>(null);
  const [readiness, setReadiness] = useState<PilotReadinessSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionId, setActionId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [pilotRow, readinessRow] = await Promise.all([getPilotArea(pilotId), getPilotReadiness(pilotId)]);
      setPilot(pilotRow);
      setReadiness(readinessRow);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load pilot readiness.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, [pilotId]);

  async function runChecks() {
    setActionId('run');
    setError('');
    setMessage('');
    try {
      setReadiness(await runPilotReadinessChecks(pilotId));
      setMessage('Readiness checks completed.');
      const pilotRow = await getPilotArea(pilotId);
      setPilot(pilotRow);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Unable to run readiness checks.');
    } finally {
      setActionId('');
    }
  }

  const columns: Array<DataTableColumn<PilotReadinessCheck>> = [
    { key: 'checkType', header: 'Check type', render: (check) => displayValue(check.checkType) },
    { key: 'status', header: 'Status', render: (check) => <StatusBadge status={check.status} /> },
    { key: 'severity', header: 'Severity', render: (check) => displayValue(check.severity) },
    { key: 'message', header: 'Message', render: (check) => displayValue(check.message) },
    { key: 'createdAt', header: 'Created', render: (check) => formatDate(check.createdAt) },
  ];

  const counts = readiness?.counts ?? {};

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>{pilot?.name ?? 'Pilot Readiness'}</h1>
          <p>Readiness status, blockers, warnings, counts, and detailed checks.</p>
        </div>
        <div className="button-row">
          <a className="button button-secondary" href="/pilot-areas">
            Back
          </a>
          <PrimaryButton type="button" disabled={Boolean(actionId)} onClick={runChecks}>
            {actionId ? 'Running...' : 'Run Readiness Checks'}
          </PrimaryButton>
        </div>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading pilot readiness..." /> : null}

      {!isLoading && !error ? (
        <>
          <div className="grid">
            <div className="card">
              <h2>Readiness</h2>
              <StatusBadge status={readiness?.status ?? 'UNKNOWN'} />
            </div>
            <div className="card">
              <h2>Roads</h2>
              <span className="metric">{displayValue(counts.roads)}</span>
            </div>
            <div className="card">
              <h2>Postcodes</h2>
              <span className="metric">{displayValue(counts.activePostcodes)}</span>
            </div>
            <div className="card">
              <h2>Addresses</h2>
              <span className="metric">{displayValue(counts.activeAddresses)}</span>
            </div>
            <div className="card">
              <h2>Critical issues</h2>
              <span className="metric">{displayValue(counts.criticalQualityFailures)}</span>
            </div>
            <div className="card">
              <h2>Conflicts</h2>
              <span className="metric">{displayValue(counts.unresolvedOfficialConflicts)}</span>
            </div>
          </div>

          <section className="card table-card" style={{ marginTop: 16 }}>
            <h2>Blocking issues</h2>
            {readiness?.blockingIssues?.length ? (
              <DataTable columns={columns} rows={readiness.blockingIssues} getRowKey={(check) => `${check.checkType}-${check.message}`} />
            ) : (
              <EmptyState title="No blocking issues" />
            )}
          </section>

          <section className="card table-card" style={{ marginTop: 16 }}>
            <h2>Warnings</h2>
            {readiness?.warnings?.length ? (
              <DataTable columns={columns} rows={readiness.warnings} getRowKey={(check) => `${check.checkType}-${check.message}`} />
            ) : (
              <EmptyState title="No warnings" />
            )}
          </section>

          <section className="card table-card" style={{ marginTop: 16 }}>
            <h2>Readiness checks</h2>
            {pilot?.readinessChecks?.length ? (
              <DataTable columns={columns} rows={pilot.readinessChecks} getRowKey={(check) => check.id ?? `${check.checkType}-${check.message}`} />
            ) : (
              <EmptyState title="No readiness checks" message="Run readiness checks to create the first check history." />
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}
