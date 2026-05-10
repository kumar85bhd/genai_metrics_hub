import { AppRegistration } from '../config/apps.js';
import { METRIC_SPEC } from '../config/metrics.js';

export interface ValidationReport {
  passed: string[];
  failed: string[];
  missing: string[];
  unsupported: string[];
  complianceScore: number; // 0 to 100
}

export function validateProviderMetrics(appConfig: AppRegistration, returnedMetrics: any[], fullPayload?: any): ValidationReport {
  const report: ValidationReport = {
    passed: [],
    failed: [],
    missing: [],
    unsupported: [],
    complianceScore: 0
  };

  const returnedKeys = new Set<string>();

  if (fullPayload) {
    if (!fullPayload.schema_version) {
      report.failed.push(`Missing schema_version in payload`);
    } else if (fullPayload.schema_version !== '1.0' && fullPayload.schema_version !== 'v1') {
      report.failed.push(`Unsupported schema_version: ${fullPayload.schema_version}. Expected 1.0 or v1`);
    }
  }

  for (const m of returnedMetrics) {
    if (!m.key) {
      report.failed.push(`Invalid metric without key`);
      continue;
    }
    
    returnedKeys.add(m.key);

    const spec = METRIC_SPEC[m.key];
    
    // Check if the metric is even recognized globally
    if (!spec) {
      report.failed.push(`Metric schema violation: unknown metric key "${m.key}"`);
      report.unsupported.push(m.key);
      continue;
    }

    // Check if the app is configured to support this metric
    if (!appConfig.supported_metrics.includes(m.key)) {
      report.unsupported.push(m.key);
      report.failed.push(`Application not configured for metric: "${m.key}"`);
      continue;
    }

    if (m.type !== spec.type) {
      report.failed.push(`Type mismatch for "${m.key}": Expected ${spec.type}, got ${m.type}`);
      continue;
    }

    if (typeof m.value !== 'number' || isNaN(m.value)) {
      report.failed.push(`Value error for "${m.key}": Not a valid number (${m.value})`);
      continue;
    }

    report.passed.push(m.key);
  }

  // Check missing required metrics
  for (const expectedKey of appConfig.supported_metrics) {
    if (!returnedKeys.has(expectedKey)) {
      report.missing.push(expectedKey);
      report.failed.push(`Missing expected metric: "${expectedKey}"`);
    }
  }

  const totalChecks = report.passed.length + report.failed.length;
  report.complianceScore = totalChecks === 0 ? 0 : Math.round((report.passed.length / totalChecks) * 100);

  return report;
}
