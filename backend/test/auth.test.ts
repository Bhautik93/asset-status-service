import argon2 from 'argon2';
import cookieParser from 'cookie-parser';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/create-app.js';
import { requireAuth, requireRole, type Role } from '../src/modules/auth/auth.middleware.js';
import type { AuthRepository } from '../src/modules/auth/auth.repository.js';

process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';

let repository: AuthRepository;
beforeAll(async () => {
  const password_hash = await argon2.hash('correct-password');
  repository = {
    findUser: async (email) =>
      email === 'viewer@example.com' ? { email, password_hash, role: 'VIEWER' } : undefined,
    logLogin: async () => {},
  };
});

const cookieFor = (role: Role) =>
  `token=${jwt.sign({ email: 'a@example.com', role }, process.env.JWT_SECRET!)}`;

describe('auth', () => {
  it('logs in, sets an httpOnly cookie and returns the user on /me', async () => {
    const agent = request.agent(createApp(repository));
    process.env.COOKIE_SECURE = 'false';
    const login = await agent
      .post('/auth/login')
      .send({ email: 'viewer@example.com', password: 'correct-password' });
    expect(login.status).toBe(200);
    expect(login.headers['set-cookie']?.[0]).toContain('HttpOnly');
    expect((await agent.get('/auth/me')).body.role).toBe('VIEWER');
  });

  it('rejects a wrong password', async () => {
    const res = await request(createApp(repository))
      .post('/auth/login')
      .send({ email: 'viewer@example.com', password: 'wrong' });
    expect(res.status).toBe(401);
  });

  it('gives 401 without a login, 403 to a viewer and 201 to an operator', async () => {
    const app = express().use(cookieParser());
    app.post('/write', requireAuth, requireRole('OPERATOR'), (_req, res) => {
      res.status(201).end();
    });
    expect((await request(app).post('/write')).status).toBe(401);
    expect((await request(app).post('/write').set('Cookie', cookieFor('VIEWER'))).status).toBe(403);
    expect((await request(app).post('/write').set('Cookie', cookieFor('OPERATOR'))).status).toBe(201);
  });
});
