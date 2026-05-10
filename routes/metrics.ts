import express from 'express';
import { getTrendMetrics } from '../services/metricsStorage.js';
import { manualFetch } from '../services/scheduler.js';
import { subWeeks, format, startOfWeek, endOfWeek, parseISO, subDays, getISOWeek, differenceInDays } from 'date-fns';
import { TRACKED_APPS } from '../config/apps.js';
import { loadRoadmap } from '../src/lib/roadmap.js';
import { getAllProviderHealth } from '../services/ProviderHealthService.js';
import { validateProviderMetrics } from '../services/ProviderValidationService.js';
import { generateSummary } from '../services/SummaryService.js';
import axios from 'axios';

const router = express.Router();

/**
 * GET /api/metrics
 * Query params: from (YYYY-MM-DD), to (YYYY-MM-DD)
 */
router.get('/', async (req, res) => {
  const { from, to } = req.query;

  if (!from || !to) {
    return res.status(400).json({ error: 'Missing from or to date parameters' });
  }

  try {
    let safeFrom = from as string;
    let safeTo = to as string;
    
    // We only parse to compute the difference and the "previous" week, BUT we trust the strings for current
    const fromDate = parseISO(safeFrom);
    const toDate = parseISO(safeTo);
    
    const duration = differenceInDays(toDate, fromDate) + 1;
    
    const prevFromDate = subDays(fromDate, duration);
    const prevToDate = subDays(toDate, duration);
    
    // For calculating prev periods, we might shift if timezone diff, but it's less critical.
    // However, to be absolutely safe, let's keep it ISO compliant or format perfectly
    const prevFrom = format(prevFromDate, 'yyyy-MM-dd');
    const prevTo = format(prevToDate, 'yyyy-MM-dd');

    const summaryReport = await generateSummary(safeFrom, safeTo, prevFrom, prevTo);

    res.json({
      period: { 
        from: safeFrom, 
        to: safeTo,
        week_no: getISOWeek(fromDate)
      },
      summary: summaryReport.summary,
      highlights: summaryReport.highlights,
      apps: summaryReport.apps
    });
  } catch (error) {
    console.error('Metrics fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
});

/**
 * GET /api/metrics/trends
 * Query params: from, to, app_name (optional), metric_name (optional)
 */
router.get('/trends', async (req, res) => {
  const { from, to, app_name, metric_name } = req.query;

  if (!from || !to) {
    return res.status(400).json({ error: 'Missing from or to date parameters' });
  }

  try {
    const trends = await getTrendMetrics(
      from as string, 
      to as string, 
      app_name as string, 
      metric_name as string
    );
    res.json(trends);
  } catch (error) {
    console.error('Trends fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch trends' });
  }
});

/**
 * POST /api/metrics/trigger
 * Manually trigger a fetch for a range
 */
router.post('/trigger', async (req, res) => {
  const { from, to } = req.body;

  if (!from || !to) {
    return res.status(400).json({ error: 'Missing from or to date parameters in body' });
  }

  try {
    const metrics = await manualFetch(from as string, to as string);
    res.json({
      message: 'Metrics fetched and stored successfully',
      count: metrics.length
    });
  } catch (error) {
    res.status(500).json({ error: 'Manual fetch failed' });
  }
});

/**
 * POST /api/metrics/seed
 * Seed the last 8 weeks of data (Demo only)
 */
router.post('/seed', async (req, res) => {
  const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));
  if (!isDemoMode) {
    return res.status(403).json({ error: 'Seeding only allowed in DEMO_MODE' });
  }

  try {
    const results = [];
    for (let i = 8; i >= 0; i--) {
      const targetDate = subWeeks(new Date(), i);
      const from = format(startOfWeek(targetDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
      const to = format(endOfWeek(targetDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
      const metrics = await manualFetch(from, to);
      results.push({ period: `${from} to ${to}`, count: metrics.length });
    }
    res.json({ message: 'Seeding complete', details: results });
  } catch (error) {
    res.status(500).json({ error: 'Seeding failed' });
  }
});

/**
 * GET /api/roadmap
 * Returns the platform roadmap
 */
router.get('/roadmap', (req, res) => {
  try {
    const roadmap = loadRoadmap();
    res.json(roadmap);
  } catch (error) {
    res.status(500).json({ error: 'Failed to load roadmap' });
  }
});

import { lazyCheckAllAvailability, getAllAvailability } from '../services/ReachabilityService.js';

/**
 * GET /api/metrics/reachability
 * Returns lightweight application availability statuses
 */
router.get('/reachability', async (req, res) => {
  try {
    lazyCheckAllAvailability(); // triggers async
    const availability = await getAllAvailability();
    res.json(availability);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve availability' });
  }
});

/**
 * GET /api/metrics/health
 * Returns provider health statuses
 */
router.get('/health', (req, res) => {
  try {
    const health = getAllProviderHealth();
    res.json(health);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve health statuses' });
  }
});

/**
 * GET /api/metrics/validation
 * Runs a live validation check against all enabled providers
 */
router.get('/validation', async (req, res) => {
  try {
    const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));
    
    const results = await Promise.all(TRACKED_APPS.filter(app => app.enabled).map(async (app) => {
      try {
        if (isDemoMode) {
           // Simulate validation from demo specs
           return {
             app: app.name,
             status: 'valid',
             errors: [],
             warnings: [],
             metricsSupported: app.supported_metrics,
             complianceScore: 100
           };
        }

        const response = await axios.get(app.metrics_endpoint, {
          params: { from: '2020-01-01', to: '2020-01-07' }, // generic dates for schema check
          timeout: 4000
        });

        const metrics = Array.isArray(response.data?.metrics) ? response.data.metrics : [];
        const report = validateProviderMetrics(app, metrics);

        return {
          app: app.name,
          status: report.failed.length > 0 ? 'invalid' : 'valid',
          errors: report.failed,
          warnings: report.missing.map(m => `Missing metric: ${m}`).concat(report.unsupported.map(m => `Unsupported metric: ${m}`)),
          metricsSupported: report.passed,
          complianceScore: report.complianceScore
        };
      } catch (err: any) {
        return {
          app: app.name,
          status: 'untested',
          errors: [err.message || 'Connection failed'],
          warnings: [],
          metricsSupported: [],
          complianceScore: 0
        };
      }
    }));
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: 'Validation run failed' });
  }
});

import { buildWeeklyEmailReport, sendWeeklyReport, currentEmailConfig, updateEmailConfig } from '../services/EmailReporter.js';
import { query } from '../lib/db.js';

// existing imports...

/**
 * GET /api/metrics/email/config
 * Get current email reporting configuration
 */
router.get('/email/config', (req, res) => {
  res.json(currentEmailConfig);
});

/**
 * POST /api/metrics/email/config
 * Update email reporting configuration
 */
router.post('/email/config', (req, res) => {
  const { enabled, recipients, schedule, template } = req.body;
  updateEmailConfig({ enabled, recipients, schedule, template });
  res.json({ message: 'Configuration updated', config: currentEmailConfig });
});

/**
 * POST /api/metrics/email/send-test
 * Manually trigger a test email report
 */
router.post('/email/send-test', async (req, res) => {
  try {
    const today = new Date();
    const lastWeek = subDays(today, 7);
    const prevWeek = subDays(today, 14);
    
    const currentFrom = format(startOfWeek(lastWeek, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const currentTo = format(endOfWeek(lastWeek, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const prevFrom = format(startOfWeek(prevWeek, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const prevTo = format(endOfWeek(prevWeek, { weekStartsOn: 1 }), 'yyyy-MM-dd');

    const html = await buildWeeklyEmailReport(currentFrom, currentTo, prevFrom, prevTo);
    await sendWeeklyReport(html);
    
    res.json({ message: 'Test email dispatched successfully' });
  } catch (error: any) {
    console.error('Test email failed:', error);
    res.status(500).json({ error: error.message || 'Failed to dispatch test email' });
  }
});

/**
 * GET /api/metrics/email/history
 * Get history of email report deliveries
 */
router.get('/email/history', async (req, res) => {
  try {
    const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));
    if (isDemoMode) {
      return res.json([
        { run_id: 1, started_at: subDays(new Date(), 7).toISOString(), status: 'success', recipient_count: 5, duration_ms: 120 },
        { run_id: 2, started_at: subDays(new Date(), 14).toISOString(), status: 'failed', recipient_count: 5, failure_reason: 'SMTP Timeout' }
      ]);
    }
    const { rows } = await query(`SELECT * FROM email_delivery_runs ORDER BY started_at DESC LIMIT 10`);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch email history' });
  }
});

export default router;
