import express from 'express';
import { createApp } from './create-app.js';
import { jwtSecret } from './modules/auth/auth.middleware.js';

jwtSecret();
const app = express();
app.disable('x-powered-by');
app.use(createApp());

if (!process.env.VERCEL) {
  app.listen(4000, () => console.log('API on http://localhost:4000'));
}

export default app;