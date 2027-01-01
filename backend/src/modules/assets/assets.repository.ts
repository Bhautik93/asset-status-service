import { pool } from '../../db/pool.js';
import type { Result } from '../rules/rules.engine.js';
import type { ListQuery, Reading } from './assets.schema.js';

export type Asset = Reading & Result & { updatedAt: Date };

export interface AssetRepository {
  save(reading: Reading, result: Result, actor: string): Promise<{ created: boolean; asset: Asset }>;
  list(query: ListQuery): Promise<{ items: Asset[]; total: number }>;
  find(assetId: string): Promise<Asset | undefined>;
  auditLog(): Promise<unknown[]>;
}

const COLUMNS = `asset_id AS "assetId", type, latitude, longitude, fuel_percent AS "fuelPercent",
  last_service_date::text AS "lastServiceDate", fault_codes AS "faultCodes",
  status, reasons, updated_at AS "updatedAt"`;

export const assetRepository: AssetRepository = {
  // The asset change and its audit row are saved in one transaction.
  async save(r, result, actor) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [r.assetId]);
      const before = (
        await client.query<Asset>(`SELECT ${COLUMNS} FROM assets WHERE asset_id = $1`, [r.assetId])
      ).rows[0];
      const saved = await client.query<Asset>(
        `INSERT INTO assets (asset_id, type, latitude, longitude, fuel_percent,
           last_service_date, fault_codes, status, reasons)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (asset_id) DO UPDATE SET type = $2, latitude = $3, longitude = $4,
           fuel_percent = $5, last_service_date = $6, fault_codes = $7, status = $8,
           reasons = $9, updated_at = now()
         RETURNING ${COLUMNS}`,
        [r.assetId, r.type, r.latitude, r.longitude, r.fuelPercent, r.lastServiceDate,
          r.faultCodes, result.status, result.reasons],
      );
      const asset = saved.rows[0]!;
      await client.query(
        'INSERT INTO audit_log (actor, action, asset_id, before, after) VALUES ($1, $2, $3, $4, $5)',
        [actor, before ? 'UPDATE' : 'CREATE', r.assetId, before ?? null, asset],
      );
      await client.query('COMMIT');
      return { created: !before, asset };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  async list({ status, type, page, pageSize }) {
    const where = 'WHERE ($1::text IS NULL OR status = $1) AND ($2::text IS NULL OR type = $2)';
    const filters = [status ?? null, type ?? null];
    const count = await pool.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM assets ${where}`,
      filters,
    );
    const items = await pool.query<Asset>(
      `SELECT ${COLUMNS} FROM assets ${where} ORDER BY asset_id LIMIT $3 OFFSET $4`,
      [...filters, pageSize, (page - 1) * pageSize],
    );
    return { items: items.rows, total: count.rows[0]!.total };
  },

  async find(assetId) {
    const result = await pool.query<Asset>(`SELECT ${COLUMNS} FROM assets WHERE asset_id = $1`, [
      assetId,
    ]);
    return result.rows[0];
  },

  async auditLog() {
    const result = await pool.query(
      `SELECT id, actor, action, asset_id AS "assetId", before, after, created_at AS "createdAt"
       FROM audit_log ORDER BY id DESC LIMIT 100`,
    );
    return result.rows;
  },
};
