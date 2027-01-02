import type { RulesConfig } from '../modules/rules/rules.config.js';
import { evaluate, type Result } from '../modules/rules/rules.engine.js';
import type { Reading } from '../modules/assets/assets.schema.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const ASSET_COUNT = 50;
const TYPES = ['vehicle', 'generator', 'radio'] as const;

export interface SyntheticAsset {
  reading: Reading;
  result: Result;
}

export function createSyntheticAssets(now: Date, rules: RulesConfig): SyntheticAsset[] {
  return Array.from({ length: ASSET_COUNT }, (_, index) => {
    const category = index % 5;
    const type = TYPES[index % TYPES.length]!;
    const serviceAge =
      category === 3 ? rules.serviceIntervalDays + rules.overdueGraceDays + 1 : 30;
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const lastServiceDate = new Date(today - serviceAge * DAY_MS).toISOString().slice(0, 10);
    const reading: Reading = {
      assetId: `SYN-${type.slice(0, 3).toUpperCase()}-${String(index + 1).padStart(3, '0')}`,
      type,
      latitude: ((index * 17) % 160) - 80,
      longitude: ((index * 31) % 340) - 170,
      fuelPercent: category === 0 ? 5 : category === 1 ? 20 : 60,
      lastServiceDate,
      faultCodes: category === 2 ? [`SYNTH-${String(index + 1).padStart(3, '0')}`] : [],
    };

    return {
      reading,
      result: evaluate(
        { ...reading, lastServiceDate: new Date(`${lastServiceDate}T00:00:00.000Z`) },
        rules,
        now,
      ),
    };
  });
}
