import { query } from '../lib/db.js';
import { MetricSnapshot } from './metricsFetcher.js';
import { generateAggregations, calculateGrowth } from './AggregationService.js';

export interface IngestionRun {
  run_id: string;
  app_name: string;
  status: 'running' | 'success' | 'failed';
  retry_count: number;
  failure_reason?: string;
}

export async function createIngestionRun(runId: string, appName: string): Promise<void> {
  const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));
  if (isDemoMode) return;
  
  await query(`
    INSERT INTO ingestion_runs (run_id, app_name, status, started_at)
    VALUES ($1, $2, 'running', CURRENT_TIMESTAMP)
  `, [runId, appName]);
}

export async function finishIngestionRun(runId: string, status: 'success' | 'failed', failureReason?: string, retryCount = 0): Promise<void> {
  const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));
  if (isDemoMode) return;
  
  await query(`
    UPDATE ingestion_runs 
    SET status = $1, 
        completed_at = CURRENT_TIMESTAMP, 
        failure_reason = $2,
        retry_count = $3,
        duration_ms = EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - started_at)) * 1000
    WHERE run_id = $4
  `, [status, failureReason || null, retryCount, runId]);
}

// In-memory 3-layer storage for Demo Mode
export const rawDb: any[] = [];
export const dailyDb: any[] = [];
export const weeklyDb: any[] = [];
export const monthlyDb: any[] = [];

/**
 * Saves a batch of metric snapshots to the database.
 */
export async function saveMetrics(snapshots: MetricSnapshot[]): Promise<void> {
  if (snapshots.length === 0) return;

  const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));

  if (isDemoMode) {
    for (const snapshot of snapshots) {
      const rawRecord = {
        app_name: snapshot.appName,
        metric_key: snapshot.metricName,
        metric_value: snapshot.value,
        metric_type: snapshot.metricType || 'usage',
        provider_period_start: snapshot.periodStart,
        provider_period_end: snapshot.periodEnd,
        ingested_at: new Date().toISOString()
      };
      rawDb.push(rawRecord);
    }
    
    // Derived Aggregations (Demo mode just rebuilds for simplicity)
    const newDaily = generateAggregations(rawDb, 'daily');
    const newWeekly = generateAggregations(rawDb, 'weekly');
    const newMonthly = generateAggregations(rawDb, 'monthly');
    
    // We replace them since it's demo, to avoid duplicates over time easily. Or we could upsert.
    // For demo simplicity, we just clear and repopulate entirely derived from raw
    dailyDb.splice(0, dailyDb.length, ...newDaily);
    weeklyDb.splice(0, weeklyDb.length, ...newWeekly);
    monthlyDb.splice(0, monthlyDb.length, ...newMonthly);
    
    return;
  }

  // Layer 1: Insert to metrics_raw
  const rawSql = `
    INSERT INTO metrics_raw (app_name, metric_key, metric_value, metric_type, provider_period_start, provider_period_end, dimensions)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    ON CONFLICT (app_name, metric_key, provider_period_start, provider_period_end) 
    DO UPDATE SET 
      metric_value = EXCLUDED.metric_value,
      dimensions = COALESCE(EXCLUDED.dimensions, metrics_raw.dimensions),
      ingested_at = CURRENT_TIMESTAMP
  `;

  for (const snapshot of snapshots) {
    try {
      await query(rawSql, [
        snapshot.appName,
        snapshot.metricName,
        snapshot.value,
        snapshot.metricType || 'usage',
        snapshot.periodStart,
        snapshot.periodEnd,
        snapshot.dimensions ? JSON.stringify(snapshot.dimensions) : null
      ]);
    } catch (e: any) {
      console.error(`Failed to insert snapshot for ${snapshot.appName}: ${e.message}`);
    }
  }

  // To implement aggregation layer logically we would trigger a rollup job here. 
  // For now we assume views or a separate process populates daily/weekly tables.
}

/**
 * Retrieves metrics from the database for a specific period, grouped by app.
 */
export async function getGroupedMetrics(from: string, to: string) {
  let rows: any[] = [];
  const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));

  if (isDemoMode) {
    const filtered = dailyDb.filter(r => r.aggregation_period >= from && r.aggregation_period <= to);
    
    const grouped = filtered.reduce((acc, row) => {
      const key = `${row.app_name}__${row.metric_key}`;
      if (!acc[key]) {
        acc[key] = { app_name: row.app_name, metric_key: row.metric_key, value: 0 };
      }
      acc[key].value += Number(row.aggregated_value);
      return acc;
    }, {} as Record<string, any>);
    
    rows = Object.values(grouped).sort((a: any, b: any) => {
      if (a.app_name === b.app_name) return a.metric_key.localeCompare(b.metric_key);
      return a.app_name.localeCompare(b.app_name);
    });
  } else {
    // In production we would query metrics_daily instead 
    // I'm using metrics_daily but summing just in case multiple records match the period
    const sql = `
      SELECT 
        app_name, 
        metric_key, 
        SUM(aggregated_value) as value
      FROM metrics_daily
      WHERE aggregation_period >= $1 AND aggregation_period <= $2
      GROUP BY app_name, metric_key
      ORDER BY app_name, metric_key;
    `;

    const result = await query(sql, [from, to]);
    rows = result.rows;
  }
  
  const appsMap: Record<string, any> = {};
  
  rows.forEach(row => {
    if (!appsMap[row.app_name]) {
      appsMap[row.app_name] = { name: row.app_name, metrics: {} };
    }
    appsMap[row.app_name].metrics[row.metric_key] = parseFloat(row.value);
  });
  
  return appsMap;
}

/**
 * Retrieves metric trends for a specific app and metric over a period.
 */
export async function getTrendMetrics(from: string, to: string, appName?: string, metricName?: string) {
  let rows: any[] = [];
  const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));

  if (isDemoMode) {
    const filtered = dailyDb.filter(r => {
      const matchRange = r.aggregation_period >= from && r.aggregation_period <= to;
      const matchApp = appName ? r.app_name === appName : true;
      const matchMetric = metricName ? r.metric_key === metricName : true;
      return matchRange && matchApp && matchMetric;
    });
    rows = filtered;
  } else {
    let sql = `
      SELECT 
        app_name, 
        metric_key, 
        aggregated_value as value,
        aggregation_period as date
      FROM metrics_daily
      WHERE aggregation_period >= $1 AND aggregation_period <= $2
    `;
    const params: any[] = [from, to];
    
    if (appName) {
      sql += ` AND app_name = $${params.length + 1}`;
      params.push(appName);
    }
    if (metricName) {
      sql += ` AND metric_key = $${params.length + 1}`;
      params.push(metricName);
    }
    
    sql += ` ORDER BY aggregation_period ASC;`;
    const result = await query(sql, params);
    rows = result.rows;
  }

  return rows.map((r: any) => ({
    app_name: r.app_name,
    metric_name: r.metric_key,
    value: parseFloat(r.aggregated_value || r.value),
    date: r.aggregation_period || r.date
  }));
}


