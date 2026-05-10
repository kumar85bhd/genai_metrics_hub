import axios from 'axios';
import crypto from 'crypto';
import { TRACKED_APPS, AppRegistration } from '../config/apps.js';
import { getBatchDemoSnapshots } from './demoGenerator.js';
import { recordSyncSuccess, recordSyncFailure, initializeHealthRegistry } from './ProviderHealthService.js';
import { validateProviderMetrics } from './ProviderValidationService.js';
import { logIngestionStart, logIngestionSuccess, logIngestionFailure, logValidationFailure } from './IngestionLogger.js';
import { createIngestionRun, finishIngestionRun } from './metricsStorage.js';

export interface AppMetricResponse {
  app_name: string;
  metrics: Array<{
    key: string;
    label: string;
    value: number;
    type: string;
  }>;
}

export interface MetricSnapshot {
  appName: string;
  metricName: string;
  value: number;
  metricType?: string;
  periodStart: string; // YYYY-MM-DD
  periodEnd: string;   // YYYY-MM-DD
  dimensions?: Record<string, any>; // Support optional user dimensions (e.g. user_hash, team)
}

// Initialize registry immediately
initializeHealthRegistry(TRACKED_APPS);

/**
 * Service to fetch metrics from all configured applications.
 */
export async function fetchAllMetrics(from: string, to: string, isBackfill = false): Promise<MetricSnapshot[]> {
  const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));
  const snapshots: MetricSnapshot[] = [];

  const fetchPromises = TRACKED_APPS.filter(app => app.enabled).map(async (app) => {
    const runId = crypto.randomUUID();
    const context = { app_name: app.name, period_start: from, period_end: to, is_backfill: isBackfill, run_id: runId };
    try {
      await createIngestionRun(runId, app.name);
    } catch (e: any) {
      console.warn(`Failed to create ingestion tracking for ${app.name}: ${e.message}`);
    }

    logIngestionStart(context);

    try {
      const startTime = Date.now();

      if (isDemoMode) {
        // Generate synthetic data
        const demoSnapshots = getBatchDemoSnapshots(app.name, from, to);
        const validDemoSnapshots = demoSnapshots.filter(s => app.supported_metrics.includes(s.metricName));
        snapshots.push(...validDemoSnapshots);
        
        const duration = Date.now() - startTime;
        recordSyncSuccess(app.name, Math.max(10, duration));
        logIngestionSuccess(context, Math.max(10, duration), validDemoSnapshots.length);
        return;
      }

      // Real fetch logic with basic retry
      const maxRetries = 3;
      let response;
      let tries = 0;
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        tries = attempt;
        try {
          response = await axios.get<AppMetricResponse>(app.metrics_endpoint, {
            params: { from, to },
            timeout: 5000 + (attempt * 1000), // Incremental timeout
          });
          break; // success
        } catch (err) {
          if (attempt === maxRetries) throw err;
          // Log retry
          console.warn(`Retry attempt ${attempt} for ${app.name} (${from} to ${to})`);
        }
      }

      const retryCount = tries > 1 ? tries - 1 : 0;

      if (!response || !response.data) {
         throw new Error("No response received after retries");
      }

      const { metrics } = response.data;
      
      if (!Array.isArray(metrics)) {
        logValidationFailure(context, 'Response metrics is not an array format');
        recordSyncFailure(app.name);
        try {
          await finishIngestionRun(runId, 'failed', 'Response metrics is not an array format', retryCount);
        } catch (e) {}
        return;
      }

      const report = validateProviderMetrics(app, metrics, response.data);
      
      for (const warning of report.failed) {
        logValidationFailure(context, warning);
      }

      // Add strictly passed metrics into snapshot payload
      const validMetrics = metrics.filter(m => report.passed.includes(m.key));

      for (const m of validMetrics) {
        snapshots.push({
          appName: app.name,
          metricName: m.key,
          metricType: m.type,
          value: m.value,
          periodStart: from,
          periodEnd: to
        });
      }
      
      const duration = Date.now() - startTime;
      
      recordSyncSuccess(app.name, duration);
      logIngestionSuccess(context, duration, validMetrics.length);
      
      try {
        await finishIngestionRun(runId, 'success', undefined, retryCount);
      } catch (e) {}

    } catch (error: any) {
      recordSyncFailure(app.name);
      logIngestionFailure(context, 'Network or server error', error);
      try {
        await finishIngestionRun(runId, 'failed', 'Network or server error', 3);
      } catch (e) {}
    }
  });

  await Promise.all(fetchPromises);
  return snapshots;
}
