import { AppRegistration } from '../config/apps.js';
import { differenceInMinutes } from 'date-fns';
import { PLATFORM_CONFIG } from '../config/constants.js';

export type ProviderStatus = 'healthy' | 'degraded' | 'offline' | 'stale';

export interface ProviderHealth {
  app_name: string;
  status: ProviderStatus;
  last_successful_sync: string | null;
  last_failed_sync: string | null;
  consecutive_failures: number;
  average_response_time: number | null;
  stale_state: boolean;
}

const healthRegistry = new Map<string, ProviderHealth>();

export function getProviderHealth(appName: string): ProviderHealth {
  if (!healthRegistry.has(appName)) {
    healthRegistry.set(appName, {
      app_name: appName,
      status: 'offline', // default until first sync
      last_successful_sync: null,
      last_failed_sync: null,
      consecutive_failures: 0,
      average_response_time: null,
      stale_state: true
    });
  }
  
  const health = healthRegistry.get(appName)!;
  
  // Recompute stale state on retrieval
  if (health.last_successful_sync && health.status === 'healthy') {
    const ageMinutes = differenceInMinutes(new Date(), new Date(health.last_successful_sync));
    if (ageMinutes > PLATFORM_CONFIG.STALE_THRESHOLD_MINUTES) {
      health.status = 'stale';
      health.stale_state = true;
    } else {
      health.stale_state = false;
    }
  }
  
  return health;
}

export function getAllProviderHealth(): ProviderHealth[] {
  const providers = Array.from(healthRegistry.keys());
  return providers.map(app => getProviderHealth(app));
}

export function recordSyncSuccess(appName: string, responseTimeMs: number) {
  const health = getProviderHealth(appName);
  health.status = 'healthy';
  health.stale_state = false;
  health.last_successful_sync = new Date().toISOString();
  health.consecutive_failures = 0;
  
  if (health.average_response_time === null) {
    health.average_response_time = responseTimeMs;
  } else {
    // Exponential moving average (alpha = 0.2)
    health.average_response_time = Math.round((health.average_response_time * 0.8) + (responseTimeMs * 0.2));
  }
}

export function recordSyncFailure(appName: string) {
  const health = getProviderHealth(appName);
  health.consecutive_failures += 1;
  health.last_failed_sync = new Date().toISOString();

  if (health.consecutive_failures >= 3) {
    health.status = 'offline';
  } else {
    health.status = 'degraded';
  }
}

// Ensure registry gets defaults for tracked apps
export function initializeHealthRegistry(trackedApps: AppRegistration[]) {
  trackedApps.forEach(app => {
    if (!healthRegistry.has(app.name)) {
      getProviderHealth(app.name);
    }
  });
}
