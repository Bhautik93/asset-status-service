import { describe, expect, it } from 'vitest';
import { loadRules } from '../src/modules/rules/rules.config.js';
import { evaluate } from '../src/modules/rules/rules.engine.js';

const rules = loadRules();
const now = new Date('2026-12-31T00:00:00Z');
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
const healthy = { fuelPercent: 80, lastServiceDate: daysAgo(10), faultCodes: [] as string[] };

describe('rules engine', () => {
  it.each([
    [25, 'OK'],
    [24, 'WARNING'],
    [10, 'WARNING'],
    [9, 'CRITICAL'],
  ])('fuel %i%% gives %s', (fuelPercent, status) => {
    expect(evaluate({ ...healthy, fuelPercent }, rules, now).status).toBe(status);
  });

  it.each([
    [270, 'OK'],
    [271, 'WARNING'],
  ])('serviced %i days ago gives %s', (days, status) => {
    expect(evaluate({ ...healthy, lastServiceDate: daysAgo(days) }, rules, now).status).toBe(status);
  });

  it('is CRITICAL for any fault code and keeps every reason', () => {
    const result = evaluate({ ...healthy, fuelPercent: 20, faultCodes: ['E101'] }, rules, now);
    expect(result.status).toBe('CRITICAL');
    expect(result.reasons).toHaveLength(2);
  });
});