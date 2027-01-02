'use client';
import { isAxiosError } from 'axios';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import AssetForm from '@/components/AssetForm';
import { api } from '@/lib/api';
import type { Asset, Status, User } from '@/lib/types';

const STATUSES: Status[] = ['CRITICAL', 'WARNING', 'OK'];
const COLORS: Record<Status, string> = {
  CRITICAL: 'text-red-600',
  WARNING: 'text-amber-600',
  OK: 'text-green-600',
};
const PAGE_SIZE = 20;

interface Data {
  items: Asset[];
  total: number;
  counts: number[];
}

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User>();
  const [data, setData] = useState<Data>();
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<Asset | 'new'>();
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const list = (params: object) =>
      api.get<{ items: Asset[]; total: number }>('/assets', { params, signal });

    Promise.all([
      api.get<User>('/auth/me', { signal }),
      list({ status: status || undefined, type: type || undefined, page, pageSize: PAGE_SIZE }),
      ...STATUSES.map((s) => list({ status: s, pageSize: 1 })),
    ])
      .then(([me, assets, ...totals]) => {
        const counts = totals.map((t) => (t as { data: { total: number } }).data.total);
        setUser(me.data as User);
        setData({ ...(assets as { data: Omit<Data, 'counts'> }).data, counts });
        setError('');
      })
      .catch((e) => {
        if (signal.aborted) return;
        if (isAxiosError(e) && e.response?.status === 401) router.replace('/login');
        else setError('Could not load assets');
      });
    return () => controller.abort();
  }, [status, type, page, version, router]);

  async function logout() {
    await api.post('/auth/logout');
    router.replace('/login');
  }

  if (!user || !data) return <main className="p-8">{error || 'Loading...'}</main>;

  const operator = user.role === 'OPERATOR';
  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));

  return (
    <main className="mx-auto max-w-5xl p-4">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Asset Status</h1>
        <div className="flex items-center gap-3 text-sm">
          <span>{user.email} ({user.role})</span>
          <button onClick={logout} className="rounded border px-3 py-1">Logout</button>
        </div>
      </header>

      <div className="mb-4 grid grid-cols-3 gap-2">
        {STATUSES.map((s, i) => (
          <button
            key={s}
            onClick={() => { setStatus(status === s ? '' : s); setPage(1); }}
            className={`rounded border p-3 text-left ${status === s ? 'border-2 border-blue-600' : ''}`}
          >
            <div className={`text-sm font-medium ${COLORS[s]}`}>{s}</div>
            <div className="text-2xl">{data.counts[i]}</div>
          </button>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded border p-2">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="rounded border p-2">
          <option value="">All types</option>
          <option>vehicle</option>
          <option>generator</option>
          <option>radio</option>
        </select>
        {operator && (
          <button onClick={() => setEditing('new')} className="rounded bg-blue-600 px-4 py-2 text-white">
            Add asset
          </button>
        )}
      </div>

      {error && <p role="alert" className="mb-2 text-red-600">{error}</p>}
      {editing && (
        <AssetForm
          key={editing === 'new' ? 'new' : editing.assetId}
          asset={editing === 'new' ? undefined : editing}
          onCancel={() => setEditing(undefined)}
          onSaved={() => { setEditing(undefined); setVersion((v) => v + 1); }}
        />
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              {['Asset', 'Type', 'Status', 'Reasons', 'Fuel', 'Last service', ''].map((h) => (
                <th key={h} className="p-2">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((a) => (
              <tr key={a.assetId} className="border-b">
                <td className="p-2 font-medium">{a.assetId}</td>
                <td className="p-2">{a.type}</td>
                <td className={`p-2 font-semibold ${COLORS[a.status]}`}>{a.status}</td>
                <td className="p-2">{a.reasons.join('; ') || '-'}</td>
                <td className="p-2">{a.fuelPercent}%</td>
                <td className="p-2 whitespace-nowrap">{a.lastServiceDate}</td>
                <td className="p-2">
                  {operator && <button onClick={() => setEditing(a)} className="underline">Edit</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.items.length === 0 && <p className="p-4">No assets found.</p>}
      </div>

      <footer className="mt-3 flex items-center gap-3 text-sm">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button>
        <span>Page {page} of {pages}</span>
        <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button>
      </footer>
    </main>
  );
}
