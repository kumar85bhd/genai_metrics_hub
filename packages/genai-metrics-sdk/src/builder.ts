import { MetricResponse, Metric } from './types.js';
import { MetricsRegistry } from './registry.js';
import { validateMetric } from './validation.js';

export class MetricsResponseBuilder {
  constructor(private appName: string, private registry: MetricsRegistry) {}

  build(from: string, to: string, rawMetrics: Record<string, number>): MetricResponse {
    const metrics: Metric[] = [];
    
    for (const [key, value] of Object.entries(rawMetrics)) {
      const spec = this.registry.getMetricSpec(key);
      if (!spec) {
        console.warn(`Metric ${key} is not registered. Skipping.`);
        continue;
      }
      
      const metric: Metric = {
        key,
        label: spec.label,
        type: spec.type,
        value
      };
      
      validateMetric(metric);
      metrics.push(metric);
    }
    
    return {
      app_name: this.appName,
      period: { from, to },
      metrics
    };
  }
}
