import { readdir, readFile } from 'node:fs/promises';
import { pool } from './pool.js';

export async function migrate(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(1)');
    await client.query('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)');
    const files = (await readdir('migrations')).filter((f) => f.endsWith('.sql')).sort();
    for (const name of files) {
      const done = await client.query('SELECT 1 FROM migrations WHERE name = $1', [name]);
      if (done.rowCount) continue;
      await client.query(await readFile(`migrations/${name}`, 'utf8'));
      await client.query('INSERT INTO migrations (name) VALUES ($1)', [name]);
      console.log(`Applied ${name}`);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}