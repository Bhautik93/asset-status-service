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

const input = 'w-full rounded border p-2';

export default function AssetForm({ asset, onSaved, onCancel }: Props) {
  const [error, setError] = useState('');

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '').trim();
    try {
      await api.post('/readings', {
        assetId: asset?.assetId ?? text('assetId'),
        type: text('type'),
        latitude: Number(text('latitude')),
        longitude: Number(text('longitude')),
        fuelPercent: Number(text('fuelPercent')),
        lastServiceDate: text('lastServiceDate'),
        faultCodes: text('faultCodes').split(',').map((c) => c.trim()).filter(Boolean),
      });
      onSaved();
    } catch (e) {
      setError(isAxiosError(e) && e.response?.data?.error ? e.response.data.error : 'Save failed');
    }
  }

  return (
    <form onSubmit={save} className="mb-4 grid gap-3 rounded border p-4 sm:grid-cols-2">
      <label>Asset ID
        <input name="assetId" required maxLength={50} defaultValue={asset?.assetId} disabled={!!asset} className={input} />
      </label>
      <label>Type
        <select name="type" defaultValue={asset?.type ?? 'vehicle'} className={input}>
          <option>vehicle</option>
          <option>generator</option>
          <option>radio</option>
        </select>
      </label>
      <label>Latitude
        <input name="latitude" type="number" step="any" min={-90} max={90} required defaultValue={asset?.latitude} className={input} />
      </label>
      <label>Longitude
        <input name="longitude" type="number" step="any" min={-180} max={180} required defaultValue={asset?.longitude} className={input} />
      </label>
      <label>Fuel %
        <input name="fuelPercent" type="number" step="any" min={0} max={100} required defaultValue={asset?.fuelPercent} className={input} />
      </label>
      <label>Last service date
        <input name="lastServiceDate" type="date" required defaultValue={asset?.lastServiceDate} className={input} />
      </label>
      <label className="sm:col-span-2">Fault codes (comma separated)
        <input name="faultCodes" defaultValue={asset?.faultCodes.join(', ')} className={input} />
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <button className="rounded bg-blue-600 px-4 py-2 text-white">Save</button>
        <button type="button" onClick={onCancel} className="rounded border px-4 py-2">Cancel</button>
        {error && <p role="alert" className="self-center text-red-600">{error}</p>}
      </div>
    </form>
  );
}
