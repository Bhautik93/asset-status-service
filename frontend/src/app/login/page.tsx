'use client';
import { isAxiosError } from 'axios';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await api.post('/auth/login', {
        email: form.get('email'),
        password: form.get('password'),
      });
      router.replace('/');
    } catch (e) {
      setError(isAxiosError(e) && e.response?.data?.error ? e.response.data.error : 'Login failed');
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="mb-6 text-xl font-semibold">Asset Status Service</h1>
      <form onSubmit={login} className="flex flex-col gap-3">
        <input name="email" type="email" required placeholder="Email" className="rounded border p-2" />
        <input name="password" type="password" required placeholder="Password" className="rounded border p-2" />
        <button disabled={busy} className="rounded bg-blue-600 p-2 text-white disabled:opacity-50">
          {busy ? 'Signing in...' : 'Sign in'}
        </button>
        {error && <p role="alert" className="text-red-600">{error}</p>}
      </form>
    </main>
  );
}
