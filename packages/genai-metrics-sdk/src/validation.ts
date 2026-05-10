import { MetricType, Metric } from './types.js';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

const VALID_TYPES: MetricType[] = ['usage', 'reliability', 'adoption', 'performance', 'business_impact'];

export function validateMetricType(type: any): type is MetricType {
  return VALID_TYPES.includes(type);
}

export function validateMetricKey(key: string) {
  if (!/^[a-z0-9_]+$/.test(key)) {
    throw new ValidationError(`Invalid metric key format: ${key}. Must be snake_case.`);
  }
}

export function validateMetricValue(value: any) {
  if (typeof value !== 'number' || isNaN(value)) {
    throw new ValidationError(`Invalid metric value: ${value}. Must be a valid number.`);
  }
}

export function validateMetric(metric: Partial<Metric>) {
  if (!metric.key) throw new ValidationError('Metric key is required');
  if (!metric.label) throw new ValidationError(`Metric label is required for ${metric.key}`);
  validateMetricKey(metric.key);
  validateMetricValue(metric.value);
  if (!validateMetricType(metric.type)) {
    throw new ValidationError(`Invalid metric type: ${metric.type} for ${metric.key}`);
  }
}
