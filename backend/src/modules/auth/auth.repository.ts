import { pool } from '../../db/pool.js';
import type { Role } from './auth.middleware.js';

export interface UserRecord {
  email: string;
  password_hash: string;
  role: Role;
}

export interface AuthRepository {
  findUser(email: string): Promise<UserRecord | undefined>;
  logLogin(email: string, success: boolean): Promise<void>;
}

export const authRepository: AuthRepository = {
  async findUser(email) {
    const result = await pool.query<UserRecord>(
      'SELECT email, password_hash, role FROM users WHERE email = $1',
      [email],
    );
    return result.rows[0];
  },
  async logLogin(email, success) {
    await pool.query('INSERT INTO audit_log (actor, action) VALUES ($1, $2)', [
      email,
      success ? 'LOGIN_SUCCESS' : 'LOGIN_FAILED',
    ]);
  },
};
