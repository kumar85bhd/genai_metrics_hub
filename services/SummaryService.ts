import { getGroupedMetrics } from './metricsStorage.js';
import { calculateGrowth } from './AggregationService.js';
import { METRIC_SPEC } from '../config/metrics.js';
import { TRACKED_APPS } from '../config/apps.js';
import { getAllProviderHealth } from './ProviderHealthService.js';

export interface SummaryReport {
  summary: {
    total_usage: number;
    growth_pct: number | null;
    error_rate_pct: number;
  };
  highlights: string[];
  apps: any[];
}

export async function generateSummary(fromCurrent: string, toCurrent: string, fromPrevious: string, toPrevious: string): Promise<SummaryReport> {
  const currentAppsMap = await getGroupedMetrics(fromCurrent, toCurrent);
  const prevAppsMap = await getGroupedMetrics(fromPrevious, toPrevious);

  let totalUsageCurrent = 0;
  let totalUsagePrev = 0;
  let totalErrorsCurrent = 0;
  const highlights: string[] = [];

  const appsList = TRACKED_APPS.filter(app => app.enabled).map((trackedApp) => {
    const appName = trackedApp.name;
    const currentApp = currentAppsMap[appName];
    const prevApp = prevAppsMap[appName];
    const flatMetrics = [];
    
    let appTotalCurrent = 0;
    let appTotalPrev = 0;

    for (const key of trackedApp.supported_metrics) {
      const val = currentApp?.metrics?.[key] || 0;
      const prevValue = prevApp?.metrics?.[key] || 0;
      const spec = METRIC_SPEC[key];

      if (!spec) continue;
      
      flatMetrics.push({
        key,
        label: spec.label,
        type: spec.type,
        value: val,
        growth_pct: calculateGrowth(val, prevValue)
      });

      if (spec.primary) {
        appTotalCurrent += val;
        appTotalPrev += prevValue;
        
        totalUsageCurrent += val;
        totalUsagePrev += prevValue;
      }

      if (spec.type === 'reliability' && key === 'errors') {
        totalErrorsCurrent += val;
      }
    }

    const appGrowth = calculateGrowth(appTotalCurrent, appTotalPrev);
    if (appGrowth !== null && Math.abs(appGrowth) > 10) {
      highlights.push(`${appName} usage ${appGrowth > 0 ? 'increased' : 'decreased'} by ${Math.abs(appGrowth)}%`);
    }

    return {
      name: appName,
      growth_pct: appGrowth,
      metrics: flatMetrics,
      health: getAllProviderHealth().find(h => h.app_name === appName) || null
    };
  });

  const error_rate_pct = totalUsageCurrent > 0 
    ? parseFloat(((totalErrorsCurrent / totalUsageCurrent) * 100).toFixed(2)) 
    : 0;

  if (highlights.length === 0) {
    highlights.push('Platform adoption remains stable across all applications.');
  }

  return {
    summary: {
      total_usage: totalUsageCurrent,
      growth_pct: calculateGrowth(totalUsageCurrent, totalUsagePrev),
      error_rate_pct
    },
    highlights: highlights.slice(0, 3),
    apps: appsList
  };
}
