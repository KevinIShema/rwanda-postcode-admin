'use client';

import { useState } from 'react';
import { FormInput, PrimaryButton } from '@/components/ui';
import { login } from '@/services/authService';

export default function LoginPage() {
  const [email, setEmail] = useState('admin@rwanda-postcode.local');
  const [password, setPassword] = useState('ChangeMe123!');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleLogin() {
    setMessage('');
    setIsSubmitting(true);
    try {
      await login(email, password);
      window.location.href = '/dashboard';
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Login failed. Check API and credentials.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="container">
      <div className="card" style={{ maxWidth: 420 }}>
        <h1>Admin login</h1>
        <div className="form-grid">
          <FormInput label="Email" value={email} onChange={(event) => setEmail(event.target.value)} />
          <FormInput
            label="Password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <div className="form-actions">
          <PrimaryButton type="button" onClick={handleLogin} disabled={isSubmitting}>
            {isSubmitting ? 'Logging in...' : 'Login'}
          </PrimaryButton>
        </div>
        {message ? <p className="message message-error">{message}</p> : null}
      </div>
    </main>
  );
}
