import { startOfDay, startOfWeek, startOfMonth, formatISO, parseISO } from 'date-fns';

export function calculateGrowth(current: number, previous: number): number | null {
  if (!previous || previous === 0) return null;
  return parseFloat((((current - previous) / previous) * 100).toFixed(2));
}

export function aggregateMetrics(metrics: any[], groupBy: 'app' | 'metric') {
  return metrics.reduce((acc, row) => {
    const key = groupBy === 'app' ? row.app_name : row.metric_key;
    if (!acc[key]) {
       acc[key] = { value: 0 };
    }
    acc[key].value += Number(row.metric_value);
    return acc;
  }, {} as Record<string, any>);
}

export function generateAggregations(rawMetrics: any[], type: 'daily' | 'weekly' | 'monthly') {
  // rawMetrics: { app_name, metric_key, metric_value, provider_period_start }
  const grouped = rawMetrics.reduce((acc, row) => {
    let periodStr: string;
    
    if (type === 'daily') {
      // Trust the literal string (YYYY-MM-DD) natively
      periodStr = row.provider_period_start;
    } else {
      const date = parseISO(row.provider_period_start);
      if (type === 'weekly') {
        const periodStart = startOfWeek(date, { weekStartsOn: 1 }); // Monday start
        periodStr = formatISO(periodStart, { representation: 'date' });
      } else {
        const periodStart = startOfMonth(date);
        periodStr = formatISO(periodStart, { representation: 'date' });
      }
    }
    
    const key = `${row.app_name}__${row.metric_key}__${periodStr}`;
    
    if (!acc[key]) {
      acc[key] = {
        app_name: row.app_name,
        metric_key: row.metric_key,
        aggregated_value: 0,
        aggregation_period: periodStr,
        aggregation_type: 'sum'
      };
    }
    acc[key].aggregated_value += Number(row.metric_value);
    return acc;
  }, {} as Record<string, any>);

  return Object.values(grouped);
}

