import type { MetricType } from '../../../config/metrics.js';

export type { MetricType };

export interface Metric {
  key: string;
  label: string;
  value: number;
  type: MetricType;
}

export interface MetricResponse {
  app_name: string;
  period: {
    from: string;
    to: string;
  };
  metrics: Metric[];
}

export interface AppRegistration {
  app_name: string;
  metrics_supported: string[];
  version?: string;
}
