'use client';

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  DataTable,
  EmptyState,
  ErrorState,
  FormInput,
  LoadingState,
  PrimaryButton,
  SelectInput,
  StatusBadge,
  type DataTableColumn,
} from '@/components/ui';
import { displayValue } from '@/lib/display';
import { getAdminAreas } from '@/services/adminAreaService';
import {
  generatePilotPostcodes,
  getPostcodeGenerationRules,
  previewPilotPostcodes,
  type PilotGenerationPayload,
} from '@/services/postcodeGenerationService';
import { getRoads } from '@/services/roadService';
import type { AdminArea, PostcodeGenerationPreviewRow, PostcodeGenerationRule, Road } from '@/types';

function selectedValues(event: ChangeEvent<HTMLSelectElement>) {
  return Array.from(event.target.selectedOptions).map((option) => option.value);
}

export default function PilotGenerationPage() {
  const [rules, setRules] = useState<PostcodeGenerationRule[]>([]);
  const [adminAreas, setAdminAreas] = useState<AdminArea[]>([]);
  const [roads, setRoads] = useState<Road[]>([]);
  const [previewRows, setPreviewRows] = useState<PostcodeGenerationPreviewRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [generationRuleId, setGenerationRuleId] = useState('');
  const [adminAreaId, setAdminAreaId] = useState('');
  const [roadIds, setRoadIds] = useState<string[]>([]);
  const [count, setCount] = useState('10');
  const [startSequence, setStartSequence] = useState('');

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [ruleRows, areaRows, roadRows] = await Promise.all([getPostcodeGenerationRules(), getAdminAreas(), getRoads()]);
      setRules(ruleRows);
      setAdminAreas(areaRows);
      setRoads(roadRows);
      setGenerationRuleId((current) => current || ruleRows.find((rule) => rule.status === 'ACTIVE')?.id || ruleRows[0]?.id || '');
      setAdminAreaId((current) => current || areaRows[0]?.id || '');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load pilot generation data.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const ruleOptions = useMemo(() => rules.map((rule) => ({ value: rule.id, label: `${rule.name} (${rule.status ?? 'UNKNOWN'})` })), [rules]);
  const adminAreaOptions = useMemo(() => adminAreas.map((area) => ({ value: area.id, label: `${area.code} - ${area.name}` })), [adminAreas]);
  const roadOptions = useMemo(() => roads.map((road) => ({ value: road.id, label: `${road.code ?? 'No code'} - ${road.name ?? 'Unnamed road'}` })), [roads]);

  const columns: Array<DataTableColumn<PostcodeGenerationPreviewRow>> = [
    { key: 'code', header: 'Code', render: (row) => row.code },
    { key: 'adminArea', header: 'Admin area', render: (row) => displayValue(row.adminArea?.name ?? row.adminArea?.code) },
    { key: 'road', header: 'Road', render: (row) => displayValue(row.road?.name ?? row.road?.code) },
    { key: 'conflictStatus', header: 'Conflict status', render: (row) => <StatusBadge status={row.conflictStatus ?? 'CLEAN'} /> },
    { key: 'conflictReason', header: 'Conflict reason', render: (row) => displayValue(row.conflictReason) },
  ];

  function payload(): PilotGenerationPayload {
    return {
      generationRuleId,
      adminAreaId,
      roadIds,
      count: Number(count),
      startSequence: startSequence ? Number(startSequence) : undefined,
    };
  }

  async function handlePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsWorking(true);
    setError('');
    setMessage('');
    try {
      const rows = await previewPilotPostcodes(payload());
      setPreviewRows(rows);
      setMessage(`Preview generated ${rows.length} candidates without saving.`);
    } catch (previewError) {
      setError(previewError instanceof Error ? previewError.message : 'Unable to preview candidates.');
    } finally {
      setIsWorking(false);
    }
  }

  async function handleGenerate() {
    setIsWorking(true);
    setError('');
    setMessage('');
    try {
      const created = await generatePilotPostcodes(payload());
      setMessage(`Generated ${created.length} pilot candidates.`);
      setPreviewRows([]);
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : 'Unable to generate candidates.');
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Pilot Generation</h1>
          <p>Preview and generate postcode candidates for controlled pilot review.</p>
        </div>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading pilot generation inputs..." /> : null}

      {!isLoading && !error ? (
        <div className="grid generation-grid">
          <section className="card">
            <form onSubmit={handlePreview}>
              <div className="form-grid">
                <SelectInput label="Generation rule" required value={generationRuleId} placeholder="Select rule" options={ruleOptions} onChange={(event) => setGenerationRuleId(event.target.value)} />
                <SelectInput label="Admin area" required value={adminAreaId} placeholder="Select admin area" options={adminAreaOptions} onChange={(event) => setAdminAreaId(event.target.value)} />
                <label className="field">
                  <span>Roads</span>
                  <select className="input multi-select" multiple value={roadIds} onChange={(event) => setRoadIds(selectedValues(event))}>
                    {roadOptions.map((road) => (
                      <option key={road.value} value={road.value}>
                        {road.label}
                      </option>
                    ))}
                  </select>
                </label>
                <FormInput label="Count" type="number" min="1" max="500" required value={count} onChange={(event) => setCount(event.target.value)} />
                <FormInput label="Start sequence" type="number" min="1" value={startSequence} onChange={(event) => setStartSequence(event.target.value)} />
              </div>
              <div className="form-actions">
                <PrimaryButton type="submit" variant="secondary" disabled={isWorking || !generationRuleId || !adminAreaId}>
                  {isWorking ? 'Working...' : 'Preview'}
                </PrimaryButton>
                <PrimaryButton type="button" disabled={isWorking || !generationRuleId || !adminAreaId} onClick={handleGenerate}>
                  Generate Candidates
                </PrimaryButton>
              </div>
            </form>
          </section>

          <section className="card">
            <div className="table-toolbar">
              <div>
                <h2>Preview Results</h2>
                <p className="muted">Preview rows are not saved until candidates are generated.</p>
              </div>
              <span className="muted">{previewRows.length} rows</span>
            </div>
            {previewRows.length > 0 ? (
              <DataTable columns={columns} rows={previewRows} getRowKey={(row) => `${row.normalizedCode ?? row.code}-${row.roadId ?? 'area'}`} />
            ) : (
              <EmptyState title="No preview yet" message="Select a rule and admin area, then run preview." />
            )}
          </section>
        </div>
      ) : null}
    </main>
  );
}
