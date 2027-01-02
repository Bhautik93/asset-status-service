'use client';

import { isAxiosError } from 'axios';
import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import type { Asset } from '@/lib/types';

interface Props {
  asset?: Asset;
  onSaved: () => void;
  onCancel: () => void;
}

const field =
  'mt-1.5 w-full rounded-xl border border-[#ded8cb] bg-[#fbfaf7] px-3.5 py-2.5 text-sm text-[#253248] outline-none transition placeholder:text-[#a3a9b0] focus:border-[#b28d39] focus:ring-4 focus:ring-[#c7a14a]/15 disabled:bg-[#f0eee9]';

export default function AssetForm({ asset, onSaved, onCancel }: Props) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '').trim();
    setSaving(true);
    setError('');

    try {
      await api.post('/readings', {
        assetId: asset?.assetId ?? text('assetId'),
        type: text('type'),
        latitude: Number(text('latitude')),
        longitude: Number(text('longitude')),
        fuelPercent: Number(text('fuelPercent')),
        lastServiceDate: text('lastServiceDate'),
        faultCodes: text('faultCodes').split(',').map((code) => code.trim()).filter(Boolean),
      });
      onSaved();
    } catch (e) {
      setError(isAxiosError(e) && e.response?.data?.error ? e.response.data.error : 'Save failed. Please try again.');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#101b2c]/55 p-4 backdrop-blur-sm">
      <section
        aria-labelledby="asset-form-title"
        aria-modal="true"
        className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/70 bg-white shadow-[0_28px_90px_rgba(10,20,35,0.28)]"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#eee9df] px-5 py-5 sm:px-7">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9a7930]">
              Asset details
            </p>
            <h2 id="asset-form-title" className="mt-1 font-serif text-2xl font-semibold text-[#172235]">
              {asset ? 'Update asset' : 'Add an asset'}
            </h2>
            <p className="mt-1 text-sm text-[#77808c]">
              Enter the latest reading to recalculate operational status.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-lg border border-[#e5dfd2] px-3 py-2 text-xs font-medium text-[#566172] transition hover:bg-[#f7f5f0] disabled:opacity-50"
          >
            Close
          </button>
        </div>

        <form onSubmit={save} className="grid gap-x-5 gap-y-4 px-5 py-6 sm:grid-cols-2 sm:px-7">
          <label className="text-xs font-semibold text-[#4e5a6b]" htmlFor="asset-id">
            Asset ID
            <input
              id="asset-id"
              name="assetId"
              required
              maxLength={50}
              defaultValue={asset?.assetId}
              disabled={!!asset}
              placeholder="e.g. VEH-051"
              className={field}
            />
          </label>

          <label className="text-xs font-semibold text-[#4e5a6b]" htmlFor="asset-type">
            Asset type
            <select id="asset-type" name="type" defaultValue={asset?.type ?? 'vehicle'} className={field}>
              <option value="vehicle">Vehicle</option>
              <option value="generator">Generator</option>
              <option value="radio">Radio</option>
            </select>
          </label>

          <label className="text-xs font-semibold text-[#4e5a6b]" htmlFor="asset-latitude">
            Latitude
            <input
              id="asset-latitude"
              name="latitude"
              type="number"
              step="any"
              min={-90}
              max={90}
              required
              defaultValue={asset?.latitude}
              placeholder="e.g. 23.0225"
              className={field}
            />
          </label>

          <label className="text-xs font-semibold text-[#4e5a6b]" htmlFor="asset-longitude">
            Longitude
            <input
              id="asset-longitude"
              name="longitude"
              type="number"
              step="any"
              min={-180}
              max={180}
              required
              defaultValue={asset?.longitude}
              placeholder="e.g. 72.5714"
              className={field}
            />
          </label>

          <label className="text-xs font-semibold text-[#4e5a6b]" htmlFor="asset-fuel">
            Fuel level
            <div className="relative">
              <input
                id="asset-fuel"
                name="fuelPercent"
                type="number"
                step="any"
                min={0}
                max={100}
                required
                defaultValue={asset?.fuelPercent}
                placeholder="0–100"
                className={`${field} pr-10`}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#8a929c]">
                %
              </span>
            </div>
          </label>

          <label className="text-xs font-semibold text-[#4e5a6b]" htmlFor="asset-service-date">
            Last service date
            <input
              id="asset-service-date"
              name="lastServiceDate"
              type="date"
              required
              defaultValue={asset?.lastServiceDate}
              className={field}
            />
          </label>

          <label className="text-xs font-semibold text-[#4e5a6b] sm:col-span-2" htmlFor="asset-fault-codes">
            Fault codes
            <input
              id="asset-fault-codes"
              name="faultCodes"
              defaultValue={asset?.faultCodes.join(', ')}
              placeholder="Comma-separated, or leave blank"
              className={field}
            />
            <span className="mt-1.5 block font-normal text-[#8a929c]">
              Any reported fault code marks the asset Critical.
            </span>
          </label>

          {error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800 sm:col-span-2">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-[#eee9df] pt-4 sm:col-span-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="rounded-xl border border-[#ded8cb] px-5 py-2.5 text-sm font-semibold text-[#4e5a6b] transition hover:bg-[#f7f5f0] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#bd9741] px-5 py-2.5 text-sm font-semibold text-[#172235] transition hover:bg-[#d1ad5b] focus:outline-none focus:ring-4 focus:ring-[#c7a14a]/25 disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? 'Saving…' : asset ? 'Save changes' : 'Add asset'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
