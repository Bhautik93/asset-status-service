import { createApp } from './app.js';
import { jwtSecret } from './modules/auth/auth.middleware.js';

jwtSecret(); // stop at startup if the secret is missing
const app = createApp();

if (!process.env.VERCEL) {
  app.listen(4000, () => console.log('API on http://localhost:4000'));
}

export default app;
