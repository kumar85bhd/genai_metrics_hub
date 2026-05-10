interface IngestionLogContext {
  app_name: string;
  run_id?: string;
  is_backfill?: boolean;
  period_start?: string;
  period_end?: string;
  retry_attempt?: number;
}

function formatLog(level: string, event: string, context: IngestionLogContext, details?: Record<string, any>) {
  const timestamp = new Date().toISOString();
  return JSON.stringify({
    timestamp,
    level,
    event,
    app_name: context.app_name,
    ...context,
    ...details
  });
}

export function logIngestionStart(context: IngestionLogContext) {
  console.log(formatLog('INFO', 'INGESTION_START', context));
}

export function logIngestionSuccess(context: IngestionLogContext, responseTimeMs: number, metricsCount: number) {
  console.log(formatLog('INFO', 'INGESTION_SUCCESS', context, {
    sync_duration_ms: responseTimeMs,
    metrics_count: metricsCount
  }));
}

export function logIngestionFailure(context: IngestionLogContext, reason: string, error?: any) {
  console.error(formatLog('ERROR', 'INGESTION_FAILURE', context, {
    failure_reason: reason,
    error_message: error?.message || String(error)
  }));
}

export function logValidationFailure(context: IngestionLogContext, reason: string) {
  console.warn(formatLog('WARN', 'VALIDATION_FAILURE', context, {
    failure_reason: reason
  }));
}
