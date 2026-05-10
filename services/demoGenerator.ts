import { AppMetricResponse, MetricSnapshot } from './metricsFetcher.js';
import { differenceInDays, parseISO, addDays, format, subDays } from 'date-fns';

/**
 * Generates synthetic metrics for a specific app within a date range.
 */
export function generateAppDemoMetrics(appName: string, from: string, to: string): AppMetricResponse {
  const metrics: Array<{ key: string; label: string; value: number; type: string }> = [];
  
  // Base date for trend calculation
  const baseDate = parseISO('2026-01-01');
  const targetDate = parseISO(from);
  const weeksSinceStart = Math.floor(differenceInDays(targetDate, baseDate) / 7);
  
  // Seed changes based on app name and the week
  function seededRandom(seedStr: string): () => number {
    let h = 0xdeadbeef;
    for (let i = 0; i < seedStr.length; i++) {
        h = Math.imul(h ^ seedStr.charCodeAt(i), 2654435761);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h ^= h >>> 13;
    let state = h >>> 0;
    return function() {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state / 4294967296;
    };
  }

  const rng = seededRandom(`${appName}-${from}`);
  
  const rand = (min: number, max: number) => Math.floor(rng() * (max - min + 1) + min);
  const variation = () => 0.9 + (rng() * 0.2); // ±10%
  const growth = (rate: number) => Math.max(0.5, 1 + (weeksSinceStart * rate));

  const add = (key: string, label: string, value: number, type: string) => {
    metrics.push({ key, label, value, type });
  };

  switch (appName) {
    case 'Meeting Assistant': {
      const meetings = Math.max(1, Math.round(rand(40, 60) * growth(0.04) * variation()));
      add('meetings_recorded', 'Meetings Recorded', meetings, 'usage');
      add('summaries_generated', 'Summaries Generated', Math.round(meetings * 0.95), 'usage');
      add('mom_generated', 'MOM Generated', Math.round(meetings * 0.8), 'usage');
      add('errors', 'Errors', rand(0, 3), 'reliability');
      break;
    }

    case 'Optimus Prime': {
      const queries = Math.max(1, Math.round(rand(1200, 1800) * growth(0.06) * variation()));
      add('queries_processed', 'Queries Processed', queries, 'usage');
      add('unique_sessions', 'Unique Sessions', Math.round(queries * 0.4), 'adoption');
      add('fallbacks', 'Fallbacks', Math.round(queries * 0.05), 'reliability');
      add('errors', 'Errors', rand(2, 10), 'reliability');
      break;
    }

    case 'Agent Studio': {
      const created = Math.max(1, Math.round(rand(10, 20) * growth(0.08) * variation()));
      add('agents_created', 'Agents Created', created, 'usage');
      add('agents_deployed', 'Agents Deployed', Math.round(created * 0.7), 'adoption');
      add('errors', 'Errors', rand(0, 2), 'reliability');
      break;
    }

    case 'Survey Creation': {
      const requests = Math.max(1, Math.round(rand(8, 15) * growth(0.02) * variation()));
      add('survey_requests', 'Survey Requests', requests, 'usage');
      add('insights_generated', 'Insights Generated', Math.round(requests * 0.9), 'adoption');
      add('errors', 'Errors', rand(0, 1), 'reliability');
      break;
    }

    case 'Mind Map': {
      const uploads = Math.max(1, Math.round(rand(30, 45) * growth(0.03) * variation()));
      add('pdf_uploaded', 'PDFs Uploaded', uploads, 'usage');
      add('mindmaps_generated', 'Mindmaps Generated', Math.round(uploads * 0.9), 'usage');
      add('errors', 'Errors', rand(0, 2), 'reliability');
      break;
    }
  }

  return {
    app_name: appName,
    metrics
  };
}

/**
 * Helper to generate a batch of snapshots for a period.
 */
export function getBatchDemoSnapshots(appName: string, from: string, to: string): MetricSnapshot[] {
  const result = generateAppDemoMetrics(appName, from, to);
  return result.metrics.map(m => ({
    appName,
    metricName: m.key,
    value: m.value,
    periodStart: from,
    periodEnd: to
  }));
}
