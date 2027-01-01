import { readFileSync } from 'node:fs';
import { z } from 'zod';

const rulesSchema = z.object({
  serviceIntervalDays: z.number().int().positive(),
  overdueGraceDays: z.number().int().nonnegative(),
  fuelWarningBelow: z.number().min(0).max(100),
  fuelCriticalBelow: z.number().min(0).max(100),
});

export type RulesConfig = z.infer<typeof rulesSchema>;

export function loadRules(path = process.env.RULES_PATH ?? 'config/rules.json'): RulesConfig {
  return rulesSchema.parse(JSON.parse(readFileSync(path, 'utf8')));
}