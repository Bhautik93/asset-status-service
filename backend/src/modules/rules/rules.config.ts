import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const rulesSchema = z.object({
  serviceIntervalDays: z.number().int().positive(),
  overdueGraceDays: z.number().int().nonnegative(),
  fuelWarningBelow: z.number().min(0).max(100),
  fuelCriticalBelow: z.number().min(0).max(100),
});

export type RulesConfig = z.infer<typeof rulesSchema>;

// Resolved from this file, so Vercel sees the dependency and bundles the JSON.
const defaultPath = fileURLToPath(new URL('../../../config/rules.json', import.meta.url));

export function loadRules(path = process.env.RULES_PATH ?? defaultPath): RulesConfig {
  return rulesSchema.parse(JSON.parse(readFileSync(path, 'utf8')));
}