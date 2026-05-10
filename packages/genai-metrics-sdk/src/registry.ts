import { MetricType, AppRegistration } from './types.js';
import { validateMetricKey, validateMetricType, ValidationError } from './validation.js';
import { METRIC_SPEC } from '../../../config/metrics.js';

export interface RegisteredMetric {
  key: string;
  label?: string; // Optional now, falls back to METRIC_SPEC
  type?: MetricType; // Optional now, falls back to METRIC_SPEC
}

export class MetricsRegistry {
  private metrics = new Map<string, RegisteredMetric>();

  register(metricConfig: RegisteredMetric | string) {
    const key = typeof metricConfig === 'string' ? metricConfig : metricConfig.key;
    if (this.metrics.has(key)) {
      throw new ValidationError(`Metric with key ${key} is already registered.`);
    }
    validateMetricKey(key);
    
    // Check global spec
    const globalSpec = METRIC_SPEC[key];
    if (!globalSpec) {
       console.warn(`Metric ${key} is not in the central registry (METRIC_SPEC).`);
    }

    const type = typeof metricConfig !== 'string' && metricConfig.type ? metricConfig.type : globalSpec?.type;
    const label = typeof metricConfig !== 'string' && metricConfig.label ? metricConfig.label : globalSpec?.label;

    if (!type || !validateMetricType(type)) {
      throw new ValidationError(`Invalid or missing metric type for: ${key}`);
    }
    if (!label) {
      throw new ValidationError(`Label is required or fallback not found for metric: ${key}`);
    }
    
    this.metrics.set(key, { key, label, type });
  }

  registerMany(metrics: (RegisteredMetric | string)[]) {
    metrics.forEach(m => this.register(m));
  }

  getRegisteredKeys(): string[] {
    return Array.from(this.metrics.keys());
  }

  getRegistration(appName: string, version?: string): AppRegistration {
    return {
      app_name: appName,
      metrics_supported: this.getRegisteredKeys(),
      version
    };
  }
  
  getMetricSpec(key: string): RegisteredMetric | undefined {
    return this.metrics.get(key);
  }
}
