'use client';

import { isAxiosError } from 'axios';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import AssetMap from '@/components/AssetMap';
import AssetForm from '@/components/AssetForm';
import { api } from '@/lib/api';
import type { Asset, AssetType, Status, User } from '@/lib/types';

const STATUSES: Status[] = ['CRITICAL', 'WARNING', 'OK'];
const PAGE_SIZE = 20;

const STATUS_STYLES: Record<Status, { badge: string; dot: string; value: string }> = {
  CRITICAL: {
    badge: 'border-rose-200 bg-rose-50 text-rose-800',
    dot: 'bg-rose-600',
    value: 'text-rose-700',
  },
  WARNING: {
    badge: 'border-amber-200 bg-amber-50 text-amber-900',
    dot: 'bg-amber-500',
    value: 'text-amber-700',
  },
  OK: {
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    dot: 'bg-emerald-600',
    value: 'text-emerald-700',
  },
};

interface AssetList {
  items: Asset[];
  total: number;
}

interface DashboardData extends AssetList {
  counts: Record<Status, number>;
}

function isStatus(value: string): value is Status {
  return value === 'CRITICAL' || value === 'WARNING' || value === 'OK';
}

function isAssetType(value: string): value is AssetType {
  return value === 'vehicle' || value === 'generator' || value === 'radio';
}

function StatusBadge({ status }: { status: Status }) {
  const styles = STATUS_STYLES[status];

  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles.badge}`}>
      <span className={`size-1.5 rounded-full ${styles.dot}`} />
      {status}
    </span>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User>();
  const [data, setData] = useState<DashboardData>();
  const [status, setStatus] = useState<Status | ''>('');
  const [type, setType] = useState<AssetType | ''>('');
  const [view, setView] = useState<'list' | 'map'>('list');
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<Asset | 'new'>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const list = (params: {
      status?: Status;
      type?: AssetType;
      page?: number;
      pageSize: number;
    }) => api.get<AssetList>('/assets', { params, signal });

    async function load() {
      setLoading(true);
      try {
        const [me, assets, critical, warning, ok] = await Promise.all([
          api.get<User>('/auth/me', { signal }),
          list({
            status: status || undefined,
            type: type || undefined,
            page,
            pageSize: PAGE_SIZE,
          }),
          list({ status: 'CRITICAL', pageSize: 1 }),
          list({ status: 'WARNING', pageSize: 1 }),
          list({ status: 'OK', pageSize: 1 }),
        ]);

        setUser(me.data);
        setData({
          ...assets.data,
          counts: {
            CRITICAL: critical.data.total,
            WARNING: warning.data.total,
            OK: ok.data.total,
          },
        });
        setError('');
      } catch (e) {
        if (signal.aborted) return;
        if (isAxiosError(e) && e.response?.status === 401) router.replace('/login');
        else setError('We could not load the asset overview. Please try again.');
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [status, type, page, version, router]);

  async function logout() {
    try {
      await api.post('/auth/logout');
      router.replace('/login');
    } catch {
      setError('Sign out failed. Please try again.');
    }
  }

  if (!user || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f1e9] p-6">
        <div className="w-full max-w-md rounded-3xl border border-[#e5dfd2] bg-white p-8 text-center shadow-[0_20px_60px_rgba(16,27,44,0.08)]">
          <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-2xl bg-[#101b2c] text-lg font-bold text-[#e1c477]">
            P
          </div>
          <h1 className="font-serif text-2xl font-semibold text-[#172235]">Asset operations</h1>
          <p className="mt-2 text-sm text-[#6e7784]">
            {error || 'Connecting to your operations workspace…'}
          </p>
          {error && (
            <button
              onClick={() => setVersion((current) => current + 1)}
              className="mt-5 rounded-xl bg-[#101b2c] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#24344c]"
            >
              Try again
            </button>
          )}
        </div>
      </main>
    );
  }

  const operator = user.role === 'OPERATOR';
  const totalAssets = Object.values(data.counts).reduce((total, count) => total + count, 0);
  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  const firstItem = data.total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastItem = Math.min(page * PAGE_SIZE, data.total);

  const summaryCards: Array<{
    label: string;
    value: number;
    status: Status | '';
    detail: string;
    accent: string;
  }> = [
    {
      label: 'Total assets',
      value: totalAssets,
      status: '',
      detail: 'Across all asset types',
      accent: 'bg-[#eae5da] text-[#27364a]',
    },
    {
      label: 'Critical',
      value: data.counts.CRITICAL,
      status: 'CRITICAL',
      detail: 'Needs immediate attention',
      accent: 'bg-rose-50 text-rose-700',
    },
    {
      label: 'Warning',
      value: data.counts.WARNING,
      status: 'WARNING',
      detail: 'Requires a follow-up',
      accent: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Operational',
      value: data.counts.OK,
      status: 'OK',
      detail: 'Currently in good standing',
      accent: 'bg-emerald-50 text-emerald-700',
    },
  ];

  return (
    <div className="min-h-screen bg-[#f4f1e9]">
      <header className="border-b border-white/10 bg-[#101b2c] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#d6b35f]/40 bg-[#d6b35f]/10 font-serif text-xl font-bold text-[#e1c477]">
              P
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-wide">Panthera Operations</p>
              <p className="text-xs text-slate-400">Asset intelligence</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="max-w-52 truncate text-sm font-medium text-slate-100">{user.email}</p>
              <p className="mt-0.5 text-[11px] uppercase tracking-[0.16em] text-slate-400">
                {user.role}
              </p>
            </div>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 sm:hidden">
              {user.role}
            </span>
            <button
              onClick={logout}
              className="rounded-xl border border-white/20 px-3.5 py-2 text-sm font-medium text-slate-100 transition hover:border-[#d6b35f] hover:bg-white/5"
            >
              Sign out
            </button>
          </div>
        </div>
        <div className="h-0.5 bg-gradient-to-r from-transparent via-[#c7a14a] to-transparent opacity-80" />
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <section className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9a7930]">
              Operations / Overview
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#172235] sm:text-4xl">
              Asset command center
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#687281] sm:text-base">
              Monitor fleet health, review alerts, and keep every asset ready for service.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d9d2c5] bg-white/70 px-3.5 py-2 text-xs font-medium text-[#475366]">
            <span className="size-2 rounded-full bg-[#c7a14a]" />
            Asset overview
          </div>
        </section>

        {error && (
          <div role="alert" className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <span>{error}</span>
            <button onClick={() => setVersion((current) => current + 1)} className="shrink-0 font-semibold underline underline-offset-2">
              Retry
            </button>
          </div>
        )}

        <section aria-label="Asset status summary" className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {summaryCards.map((card) => (
            <button
              key={card.label}
              aria-pressed={status === card.status}
              onClick={() => {
                setStatus(card.status);
                setPage(1);
              }}
              className={`group rounded-2xl border bg-white p-4 text-left shadow-[0_8px_24px_rgba(16,27,44,0.035)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(16,27,44,0.08)] sm:p-5 ${
                status === card.status
                  ? 'border-[#c7a14a] ring-2 ring-[#c7a14a]/20'
                  : 'border-[#e5dfd2]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#727b87] sm:text-sm">
                  {card.label}
                </span>
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${card.accent}`}>
                  {card.status === 'CRITICAL' ? '!' : card.status === 'WARNING' ? 'i' : card.status === 'OK' ? '+' : '#'}
                </span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-[#172235] sm:text-4xl">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-[#7a8390] sm:text-sm">{card.detail}</p>
            </button>
          ))}
        </section>

        <section className="overflow-hidden rounded-3xl border border-[#e2dccf] bg-white shadow-[0_18px_50px_rgba(16,27,44,0.055)]">
          <div className="flex flex-col gap-4 border-b border-[#eee9df] px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="font-serif text-xl font-semibold text-[#172235] sm:text-2xl">
                  Asset inventory
                </h2>
                <span className="rounded-full bg-[#f2efe8] px-2.5 py-1 text-xs font-semibold text-[#5c6673]">
                  {data.total}
                </span>
              </div>
              <p className="mt-1 text-sm text-[#7a8390]">
                Review readings, condition, and maintenance details.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div role="group" aria-label="Asset view" className="inline-flex min-h-11 items-center rounded-xl bg-[#f2efe8] p-1">
                <button
                  type="button"
                  aria-pressed={view === 'list'}
                  onClick={() => setView('list')}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    view === 'list'
                      ? 'bg-white text-[#26354a] shadow-sm'
                      : 'text-[#737d89] hover:text-[#26354a]'
                  }`}
                >
                  List
                </button>
                <button
                  type="button"
                  aria-pressed={view === 'map'}
                  onClick={() => setView('map')}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    view === 'map'
                      ? 'bg-white text-[#26354a] shadow-sm'
                      : 'text-[#737d89] hover:text-[#26354a]'
                  }`}
                >
                  Map
                </button>
              </div>
              <label className="sr-only" htmlFor="status-filter">Filter by status</label>
              <select
                id="status-filter"
                value={status}
                onChange={(event) => {
                  const value = event.target.value;
                  setStatus(isStatus(value) ? value : '');
                  setPage(1);
                }}
                className="min-h-11 rounded-xl border border-[#ded8cb] bg-[#fbfaf7] px-3.5 text-sm text-[#27364a] outline-none transition focus:border-[#b28d39] focus:ring-4 focus:ring-[#c7a14a]/15"
              >
                <option value="">All statuses</option>
                {STATUSES.map((currentStatus) => (
                  <option key={currentStatus} value={currentStatus}>{currentStatus}</option>
                ))}
              </select>
              <label className="sr-only" htmlFor="type-filter">Filter by asset type</label>
              <select
                id="type-filter"
                value={type}
                onChange={(event) => {
                  const value = event.target.value;
                  setType(isAssetType(value) ? value : '');
                  setPage(1);
                }}
                className="min-h-11 rounded-xl border border-[#ded8cb] bg-[#fbfaf7] px-3.5 text-sm capitalize text-[#27364a] outline-none transition focus:border-[#b28d39] focus:ring-4 focus:ring-[#c7a14a]/15"
              >
                <option value="">All asset types</option>
                <option value="vehicle">Vehicle</option>
                <option value="generator">Generator</option>
                <option value="radio">Radio</option>
              </select>
              {operator && (
                <button
                  onClick={() => setEditing('new')}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#bd9741] px-4 text-sm font-semibold text-[#172235] shadow-sm transition hover:bg-[#d1ad5b] focus:outline-none focus:ring-4 focus:ring-[#c7a14a]/25"
                >
                  <span aria-hidden="true" className="text-lg leading-none">+</span>
                  Add asset
                </button>
              )}
            </div>
          </div>

          {view === 'list' ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-[#fbfaf7] text-[11px] font-semibold uppercase tracking-[0.13em] text-[#77808c]">
                    <tr>
                      <th scope="col" className="px-5 py-3.5">Asset</th>
                      <th scope="col" className="px-4 py-3.5">Type</th>
                      <th scope="col" className="px-4 py-3.5">Status</th>
                      <th scope="col" className="px-4 py-3.5">Fuel</th>
                      <th scope="col" className="px-4 py-3.5">Last service</th>
                      <th scope="col" className="px-4 py-3.5">Condition notes</th>
                      {operator && <th scope="col" className="px-5 py-3.5 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0ece4]">
                    {data.items.map((asset) => {
                      const fuelTone =
                        asset.fuelPercent < 10
                          ? 'bg-rose-600'
                          : asset.fuelPercent < 25
                            ? 'bg-amber-500'
                            : 'bg-emerald-600';

                      return (
                        <tr key={asset.assetId} className="transition hover:bg-[#fcfbf8]">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-[#243147]">{asset.assetId}</p>
                            <p className="mt-1 text-xs tabular-nums text-[#818995]">
                              {asset.latitude.toFixed(3)}, {asset.longitude.toFixed(3)}
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <span className="rounded-lg bg-[#f3f0e9] px-2.5 py-1.5 text-xs font-medium capitalize text-[#485467]">
                              {asset.type}
                            </span>
                          </td>
                          <td className="px-4 py-4"><StatusBadge status={asset.status} /></td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2.5">
                              <div
                                className="h-1.5 w-16 overflow-hidden rounded-full bg-[#eeeae2]"
                                role="progressbar"
                                aria-label={`Fuel level ${asset.fuelPercent}%`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={asset.fuelPercent}
                              >
                                <div className={`h-full rounded-full ${fuelTone}`} style={{ width: `${asset.fuelPercent}%` }} />
                              </div>
                              <span className="min-w-9 text-xs font-medium tabular-nums text-[#566172]">
                                {asset.fuelPercent}%
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm tabular-nums text-[#566172]">
                            {asset.lastServiceDate}
                          </td>
                          <td className="max-w-56 px-4 py-4 text-xs leading-5 text-[#687281]">
                            {asset.reasons.length > 0 ? asset.reasons.join('; ') : 'No active alerts'}
                          </td>
                          {operator && (
                            <td className="px-5 py-4 text-right">
                              <button
                                onClick={() => setEditing(asset)}
                                className="rounded-lg border border-[#ded8cb] px-3 py-1.5 text-xs font-semibold text-[#455166] transition hover:border-[#c7a14a] hover:bg-[#fbf8ef] hover:text-[#172235]"
                              >
                                Edit
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {data.items.length === 0 && (
                <div className="px-6 py-16 text-center">
                  <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#f3f0e9] text-xl text-[#8d7848]">
                    —
                  </div>
                  <h3 className="mt-4 font-semibold text-[#27364a]">No assets match these filters</h3>
                  <p className="mt-1 text-sm text-[#7a8390]">Try another status or asset type.</p>
                </div>
              )}
            </>
          ) : (
            <AssetMap
              assets={data.items}
              operator={operator}
              onEdit={(asset) => setEditing(asset)}
            />
          )}

          <footer className="flex flex-col gap-3 border-t border-[#eee9df] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-xs text-[#7a8390] sm:text-sm">
              Showing <span className="font-semibold text-[#3d495b]">{firstItem}–{lastItem}</span> of{' '}
              <span className="font-semibold text-[#3d495b]">{data.total}</span> assets
              {loading && <span className="ml-2 text-[#9a7930]">Updating…</span>}
            </p>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-[#ded8cb] px-3.5 py-2 text-xs font-medium text-[#4d5869] transition hover:bg-[#f8f6f1] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span className="min-w-20 text-center text-xs font-medium tabular-nums text-[#687281]">
                Page {page} of {pages}
              </span>
              <button
                disabled={page >= pages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-[#ded8cb] px-3.5 py-2 text-xs font-medium text-[#4d5869] transition hover:bg-[#f8f6f1] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </footer>
        </section>
      </main>

      {editing && (
        <AssetForm
          key={editing === 'new' ? 'new' : editing.assetId}
          asset={editing === 'new' ? undefined : editing}
          onCancel={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            setVersion((current) => current + 1);
          }}
        />
      )}
    </div>
  );
}
