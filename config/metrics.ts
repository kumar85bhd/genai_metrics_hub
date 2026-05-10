export type MetricType = 'usage' | 'reliability' | 'adoption' | 'performance' | 'business_impact';

export interface MetricDefinition {
  key: string;
  label: string;
  type: MetricType;
  primary?: boolean; // Used for global usage aggregation
}

/**
 * config/metrics.ts is the authoritative source of truth for metric definitions.
 * All SDKs, validation layers, and dashboard components MUST use this registry.
 */
export const METRIC_SPEC: Record<string, MetricDefinition> = {
  // Common
  errors: { key: 'errors', label: 'Errors', type: 'reliability' },
  
  // Meeting Assistant
  meetings_recorded: { key: 'meetings_recorded', label: 'Meetings Recorded', type: 'usage', primary: true },
  summaries_generated: { key: 'summaries_generated', label: 'Summaries Generated', type: 'usage' },
  mom_generated: { key: 'mom_generated', label: 'MOM Generated', type: 'usage' },

  // Optimus Prime
  queries_processed: { key: 'queries_processed', label: 'Queries Processed', type: 'usage', primary: true },
  unique_sessions: { key: 'unique_sessions', label: 'Unique Sessions', type: 'adoption' },
  fallbacks: { key: 'fallbacks', label: 'Fallbacks', type: 'reliability' },

  // Agent Studio
  agents_created: { key: 'agents_created', label: 'Agents Created', type: 'usage', primary: true },
  agents_deployed: { key: 'agents_deployed', label: 'Agents Deployed', type: 'adoption' },

  // Survey Creation
  survey_requests: { key: 'survey_requests', label: 'Survey Requests', type: 'usage', primary: true },
  insights_generated: { key: 'insights_generated', label: 'Insights Generated', type: 'adoption' },

  // Mind Map
  pdf_uploaded: { key: 'pdf_uploaded', label: 'PDFs Uploaded', type: 'usage', primary: true },
  mindmaps_generated: { key: 'mindmaps_generated', label: 'Mindmaps Generated', type: 'usage' },
};
