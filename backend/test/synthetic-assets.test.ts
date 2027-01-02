import { describe, expect, it } from 'vitest';
import { loadRules } from '../src/modules/rules/rules.config.js';
import { createSyntheticAssets } from '../src/db/synthetic-assets.js';

describe('synthetic asset seed data', () => {
  const assets = createSyntheticAssets(new Date('2027-01-02T12:00:00Z'), loadRules());

  it('creates 50 unique, valid synthetic asset readings', () => {
    expect(assets).toHaveLength(50);
    expect(new Set(assets.map(({ reading }) => reading.assetId)).size).toBe(50);
    for (const { reading } of assets) {
      expect(['vehicle', 'generator', 'radio']).toContain(reading.type);
      expect(reading.latitude).toBeGreaterThanOrEqual(-90);
      expect(reading.latitude).toBeLessThanOrEqual(90);
      expect(reading.longitude).toBeGreaterThanOrEqual(-180);
      expect(reading.longitude).toBeLessThanOrEqual(180);
    }
  });

  it('includes examples of every evaluated status', () => {
    expect(new Set(assets.map(({ result }) => result.status))).toEqual(
      new Set(['OK', 'WARNING', 'CRITICAL']),
    );
  });
});
