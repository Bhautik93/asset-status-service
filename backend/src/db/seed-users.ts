import argon2 from 'argon2';
import { pool } from './pool.js';

const users = [
  { email: 'viewer@example.com', role: 'VIEWER', password: process.env.SEED_VIEWER_PASSWORD },
  { email: 'operator@example.com', role: 'OPERATOR', password: process.env.SEED_OPERATOR_PASSWORD },
];

for (const { email, role, password } of users) {
  if (!password) throw new Error(`No seed password set for ${email}`);
  await pool.query(
    'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING',
    [email, await argon2.hash(password), role],
  );
}
await pool.end();
