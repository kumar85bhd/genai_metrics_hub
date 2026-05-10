export interface AppRegistration {
  id: string;
  name: string;
  enabled: boolean;
  base_url?: string;
  metrics_endpoint: string;
  supported_metrics: string[]; // Keys from METRIC_SPEC
}

export const TRACKED_APPS: AppRegistration[] = [
  {
    id: 'meeting-assistant',
    name: 'Meeting Assistant',
    enabled: true,
    base_url: 'http://127.0.0.1:3000',
    metrics_endpoint: '/api/apps/meeting-assistant/metrics',
    supported_metrics: ['meetings_recorded', 'summaries_generated', 'mom_generated', 'errors']
  },
  {
    id: 'optimus-prime',
    name: 'Optimus Prime',
    enabled: true,
    base_url: 'http://127.0.0.1:3000',
    metrics_endpoint: '/api/apps/optimus-prime/metrics',
    supported_metrics: ['queries_processed', 'unique_sessions', 'fallbacks', 'errors']
  },
  {
    id: 'agent-studio',
    name: 'Agent Studio',
    enabled: true,
    base_url: 'http://127.0.0.1:3000',
    metrics_endpoint: '/api/apps/agent-studio/metrics',
    supported_metrics: ['agents_created', 'agents_deployed', 'errors']
  },
  {
    id: 'survey-creation',
    name: 'Survey Creation',
    enabled: true,
    base_url: 'http://127.0.0.1:3000',
    metrics_endpoint: '/api/apps/survey-creation/metrics',
    supported_metrics: ['survey_requests', 'insights_generated', 'errors']
  },
  {
    id: 'mind-map',
    name: 'Mind Map',
    enabled: true,
    base_url: 'http://127.0.0.1:3000',
    metrics_endpoint: '/api/apps/mind-map/metrics',
    supported_metrics: ['pdf_uploaded', 'mindmaps_generated', 'errors']
  }
];
