import { Router } from 'express';
import { requireAuth, requireRole, type SessionUser } from '../auth/auth.middleware.js';
import type { RulesConfig } from '../rules/rules.config.js';
import { evaluate } from '../rules/rules.engine.js';
import type { AssetRepository } from './assets.repository.js';
import { listSchema, readingSchema } from './assets.schema.js';

export function assetRoutes(repository: AssetRepository, rules: RulesConfig): Router {
  const router = Router();

  router.post('/readings', requireAuth, requireRole('OPERATOR'), async (req, res) => {
    const body = readingSchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: 'Invalid reading', details: body.error.issues });
      return;
    }
    const reading = body.data;
    const result = evaluate(
      { ...reading, lastServiceDate: new Date(reading.lastServiceDate) },
      rules,
      new Date(),
    );
    const user = res.locals.user as SessionUser;
    const { created, asset } = await repository.save(reading, result, user.email);
    res.status(created ? 201 : 200).json(asset);
  });

  router.get('/assets', requireAuth, async (req, res) => {
    const query = listSchema.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ error: 'Invalid filter' });
      return;
    }
    res.json(await repository.list(query.data));
  });

  router.get('/assets/:assetId', requireAuth, async (req, res) => {
    const asset = await repository.find(String(req.params.assetId));
    if (!asset) {
      res.status(404).json({ error: 'Asset not found' });
      return;
    }
    res.json(asset);
  });

  router.get('/audit', requireAuth, requireRole('OPERATOR'), async (_req, res) => {
    res.json(await repository.auditLog());
  });

  return router;
}
