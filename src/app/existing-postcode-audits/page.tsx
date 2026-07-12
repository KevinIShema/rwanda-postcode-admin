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
import { getAdminAreas } from '@/services/adminAreaService';
import {
  createExistingPostcodeAudit,
  getExistingPostcodeAudits,
  linkExistingPostcodeAudit,
  updateExistingPostcodeAudit,
  verifyExistingPostcodeAudit,
  type ExistingPostcodeAuditPayload,
} from '@/services/existingPostcodeAuditService';
import { getPostcodes } from '@/services/postcodeService';
import type { AdminArea, ExistingPostcodeAudit, Postcode } from '@/types';

const officialStatuses = ['VERIFIED_OFFICIAL', 'USED_BUT_UNVERIFIED', 'CONFLICTING', 'RETIRED', 'PROPOSED_NEW', 'DEVELOPMENT_ONLY', 'GOVERNMENT_HOSTED'];

const emptyForm = {
  code: '',
  areaName: '',
  adminAreaCode: '',
  adminAreaId: '',
  sourceName: '',
  sourceUrl: '',
  sourceType: '',
  officialStatus: 'USED_BUT_UNVERIFIED',
  confidenceScore: '',
  evidenceNotes: '',
};

export default function ExistingPostcodeAuditsPage() {
  const [records, setRecords] = useState<ExistingPostcodeAudit[]>([]);
  const [adminAreas, setAdminAreas] = useState<AdminArea[]>([]);
  const [postcodes, setPostcodes] = useState<Postcode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [actionId, setActionId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [linkingRecord, setLinkingRecord] = useState<ExistingPostcodeAudit | null>(null);
  const [editingRecord, setEditingRecord] = useState<ExistingPostcodeAudit | null>(null);
  const [selectedPostcodeId, setSelectedPostcodeId] = useState('');
  const [form, setForm] = useState(emptyForm);

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [auditRows, areaRows, postcodeRows] = await Promise.all([getExistingPostcodeAudits(), getAdminAreas(), getPostcodes()]);
      setRecords(auditRows);
      setAdminAreas(areaRows);
      setPostcodes(postcodeRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load existing postcode audit records.');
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

  const postcodeOptions = useMemo(
    () => postcodes.map((postcode) => ({ value: postcode.id, label: postcode.code })),
    [postcodes],
  );

  const columns: Array<DataTableColumn<ExistingPostcodeAudit>> = [
    { key: 'code', header: 'Code', render: (record) => record.code },
    { key: 'areaName', header: 'Area name', render: (record) => displayValue(record.areaName) },
    { key: 'adminArea', header: 'Admin area', render: (record) => displayValue(record.adminArea?.name ?? record.adminAreaCode) },
    { key: 'sourceName', header: 'Source', render: (record) => displayValue(record.sourceName) },
    { key: 'sourceType', header: 'Source type', render: (record) => displayValue(record.sourceType) },
    { key: 'officialStatus', header: 'Official status', render: (record) => <StatusBadge status={record.officialStatus} /> },
    { key: 'confidenceScore', header: 'Confidence', render: (record) => displayValue(record.confidenceScore) },
    { key: 'verifiedAt', header: 'Verified', render: (record) => formatDate(record.verifiedAt) },
    {
      key: 'actions',
      header: 'Actions',
      render: (record) => (
        <div className="button-row">
          <PrimaryButton type="button" variant="secondary" onClick={() => openEdit(record)}>
            Edit
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={actionId === `verify-${record.id}`} onClick={() => runVerify(record.id)}>
            Verify
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" onClick={() => openLink(record)}>
            Link to Official Postcode
          </PrimaryButton>
        </div>
      ),
    },
  ];

  function openCreate() {
    setEditingRecord(null);
    setForm(emptyForm);
    setMessage('');
    setIsModalOpen(true);
  }

  function openEdit(record: ExistingPostcodeAudit) {
    setEditingRecord(record);
    setForm({
      code: record.code ?? '',
      areaName: record.areaName ?? '',
      adminAreaCode: record.adminAreaCode ?? '',
      adminAreaId: record.adminAreaId ?? '',
      sourceName: record.sourceName ?? '',
      sourceUrl: record.sourceUrl ?? '',
      sourceType: record.sourceType ?? '',
      officialStatus: record.officialStatus ?? 'USED_BUT_UNVERIFIED',
      confidenceScore: record.confidenceScore?.toString() ?? '',
      evidenceNotes: record.evidenceNotes ?? '',
    });
    setMessage('');
    setIsModalOpen(true);
  }

  function openLink(record: ExistingPostcodeAudit) {
    setLinkingRecord(record);
    setSelectedPostcodeId(record.officialPostcodeId ?? '');
    setMessage('');
  }

  function toPayload(): ExistingPostcodeAuditPayload {
    return {
      code: form.code,
      areaName: form.areaName,
      adminAreaCode: form.adminAreaCode,
      adminAreaId: form.adminAreaId,
      sourceName: form.sourceName,
      sourceUrl: form.sourceUrl,
      sourceType: form.sourceType,
      officialStatus: form.officialStatus,
      confidenceScore: optionalNumber(form.confidenceScore),
      evidenceNotes: form.evidenceNotes,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');

    try {
      if (editingRecord) {
        await updateExistingPostcodeAudit(editingRecord.id, toPayload());
        setMessage('Audit record updated.');
      } else {
        await createExistingPostcodeAudit(toPayload());
        setMessage('Audit record created.');
      }
      setIsModalOpen(false);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save audit record.');
    } finally {
      setIsSaving(false);
    }
  }

  async function runVerify(id: string) {
    setActionId(`verify-${id}`);
    setError('');
    setMessage('');
    try {
      await verifyExistingPostcodeAudit(id);
      setMessage('Audit record verified.');
      await loadData();
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : 'Unable to verify audit record.');
    } finally {
      setActionId('');
    }
  }

  async function handleLinkSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!linkingRecord) {
      return;
    }

    setActionId(`link-${linkingRecord.id}`);
    setError('');
    setMessage('');
    try {
      await linkExistingPostcodeAudit(linkingRecord.id, selectedPostcodeId);
      setMessage('Audit record linked to official postcode.');
      setLinkingRecord(null);
      await loadData();
    } catch (linkError) {
      setError(linkError instanceof Error ? linkError.message : 'Unable to link audit record. The API may not support this action yet.');
    } finally {
      setActionId('');
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Existing Postcode Audit</h1>
          <p>Review external postcode evidence without creating official postcode records.</p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          Create Audit Record
        </PrimaryButton>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading existing postcode audit records..." /> : null}
      {!isLoading && !error && records.length === 0 ? (
        <EmptyState title="No audit records" message="Create the first existing postcode audit record to begin." />
      ) : null}
      {!isLoading && records.length > 0 ? (
        <div className="card">
          <DataTable columns={columns} rows={records} getRowKey={(record) => record.id} />
        </div>
      ) : null}

      <Modal title={editingRecord ? `Edit ${editingRecord.code}` : 'Create Audit Record'} isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput label="Code" required value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} />
            <FormInput label="Area name" value={form.areaName} onChange={(event) => setForm({ ...form, areaName: event.target.value })} />
            <FormInput label="Admin area code" value={form.adminAreaCode} onChange={(event) => setForm({ ...form, adminAreaCode: event.target.value })} />
            <SelectInput
              label="Admin area"
              value={form.adminAreaId}
              placeholder="No linked admin area"
              options={adminAreaOptions}
              onChange={(event) => setForm({ ...form, adminAreaId: event.target.value })}
            />
            <FormInput label="Source name" value={form.sourceName} onChange={(event) => setForm({ ...form, sourceName: event.target.value })} />
            <FormInput label="Source URL" type="url" value={form.sourceUrl} onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })} />
            <FormInput label="Source type" value={form.sourceType} onChange={(event) => setForm({ ...form, sourceType: event.target.value })} />
            <SelectInput
              label="Official status"
              required
              value={form.officialStatus}
              options={officialStatuses.map((status) => ({ value: status, label: status }))}
              onChange={(event) => setForm({ ...form, officialStatus: event.target.value })}
            />
            <FormInput
              label="Confidence score"
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={form.confidenceScore}
              onChange={(event) => setForm({ ...form, confidenceScore: event.target.value })}
            />
            <FormInput label="Evidence notes" value={form.evidenceNotes} onChange={(event) => setForm({ ...form, evidenceNotes: event.target.value })} />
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

      <Modal title="Link to Official Postcode" isOpen={Boolean(linkingRecord)} onClose={() => setLinkingRecord(null)}>
        <form onSubmit={handleLinkSubmit}>
          <div className="form-grid">
            <FormInput label="Audit code" value={linkingRecord?.code ?? ''} readOnly />
            <SelectInput
              label="Official postcode"
              required
              value={selectedPostcodeId}
              placeholder="Select official postcode"
              options={postcodeOptions}
              onChange={(event) => setSelectedPostcodeId(event.target.value)}
            />
          </div>
          <div className="form-actions">
            <PrimaryButton type="button" variant="secondary" onClick={() => setLinkingRecord(null)}>
              Cancel
            </PrimaryButton>
            <PrimaryButton type="submit" disabled={!selectedPostcodeId || actionId === `link-${linkingRecord?.id}`}>
              {actionId === `link-${linkingRecord?.id}` ? 'Linking...' : 'Link'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </main>
  );
}
