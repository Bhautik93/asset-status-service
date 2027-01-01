import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';

export type Role = 'VIEWER' | 'OPERATOR';
export interface SessionUser {
  email: string;
  role: Role;
}

export function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
  return secret;
}

export const requireAuth: RequestHandler = (req, res, next) => {
  try {
    const payload = jwt.verify(req.cookies.token, jwtSecret(), { algorithms: ['HS256'] }) as SessionUser;
    res.locals.user = { email: payload.email, role: payload.role } satisfies SessionUser;
    next();
  } catch {
    res.status(401).json({ error: 'Login required' });
  }
};

export const requireRole =
  (role: Role): RequestHandler =>
  (_req, res, next) => {
    if ((res.locals.user as SessionUser | undefined)?.role !== role) {
      res.status(403).json({ error: 'Not allowed' });
      return;
    }
    next();
  };
