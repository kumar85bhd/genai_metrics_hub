import { query } from '../../lib/db.js';

async function runRetentionPolicy() {
  console.log('--- Starting Data Retention Cleanup ---');
  
  const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));
  
  if (isDemoMode) {
      console.log('Running in DEMO_MODE, skipping retention deletions.');
      process.exit(0);
  }

  try {
    // 12 months for raw metrics
    const rawRes = await query(`
        DELETE FROM metrics_raw 
        WHERE ingested_at < CURRENT_TIMESTAMP - INTERVAL '12 months'
    `);
    console.log(`Deleted ${rawRes.rowCount} old raw metrics (older than 12 months).`);

    // 90 days for ingestion runs
    const runsRes = await query(`
        DELETE FROM ingestion_runs 
        WHERE started_at < CURRENT_TIMESTAMP - INTERVAL '90 days'
    `);
    console.log(`Deleted ${runsRes.rowCount} old ingestion runs (older than 90 days).`);

    // 90 days for health history
    const healthRes = await query(`
        DELETE FROM provider_health_history 
        WHERE recorded_at < CURRENT_TIMESTAMP - INTERVAL '90 days'
    `);
    console.log(`Deleted ${healthRes.rowCount} old health history records (older than 90 days).`);

    console.log('--- Retention Cleanup Complete ---');
  } catch (err: any) {
    console.error('Failed to run retention cleanups:', err.message);
  }

  process.exit(0);
}

runRetentionPolicy();
