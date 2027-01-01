import argon2 from 'argon2';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { jwtSecret, requireAuth } from './auth.middleware.js';
import type { AuthRepository } from './auth.repository.js';

const loginSchema = z.strictObject({
  email: z.email().max(200),
  password: z.string().min(1).max(200),
});

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: process.env.COOKIE_SECURE !== 'false',
});

export function authRoutes(repository: AuthRepository): Router {
  const router = Router();

  // Keyed by email: behind the Next.js proxy every request has the same IP.
  const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => String(req.body?.email ?? '').toLowerCase(),
  });

  router.post('/login', loginLimit, async (req, res) => {
    const body = loginSchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }
    const email = body.data.email.toLowerCase();
    const user = await repository.findUser(email);
    const valid = user ? await argon2.verify(user.password_hash, body.data.password) : false;
    await repository.logLogin(email, valid);
    if (!user || !valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    const session = { email: user.email, role: user.role };
    const token = jwt.sign(session, jwtSecret(), { expiresIn: '8h' });
    res.cookie('token', token, { ...cookieOptions(), maxAge: 8 * 60 * 60 * 1000 }).json(session);
  });

  router.post('/logout', (_req, res) => {
    res.clearCookie('token', cookieOptions()).status(204).end();
  });

  router.get('/me', requireAuth, (_req, res) => {
    res.json(res.locals.user);
  });

  return router;
}
