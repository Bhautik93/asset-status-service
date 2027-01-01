import type { RulesConfig } from './rules.config.js';

export type Status = 'OK' | 'WARNING' | 'CRITICAL';

export interface AssetInput {
  fuelPercent: number;
  lastServiceDate: Date;
  faultCodes: string[];
}

export interface Result {
  status: Status;
  reasons: string[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function evaluate(asset: AssetInput, rules: RulesConfig, now: Date): Result {
  const critical: string[] = [];
  const warning: string[] = [];

  if (asset.fuelPercent < rules.fuelCriticalBelow) {
    critical.push(`Fuel below ${rules.fuelCriticalBelow}%`);
  } else if (asset.fuelPercent < rules.fuelWarningBelow) {
    warning.push(`Fuel below ${rules.fuelWarningBelow}%`);
  }

  if (asset.faultCodes.length > 0) {
    critical.push(`Fault codes: ${asset.faultCodes.join(', ')}`);
  }

  const daysSinceService = Math.floor((now.getTime() - asset.lastServiceDate.getTime()) / DAY_MS);
  const daysOverdue = daysSinceService - rules.serviceIntervalDays;
  if (daysOverdue > rules.overdueGraceDays) {
    warning.push(`Service overdue by more than ${rules.overdueGraceDays} days`);
  }

  const status = critical.length > 0 ? 'CRITICAL' : warning.length > 0 ? 'WARNING' : 'OK';
  return { status, reasons: [...critical, ...warning] };
}