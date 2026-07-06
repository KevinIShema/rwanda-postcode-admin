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
import { displayValue, formatDate } from '@/lib/display';
import { createUser, getUsers } from '@/services/userService';
import type { User } from '@/types';

const roles = ['SUPER_ADMIN', 'ADMIN', 'DATA_MANAGER', 'REVIEWER', 'VIEWER'];
const statuses = ['ACTIVE', 'INACTIVE', 'SUSPENDED'];

const emptyForm = {
  fullName: '',
  email: '',
  password: '',
  role: 'ADMIN',
  status: 'ACTIVE',
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  async function loadUsers() {
    setError('');
    setIsLoading(true);
    try {
      setUsers(await getUsers());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load users.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
  }, []);

  const columns: Array<DataTableColumn<User>> = [
    { key: 'name', header: 'Name', render: (user) => displayValue(user.fullName ?? user.name) },
    { key: 'email', header: 'Email', render: (user) => user.email },
    { key: 'role', header: 'Role', render: (user) => displayValue(user.role) },
    { key: 'status', header: 'Status', render: (user) => <StatusBadge status={user.status} /> },
    { key: 'createdAt', header: 'Created', render: (user) => formatDate(user.createdAt) },
  ];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');

    try {
      await createUser(form);
      setMessage('User created.');
      setIsModalOpen(false);
      await loadUsers();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to create user.');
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
          <h1>Users</h1>
          <p>Manage admin portal accounts and roles.</p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          Create User
        </PrimaryButton>
      </div>

      {message ? <p className="message">{message}</p> : null}
      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading users..." /> : null}
      {!isLoading && !error && users.length === 0 ? <EmptyState title="No users" /> : null}
      {!isLoading && users.length > 0 ? (
        <div className="card">
          <DataTable columns={columns} rows={users} getRowKey={(user) => user.id} />
        </div>
      ) : null}

      <Modal title="Create User" isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput label="Full name" required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} />
            <FormInput label="Email" required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            <FormInput
              label="Password"
              required
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
            <SelectInput
              label="Role"
              required
              value={form.role}
              options={roles.map((role) => ({ value: role, label: role }))}
              onChange={(event) => setForm({ ...form, role: event.target.value })}
            />
            <SelectInput
              label="Status"
              value={form.status}
              options={statuses.map((status) => ({ value: status, label: status }))}
              onChange={(event) => setForm({ ...form, status: event.target.value })}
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
