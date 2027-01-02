import { pool } from './pool.js';
import { loadRules } from '../modules/rules/rules.config.js';
import { createSyntheticAssets } from './synthetic-assets.js';

async function seedAssets(): Promise<number> {
  const now = new Date();
  const assets = createSyntheticAssets(now, loadRules());
  const client = await pool.connect();
  let insertedCount = 0;

  try {
    await client.query('BEGIN');
    for (const { reading, result } of assets) {
      const inserted = await client.query(
        `INSERT INTO assets (asset_id, type, latitude, longitude, fuel_percent,
           last_service_date, fault_codes, status, reasons)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (asset_id) DO NOTHING
         RETURNING asset_id AS "assetId", type, latitude, longitude,
           fuel_percent AS "fuelPercent", last_service_date AS "lastServiceDate",
           fault_codes AS "faultCodes", status, reasons, updated_at AS "updatedAt"`,
        [
          reading.assetId,
          reading.type,
          reading.latitude,
          reading.longitude,
          reading.fuelPercent,
          reading.lastServiceDate,
          reading.faultCodes,
          result.status,
          result.reasons,
        ],
      );

      if (inserted.rowCount) {
        await client.query(
          `INSERT INTO audit_log (actor, action, asset_id, before, after)
           VALUES ($1, 'CREATE', $2, NULL, $3)`,
          ['system:seed', reading.assetId, inserted.rows[0]],
        );
        insertedCount += 1;
      }
    }
    await client.query('COMMIT');
    return insertedCount;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

try {
  const insertedCount = await seedAssets();
  console.log(`Seeded ${insertedCount} synthetic assets.`);
} finally {
  await pool.end();
}
