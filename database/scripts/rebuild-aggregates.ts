import { query } from '../../lib/db.js';

async function rebuildAggregates() {
  console.log('--- Starting Aggregate Rebuild ---');
  
  const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));
  
  if (isDemoMode) {
      console.log('Running in DEMO_MODE, skipping raw Postgres rebuilding.');
      process.exit(0);
  }

  try {
    // Note: Rebuilding relies on metrics_raw. 
    // In standard design we aggregate during ingestion, but this rebuilds if needed.
    
    // Clear existing aggregates 
    // In a fully stable production, we might just upsert. But for a clean rebuild action:
    await query(`DELETE FROM metrics_daily`);
    console.log('Cleared metrics_daily');
    
    await query(`DELETE FROM metrics_weekly`);
    console.log('Cleared metrics_weekly');
    
    await query(`DELETE FROM metrics_monthly`);
    console.log('Cleared metrics_monthly');
    
    // Rebuild Daily
    const dailyRes = await query(`
      INSERT INTO metrics_daily (app_name, metric_key, aggregation_period, metric_value)
      SELECT app_name, metric_key, DATE(provider_period_start), SUM(metric_value)
      FROM metrics_raw
      GROUP BY app_name, metric_key, DATE(provider_period_start)
      ON CONFLICT (app_name, metric_key, aggregation_period) 
      DO UPDATE SET metric_value = EXCLUDED.metric_value
    `);
    console.log(`Rebuilt metrics_daily.`);
    
    // Rebuild Weekly (Using standard ISO week)
    const weeklyRes = await query(`
      INSERT INTO metrics_weekly (app_name, metric_key, aggregation_period, metric_value)
      SELECT app_name, metric_key, DATE_TRUNC('week', provider_period_start)::DATE, SUM(metric_value)
      FROM metrics_raw
      GROUP BY app_name, metric_key, DATE_TRUNC('week', provider_period_start)::DATE
      ON CONFLICT (app_name, metric_key, aggregation_period) 
      DO UPDATE SET metric_value = EXCLUDED.metric_value
    `);
    console.log(`Rebuilt metrics_weekly.`);
    
    // Rebuild Monthly
    const monthlyRes = await query(`
      INSERT INTO metrics_monthly (app_name, metric_key, aggregation_period, metric_value)
      SELECT app_name, metric_key, DATE_TRUNC('month', provider_period_start)::DATE, SUM(metric_value)
      FROM metrics_raw
      GROUP BY app_name, metric_key, DATE_TRUNC('month', provider_period_start)::DATE
      ON CONFLICT (app_name, metric_key, aggregation_period) 
      DO UPDATE SET metric_value = EXCLUDED.metric_value
    `);
    console.log(`Rebuilt metrics_monthly.`);

    console.log('--- Aggregate Rebuild Complete ---');
  } catch (err: any) {
    console.error('Failed to rebuild aggregates:', err.message);
  }

  process.exit(0);
}

rebuildAggregates();
