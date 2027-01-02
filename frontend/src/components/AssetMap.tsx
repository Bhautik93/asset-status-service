'use client';

import { geoEqualEarth, geoGraticule10, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { FeatureCollection, Geometry } from 'geojson';
import { useState } from 'react';
import worldAtlas from 'world-atlas/countries-110m.json';
import type { Asset, Status } from '@/lib/types';

const WIDTH = 1200;
const HEIGHT = 560;
const topology = worldAtlas;
const countries = feature(topology, topology.objects.countries) as FeatureCollection<Geometry>;
const projection = geoEqualEarth().fitExtent(
  [[20, 18], [WIDTH - 20, HEIGHT - 18]],
  countries,
);
const path = geoPath(projection);
const graticulePath = path(geoGraticule10()) ?? '';

const STATUS_COLORS: Record<Status, { fill: string; ring: string; label: string }> = {
  CRITICAL: { fill: '#be3434', ring: '#f3d5d2', label: 'Critical' },
  WARNING: { fill: '#c28718', ring: '#f3e5c4', label: 'Warning' },
  OK: { fill: '#26805c', ring: '#d2eadc', label: 'Operational' },
};
const STATUS_ORDER: Status[] = ['CRITICAL', 'WARNING', 'OK'];

interface Props {
  assets: Asset[];
  operator: boolean;
  onEdit: (asset: Asset) => void;
}

export default function AssetMap({ assets, operator, onEdit }: Props) {
  const [selectedAssetId, setSelectedAssetId] = useState<string>();
  const selectedAsset = assets.find((asset) => asset.assetId === selectedAssetId);

  return (
    <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(245px,0.75fr)]">
      <section aria-label="Asset locations map" className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#27364a]">Global asset locations</h3>
            <p className="mt-0.5 text-xs text-[#7a8390]">
              {assets.length === 0
                ? 'No assets on this page'
                : `${assets.length} asset${assets.length === 1 ? '' : 's'} on this page`}
            </p>
          </div>
          <span className="rounded-full border border-[#d9d2c5] bg-[#fbfaf7] px-3 py-1 text-[11px] font-medium text-[#697382]">
            Local map data
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#d6e0df] bg-[#eaf1f1]">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            role="img"
            aria-labelledby="asset-map-title asset-map-description"
            className="block h-auto min-w-[620px] w-full"
          >
            <title id="asset-map-title">Map of asset locations</title>
            <desc id="asset-map-description">
              World map with asset locations shown as markers colored by operational status.
            </desc>
            <rect width={WIDTH} height={HEIGHT} fill="#eaf1f1" />
            <path d={graticulePath} fill="none" stroke="#d1dfdf" strokeWidth="1" />
            {countries.features.map((country, index) => (
              <path
                key={country.id ?? index}
                d={path(country) ?? ''}
                fill="#f7f4ec"
                stroke="#c5d2d0"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
            ))}
            {assets.map((asset) => {
              const point = projection([asset.longitude, asset.latitude]);
              if (!point) return null;
              const [x, y] = point;
              const colors = STATUS_COLORS[asset.status];
              const isSelected = asset.assetId === selectedAssetId;

              return (
                <g
                  key={asset.assetId}
                  role="button"
                  tabIndex={0}
                  aria-label={`${asset.assetId}, ${colors.label}, ${asset.type}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedAssetId(asset.assetId)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedAssetId(asset.assetId);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  <title>{`${asset.assetId} · ${colors.label}`}</title>
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 15 : 12}
                    fill={colors.ring}
                    opacity={isSelected ? 0.95 : 0.78}
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 7 : 5.5}
                    fill={colors.fill}
                    stroke="white"
                    strokeWidth="2"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={18}
                    fill="transparent"
                    className="focus-visible:stroke-[#172235] focus-visible:stroke-2"
                  />
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2" aria-label="Map status legend">
          {STATUS_ORDER.map((status) => (
            <span key={status} className="inline-flex items-center gap-2 text-xs text-[#596577]">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[status].fill }} />
              {STATUS_COLORS[status].label}
            </span>
          ))}
        </div>
      </section>

      <aside className="rounded-2xl border border-[#e6e0d5] bg-[#fbfaf7] p-4 sm:p-5">
        {selectedAsset ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9a7930]">
                  Selected asset
                </p>
                <h3 className="mt-1 break-all text-lg font-semibold text-[#172235]">
                  {selectedAsset.assetId}
                </h3>
              </div>
              <span
                className="mt-1 size-3 shrink-0 rounded-full"
                style={{ backgroundColor: STATUS_COLORS[selectedAsset.status].fill }}
                aria-label={STATUS_COLORS[selectedAsset.status].label}
              />
            </div>

            <p className="mt-2 text-xs capitalize text-[#6f7885]">{selectedAsset.type}</p>

            <dl className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4 border-t border-[#e8e2d7] pt-4">
              <div>
                <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8a929c]">
                  Status
                </dt>
                <dd className="mt-1 text-sm font-semibold" style={{ color: STATUS_COLORS[selectedAsset.status].fill }}>
                  {STATUS_COLORS[selectedAsset.status].label}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8a929c]">
                  Fuel
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#354258]">{selectedAsset.fuelPercent}%</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8a929c]">
                  Coordinates
                </dt>
                <dd className="mt-1 text-sm tabular-nums text-[#354258]">
                  {selectedAsset.latitude.toFixed(4)}, {selectedAsset.longitude.toFixed(4)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8a929c]">
                  Last service
                </dt>
                <dd className="mt-1 text-sm text-[#354258]">{selectedAsset.lastServiceDate}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8a929c]">
                  Condition notes
                </dt>
                <dd className="mt-1 text-sm leading-5 text-[#596577]">
                  {selectedAsset.reasons.length > 0
                    ? selectedAsset.reasons.join('; ')
                    : 'No active alerts'}
                </dd>
              </div>
            </dl>

            {operator && (
              <button
                onClick={() => onEdit(selectedAsset)}
                className="mt-5 w-full rounded-xl bg-[#bd9741] px-4 py-2.5 text-sm font-semibold text-[#172235] transition hover:bg-[#d1ad5b] focus:outline-none focus:ring-4 focus:ring-[#c7a14a]/25"
              >
                Edit asset
              </button>
            )}
          </>
        ) : (
          <div className="flex min-h-56 flex-col justify-center">
            <div className="flex size-10 items-center justify-center rounded-xl bg-[#eee9df] text-[#8d7848]">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
                <path d="M12 21s7-5.2 7-12a7 7 0 1 0-14 0c0 6.8 7 12 7 12Z" stroke="currentColor" strokeWidth="1.6" />
                <circle cx="12" cy="9" r="2.4" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            </div>
            <h3 className="mt-4 font-semibold text-[#27364a]">Select a map marker</h3>
            <p className="mt-1 text-sm leading-5 text-[#7a8390]">
              Choose an asset to see its status, coordinates, and maintenance details.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
