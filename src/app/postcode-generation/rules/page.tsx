'use client';

import { FormEvent, useEffect, useState } from 'react';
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
import { formatDate } from '@/lib/display';
import {
  activatePostcodeGenerationRule,
  createPostcodeGenerationRule,
  getPostcodeGenerationRules,
  retirePostcodeGenerationRule,
  updatePostcodeGenerationRule,
  type PostcodeGenerationRulePayload,
} from '@/services/postcodeGenerationService';
import type { PostcodeGenerationRule } from '@/types';

const scopes = ['PILOT', 'DISTRICT', 'SECTOR', 'CELL', 'VILLAGE', 'ROAD_CLUSTER', 'SPECIAL_ZONE'];
const statuses = ['DRAFT', 'ACTIVE', 'RETIRED'];

const emptyForm = {
  name: '',
  description: '',
  scope: 'PILOT',
  formatPattern: '{ADMIN_PREFIX}{UNIT_ALPHA}',
  countryCode: 'RW',
  prefixStrategy: 'ADMIN_PREFIX',
  unitStrategy: 'ALPHA',
  startSequence: '1',
  allowRoadCodeLink: true,
  requireExistingAuditCheck: true,
  status: 'DRAFT',
};

function numberOrUndefined(value: string) {
  return value ? Number(value) : undefined;
}

export default function PostcodeGenerationRulesPage() {
  const [rules, setRules] = useState<PostcodeGenerationRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [actionId, setActionId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<PostcodeGenerationRule | null>(null);
  const [form, setForm] = useState(emptyForm);

  async function loadRules() {
    setError('');
    setIsLoading(true);
    try {
      setRules(await getPostcodeGenerationRules());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load postcode generation rules.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadRules();
  }, []);

  const columns: Array<DataTableColumn<PostcodeGenerationRule>> = [
    { key: 'name', header: 'Name', render: (rule) => rule.name },
    { key: 'scope', header: 'Scope', render: (rule) => rule.scope },
    { key: 'formatPattern', header: 'Format pattern', render: (rule) => rule.formatPattern },
    { key: 'status', header: 'Status', render: (rule) => <StatusBadge status={rule.status} /> },
    { key: 'currentSequence', header: 'Current sequence', render: (rule) => rule.currentSequence ?? '-' },
    { key: 'createdAt', header: 'Created', render: (rule) => formatDate(rule.createdAt) },
    {
      key: 'actions',
      header: 'Actions',
      render: (rule) => (
        <div className="button-row">
          <PrimaryButton type="button" variant="secondary" onClick={() => openEdit(rule)}>
            Edit
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={actionId === `activate-${rule.id}` || rule.status === 'ACTIVE'} onClick={() => runAction(rule.id, 'activate')}>
            Activate
          </PrimaryButton>
          <PrimaryButton type="button" variant="secondary" disabled={actionId === `retire-${rule.id}` || rule.status === 'RETIRED'} onClick={() => runAction(rule.id, 'retire')}>
            Retire
          </PrimaryButton>
        </div>
      ),
    },
  ];

  function openCreate() {
    setEditingRule(null);
    setForm(emptyForm);
    setMessage('');
    setIsModalOpen(true);
  }

  function openEdit(rule: PostcodeGenerationRule) {
    setEditingRule(rule);
    setForm({
      name: rule.name ?? '',
      description: rule.description ?? '',
      scope: rule.scope ?? 'PILOT',
      formatPattern: rule.formatPattern ?? '',
      countryCode: rule.countryCode ?? 'RW',
      prefixStrategy: rule.prefixStrategy ?? 'ADMIN_PREFIX',
      unitStrategy: rule.unitStrategy ?? 'ALPHA',
      startSequence: rule.startSequence?.toString() ?? '1',
      allowRoadCodeLink: Boolean(rule.allowRoadCodeLink ?? true),
      requireExistingAuditCheck: Boolean(rule.requireExistingAuditCheck ?? true),
      status: rule.status ?? 'DRAFT',
    });
    setMessage('');
    setIsModalOpen(true);
  }

  function toPayload(): PostcodeGenerationRulePayload {
    return {
      name: form.name,
      description: form.description,
      scope: form.scope,
      formatPattern: form.formatPattern,
      countryCode: form.countryCode,
      prefixStrategy: form.prefixStrategy,
      unitStrategy: form.unitStrategy,
      startSequence: numberOrUndefined(form.startSequence),
      allowRoadCodeLink: form.allowRoadCodeLink,
      requireExistingAuditCheck: form.requireExistingAuditCheck,
      status: form.status,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');
    try {
      if (editingRule) {
        await updatePostcodeGenerationRule(editingRule.id, toPayload());
        setMessage('Generation rule updated.');
      } else {
        await createPostcodeGenerationRule(toPayload());
        setMessage('Generation rule created.');
      }
      setIsModalOpen(false);
      await loadRules();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save generation rule.');
    } finally {
      setIsSaving(false);
    }
  }

  async function runAction(id: string, action: 'activate' | 'retire') {
    setActionId(`${action}-${id}`);
    setError('');
    setMessage('');
    try {
      if (action === 'activate') {
        await activatePostcodeGenerationRule(id);
        setMessage('Generation rule activated.');
      } else {
        await retirePostcodeGenerationRule(id);
        setMessage('Generation rule retired.');
      }
      await loadRules();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Unable to update rule status.');
    } finally {
      setActionId('');
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Postcode Generation Rules</h1>
          <p>Manage pilot postcode generation patterns before candidates are reviewed and adopted.</p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          Create Rule
        </PrimaryButton>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading generation rules..." /> : null}

      {!isLoading && !error ? (
        <div className="card">
          {rules.length > 0 ? (
            <DataTable columns={columns} rows={rules} getRowKey={(rule) => rule.id} />
          ) : (
            <EmptyState title="No generation rules" message="Create a pilot rule to begin candidate generation." />
          )}
        </div>
      ) : null}

      <Modal title={editingRule ? `Edit ${editingRule.name}` : 'Create Rule'} isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput label="Name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            <FormInput label="Description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            <SelectInput label="Scope" required value={form.scope} options={scopes.map((scope) => ({ value: scope, label: scope }))} onChange={(event) => setForm({ ...form, scope: event.target.value })} />
            <FormInput label="Format pattern" required value={form.formatPattern} onChange={(event) => setForm({ ...form, formatPattern: event.target.value })} />
            <FormInput label="Country code" value={form.countryCode} onChange={(event) => setForm({ ...form, countryCode: event.target.value })} />
            <FormInput label="Prefix strategy" required value={form.prefixStrategy} onChange={(event) => setForm({ ...form, prefixStrategy: event.target.value })} />
            <FormInput label="Unit strategy" required value={form.unitStrategy} onChange={(event) => setForm({ ...form, unitStrategy: event.target.value })} />
            <FormInput label="Start sequence" type="number" min="1" required value={form.startSequence} onChange={(event) => setForm({ ...form, startSequence: event.target.value })} />
            <SelectInput label="Status" required value={form.status} options={statuses.map((status) => ({ value: status, label: status }))} onChange={(event) => setForm({ ...form, status: event.target.value })} />
            <label className="field checkbox-field">
              <input type="checkbox" checked={form.allowRoadCodeLink} onChange={(event) => setForm({ ...form, allowRoadCodeLink: event.target.checked })} />
              <span>Allow road code link</span>
            </label>
            <label className="field checkbox-field">
              <input type="checkbox" checked={form.requireExistingAuditCheck} onChange={(event) => setForm({ ...form, requireExistingAuditCheck: event.target.checked })} />
              <span>Require existing audit check</span>
            </label>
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
