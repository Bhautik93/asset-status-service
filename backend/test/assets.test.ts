import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/create-app.js';
import type { AssetRepository } from '../src/modules/assets/assets.repository.js';
import type { Role } from '../src/modules/auth/auth.middleware.js';

process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';

const repository: AssetRepository = {
  save: async (reading, result) => ({
    created: true,
    asset: { ...reading, ...result, updatedAt: new Date() },
  }),
  list: async () => ({ items: [], total: 0 }),
  find: async () => undefined,
  auditLog: async () => [],
};
const app = createApp(undefined, repository);
const cookie = (role: Role) =>
  `token=${jwt.sign({ email: 'a@example.com', role }, process.env.JWT_SECRET!)}`;
const reading = {
  assetId: 'VEH-001',
  type: 'vehicle',
  latitude: 23.02,
  longitude: 72.57,
  fuelPercent: 5,
  lastServiceDate: '2026-12-01',
  faultCodes: [],
};
const post = (role: Role, body: object) =>
  request(app).post('/readings').set('Cookie', cookie(role)).send(body);

describe('assets API', () => {
  it('lets an operator add a reading and sets the status', async () => {
    const res = await post('OPERATOR', reading);
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('CRITICAL');
  });

  it('blocks a viewer from writing and from the audit log', async () => {
    expect((await post('VIEWER', reading)).status).toBe(403);
    expect((await request(app).get('/audit').set('Cookie', cookie('VIEWER'))).status).toBe(403);
  });

  it('rejects invalid data', async () => {
    expect((await post('OPERATOR', { ...reading, fuelPercent: 120 })).status).toBe(400);
  });

  it('needs a login to list assets', async () => {
    expect((await request(app).get('/assets')).status).toBe(401);
  });
});
