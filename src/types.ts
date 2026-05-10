export interface Metric {
  key: string;
  label: string;
  value: number;
  type: string;
  growth_pct: number | null;
}

export interface AppMetrics {
  name: string;
  growth_pct: number | null;
  metrics: Metric[];
  health?: {
    status: string;
    last_successful_sync: string | null;
  };
}

export interface DashboardData {
  period: {
    from: string;
    to: string;
    week_no: number;
  };
  summary: {
    total_usage: number;
    growth_pct: number | null;
    error_rate_pct: number;
  };
  highlights?: string[];
  apps: AppMetrics[];
}
