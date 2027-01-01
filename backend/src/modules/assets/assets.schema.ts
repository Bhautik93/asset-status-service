import { z } from 'zod';

export const readingSchema = z.strictObject({
  assetId: z.string().trim().min(1).max(50),
  type: z.enum(['vehicle', 'generator', 'radio']),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  fuelPercent: z.number().min(0).max(100),
  lastServiceDate: z.iso
    .date()
    .refine((d) => d <= new Date().toISOString().slice(0, 10), 'Date cannot be in the future'),
  faultCodes: z.array(z.string().trim().min(1).max(20)).max(50),
});

export const listSchema = z.object({
  status: z.enum(['OK', 'WARNING', 'CRITICAL']).optional(),
  type: z.enum(['vehicle', 'generator', 'radio']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type Reading = z.infer<typeof readingSchema>;
export type ListQuery = z.infer<typeof listSchema>;
