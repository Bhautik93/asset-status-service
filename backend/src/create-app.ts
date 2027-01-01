import cookieParser from 'cookie-parser';
import express, { type ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import { assetRepository, type AssetRepository } from './modules/assets/assets.repository.js';
import { assetRoutes } from './modules/assets/assets.routes.js';
import { authRepository, type AuthRepository } from './modules/auth/auth.repository.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { loadRules } from './modules/rules/rules.config.js';

export function createApp(
  repository: AuthRepository = authRepository,
  assets: AssetRepository = assetRepository,
) {
  const app = express();
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/auth', authRoutes(repository));
  app.use(assetRoutes(assets, loadRules()));

  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    const status = typeof error.status === 'number' ? error.status : 500;
    if (status >= 500) console.error(error);
    res.status(status).json({ error: status >= 500 ? 'Internal error' : 'Bad request' });
  };
  app.use(onError);
  return app;
}
