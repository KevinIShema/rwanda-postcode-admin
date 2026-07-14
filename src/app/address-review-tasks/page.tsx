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
import {
  approveAddressReviewTask,
  assignAddressReviewTask,
  closeAddressReviewTask,
  getAddressReviewTasks,
  rejectAddressReviewTask,
  requestAddressReviewCorrection,
  startAddressReviewTask,
} from '@/services/addressReviewTaskService';
import { getUsers } from '@/services/userService';
import type { AddressReviewTask, User } from '@/types';

const priorities = ['LOW', 'NORMAL', 'HIGH', 'CRITICAL'];
const statuses = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'APPROVED', 'REJECTED', 'CORRECTION_REQUESTED', 'CLOSED'];

type TaskAction = 'assign' | 'start' | 'approve' | 'reject' | 'request-correction' | 'close';

const actionLabels: Record<TaskAction, string> = {
  assign: 'Assign',
  start: 'Start review',
  approve: 'Approve',
  reject: 'Reject',
  'request-correction': 'Request correction',
  close: 'Close',
};

export default function AddressReviewTasksPage() {
  const [tasks, setTasks] = useState<AddressReviewTask[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [assignedUserFilter, setAssignedUserFilter] = useState('');
  const [selectedTask, setSelectedTask] = useState<AddressReviewTask | null>(null);
  const [selectedAction, setSelectedAction] = useState<TaskAction | null>(null);
  const [notes, setNotes] = useState('');
  const [assignedToId, setAssignedToId] = useState('');

  async function loadData() {
    setError('');
    setIsLoading(true);
    try {
      const [taskRows, userRows] = await Promise.all([getAddressReviewTasks(), getUsers()]);
      setTasks(taskRows);
      setUsers(userRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load address review tasks.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const userOptions = useMemo(() => users.map((user) => ({ value: user.id, label: user.fullName ?? user.name ?? user.email })), [users]);
  const filteredTasks = useMemo(
    () =>
      tasks.filter(
        (task) =>
          (!priorityFilter || task.priority === priorityFilter) &&
          (!statusFilter || task.status === statusFilter) &&
          (!assignedUserFilter ||
            task.assignedToId === assignedUserFilter ||
            task.assignedToUserId === assignedUserFilter ||
            task.assignedTo?.id === assignedUserFilter ||
            task.assignedToUser?.id === assignedUserFilter),
      ),
    [tasks, priorityFilter, statusFilter, assignedUserFilter],
  );

  const columns: Array<DataTableColumn<AddressReviewTask>> = [
    { key: 'addressUid', header: 'Address UID', render: (task) => displayValue(task.addressUid ?? task.address?.addressUid) },
    { key: 'priority', header: 'Priority', render: (task) => <StatusBadge status={task.priority} /> },
    { key: 'status', header: 'Status', render: (task) => <StatusBadge status={task.status} /> },
    { key: 'assignedTo', header: 'Assigned to', render: (task) => displayValue(task.assignedTo?.fullName ?? task.assignedTo?.name ?? task.assignedTo?.email ?? task.assignedToUser?.fullName ?? task.assignedToUser?.name ?? task.assignedToUser?.email) },
    { key: 'createdAt', header: 'Created', render: (task) => formatDate(task.createdAt) },
    { key: 'updatedAt', header: 'Updated', render: (task) => formatDate(task.updatedAt) },
    {
      key: 'actions',
      header: 'Actions',
      render: (task) => (
        <div className="button-row">
          {(['assign', 'start', 'approve', 'reject', 'request-correction', 'close'] as TaskAction[]).map((action) => (
            <PrimaryButton key={action} type="button" variant="secondary" disabled={isSaving} onClick={() => openDecision(task, action)}>
              {actionLabels[action]}
            </PrimaryButton>
          ))}
        </div>
      ),
    },
  ];

  function openDecision(task: AddressReviewTask, action: TaskAction) {
    setSelectedTask(task);
    setSelectedAction(action);
    setNotes('');
    setAssignedToId(task.assignedToId ?? task.assignedToUserId ?? task.assignedTo?.id ?? task.assignedToUser?.id ?? '');
    setMessage('');
  }

  function closeModal() {
    setSelectedTask(null);
    setSelectedAction(null);
    setNotes('');
    setAssignedToId('');
  }

  async function handleDecision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTask || !selectedAction) {
      return;
    }

    setIsSaving(true);
    setError('');
    setMessage('');
    try {
      if (selectedAction === 'assign') {
        await assignAddressReviewTask(selectedTask.id, assignedToId, notes);
      }
      if (selectedAction === 'start') {
        await startAddressReviewTask(selectedTask.id, notes);
      }
      if (selectedAction === 'approve') {
        await approveAddressReviewTask(selectedTask.id, notes);
      }
      if (selectedAction === 'reject') {
        await rejectAddressReviewTask(selectedTask.id, notes);
      }
      if (selectedAction === 'request-correction') {
        await requestAddressReviewCorrection(selectedTask.id, notes);
      }
      if (selectedAction === 'close') {
        await closeAddressReviewTask(selectedTask.id, notes);
      }
      setMessage(`Review task updated: ${actionLabels[selectedAction]}.`);
      closeModal();
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Unable to update review task.');
    } finally {
      setIsSaving(false);
    }
  }

  function clearFilters() {
    setPriorityFilter('');
    setStatusFilter('');
    setAssignedUserFilter('');
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Address Review Tasks</h1>
          <p>Assign, review, approve, reject, request corrections, and close address review work.</p>
        </div>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading address review tasks..." /> : null}

      {!isLoading && !error ? (
        <section className="card table-card">
          <div className="filter-grid">
            <SelectInput label="Priority" value={priorityFilter} placeholder="All priorities" options={priorities.map((priority) => ({ value: priority, label: priority }))} onChange={(event) => setPriorityFilter(event.target.value)} />
            <SelectInput label="Status" value={statusFilter} placeholder="All statuses" options={statuses.map((status) => ({ value: status, label: status }))} onChange={(event) => setStatusFilter(event.target.value)} />
            <SelectInput label="Assigned user" value={assignedUserFilter} placeholder="All users" options={userOptions} onChange={(event) => setAssignedUserFilter(event.target.value)} />
          </div>
          <div className="table-toolbar">
            <span className="muted">{filteredTasks.length} tasks shown</span>
            <PrimaryButton type="button" variant="secondary" onClick={clearFilters}>
              Clear filters
            </PrimaryButton>
          </div>
          {filteredTasks.length > 0 ? (
            <DataTable columns={columns} rows={filteredTasks} getRowKey={(task) => task.id} />
          ) : (
            <EmptyState title="No review tasks" message="No tasks match the current filters." />
          )}
        </section>
      ) : null}

      <Modal title={selectedAction ? actionLabels[selectedAction] : 'Review decision'} isOpen={Boolean(selectedTask && selectedAction)} onClose={closeModal}>
        <form onSubmit={handleDecision}>
          <p className="muted">Address: {displayValue(selectedTask?.addressUid ?? selectedTask?.address?.addressUid)}</p>
          {selectedAction === 'assign' ? (
            <SelectInput
              label="Assigned user"
              required
              value={assignedToId}
              placeholder="Select user"
              options={userOptions}
              onChange={(event) => setAssignedToId(event.target.value)}
            />
          ) : null}
          <FormInput label="Notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
          <div className="form-actions">
            <PrimaryButton type="button" variant="secondary" onClick={closeModal}>
              Cancel
            </PrimaryButton>
            <PrimaryButton type="submit" disabled={isSaving || (selectedAction === 'assign' && !assignedToId)}>
              {isSaving ? 'Saving...' : 'Save decision'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </main>
  );
}
