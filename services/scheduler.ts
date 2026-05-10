import cron from 'node-cron';
import { subDays, format, startOfWeek, endOfWeek, differenceInCalendarWeeks } from 'date-fns';
import { fetchAllMetrics } from './metricsFetcher.js';
import { saveMetrics } from './metricsStorage.js';
import { getAllProviderHealth } from './ProviderHealthService.js';
import { buildWeeklyEmailReport, sendWeeklyReport } from './EmailReporter.js';

/**
 * Initializes the weekly scheduler.
 * Runs every Monday at 00:00.
 */
export function initScheduler() {
  console.log('Initializing metrics scheduler (Weekly on Monday 00:00)');
  
  const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));
  if (isDemoMode) {
    console.log('Auto-seeding demo data on startup...');
    (async () => {
      try {
        const { subWeeks } = await import('date-fns');
        for (let i = 8; i >= 0; i--) {
          const targetDate = subWeeks(new Date(), i);
          const from = format(startOfWeek(targetDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
          const to = format(endOfWeek(targetDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
          await manualFetch(from, to).catch(err => {});
        }
        console.log('Auto-seed complete.');
      } catch (e) {
        console.error('Failed to auto-seed demo data:', e);
      }
    })();
  }
  
  // Cron pattern: 0 0 * * 1 (Monday at midnight)
  cron.schedule('0 0 * * 1', async () => {
    console.log('Running scheduled weekly metrics fetch...');
    
    const now = new Date();
    
    // BACKFILL LOGIC: Check provider health to see if any missed previous weeks
    const allHealth = getAllProviderHealth();
    let maxWeeksToBackfill = 1; // Default to just last week

    for (const health of allHealth) {
      if (health.last_successful_sync) {
        const lastSync = new Date(health.last_successful_sync);
        const diffWeeks = differenceInCalendarWeeks(now, lastSync, { weekStartsOn: 1 });
        if (diffWeeks > maxWeeksToBackfill && diffWeeks <= 5) {
           maxWeeksToBackfill = diffWeeks;
        }
      }
    }

    if (maxWeeksToBackfill > 1) {
      console.log(`Detected missing periods. Backfilling up to ${maxWeeksToBackfill} weeks.`);
    }

    try {
      // Fetch missing weeks sequentially (oldest to newest)
      for (let i = maxWeeksToBackfill; i >= 1; i--) {
        const targetWeek = subDays(now, i * 7);
        const from = format(startOfWeek(targetWeek, { weekStartsOn: 1 }), 'yyyy-MM-dd');
        const to = format(endOfWeek(targetWeek, { weekStartsOn: 1 }), 'yyyy-MM-dd');
        
        console.log(`Fetching period: ${from} to ${to}`);
        const isBackfill = i > 1;
        const metrics = await fetchAllMetrics(from, to, isBackfill);
        await saveMetrics(metrics);
        console.log(`Successfully stored ${metrics.length} metrics for ${from}-${to}.`);
      }

      // Generate and send weekly email report
      const lastWeek = subDays(now, 7);
      const prevWeek = subDays(now, 14);
      
      const currentFrom = format(startOfWeek(lastWeek, { weekStartsOn: 1 }), 'yyyy-MM-dd');
      const currentTo = format(endOfWeek(lastWeek, { weekStartsOn: 1 }), 'yyyy-MM-dd');
      
      const prevFrom = format(startOfWeek(prevWeek, { weekStartsOn: 1 }), 'yyyy-MM-dd');
      const prevTo = format(endOfWeek(prevWeek, { weekStartsOn: 1 }), 'yyyy-MM-dd');

      const htmlReport = await buildWeeklyEmailReport(currentFrom, currentTo, prevFrom, prevTo);
      await sendWeeklyReport(htmlReport);

    } catch (error) {
      console.error('Scheduled job failed:', error);
    }
  });
}

/**
 * Manual trigger for metrics collection (useful for testing or backfilling).
 */
export async function manualFetch(from: string, to: string) {
  console.log(`Manually triggering fetch for ${from} to ${to}`);
  const metrics = await fetchAllMetrics(from, to, true);
  await saveMetrics(metrics);
  return metrics;
}

