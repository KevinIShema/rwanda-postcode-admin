'use client';

import { useState } from 'react';

export default function LoginPage() {
  const [email, setEmail] = useState('admin@rwanda-postcode.local');
  const [password, setPassword] = useState('ChangeMe123!');
  const [message, setMessage] = useState('');

  async function login() {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (data.accessToken) {
      localStorage.setItem('adminToken', data.accessToken);
      window.location.href = '/dashboard';
    } else {
      setMessage('Login failed. Check API and credentials.');
    }
  }

  return (
    <main className="container">
      <div className="card" style={{ maxWidth: 420 }}>
        <h1>Admin login</h1>
        <label>Email</label>
        <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        <br /><br />
        <label>Password</label>
        <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <br /><br />
        <button className="button" onClick={login}>Login</button>
        {message && <p>{message}</p>}
      </div>
    </main>
  );
}
