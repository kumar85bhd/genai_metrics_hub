import axios from 'axios';
import { TRACKED_APPS } from '../config/apps.js';
import { query } from '../lib/db.js';
import { PLATFORM_CONFIG } from '../config/constants.js';

export type AvailabilityStatus = 'healthy' | 'offline' | 'checking' | 'unknown';

interface AppAvailability {
  status: AvailabilityStatus;
  last_checked_at: Date | null;
  response_time_ms: number | null;
  last_failure_reason?: string;
}

const availabilityCache = new Map<string, AppAvailability>();
const inProgressChecks = new Map<string, Promise<void>>();

const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));

export async function getAvailabilityFromDB(appName: string): Promise<AppAvailability | null> {
  if (isDemoMode) return availabilityCache.get(appName) || null;
  
  try {
    const { rows } = await query('SELECT * FROM application_availability WHERE app_name = $1', [appName]);
    if (rows.length > 0) {
      const row = rows[0];
      return {
        status: row.status as AvailabilityStatus,
        last_checked_at: new Date(row.last_checked_at),
        response_time_ms: row.response_time_ms,
        last_failure_reason: row.last_failure_reason
      };
    }
  } catch (e) {
    console.warn(`Failed to read availability for ${appName} from DB: ${(e as Error).message}`);
  }
  return null;
}

export async function saveAvailabilityToDB(appName: string, appAvailability: AppAvailability) {
  if (isDemoMode) {
    availabilityCache.set(appName, appAvailability);
    return;
  }
  
  try {
    await query(`
      INSERT INTO application_availability (app_name, status, response_time_ms, last_checked_at, last_failure_reason)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (app_name) DO UPDATE SET
        status = EXCLUDED.status,
        response_time_ms = EXCLUDED.response_time_ms,
        last_checked_at = EXCLUDED.last_checked_at,
        last_failure_reason = EXCLUDED.last_failure_reason
    `, [
      appName, 
      appAvailability.status, 
      appAvailability.response_time_ms, 
      appAvailability.last_checked_at ? appAvailability.last_checked_at.toISOString() : new Date().toISOString(),
      appAvailability.last_failure_reason || null
    ]);
  } catch (e) {
    console.warn(`Failed to save availability for ${appName} to DB: ${(e as Error).message}`);
  }
  availabilityCache.set(appName, appAvailability);
}

export async function getAvailability(appName: string): Promise<AppAvailability> {
  const cached = availabilityCache.get(appName);
  if (cached) return cached;
  
  const fromDb = await getAvailabilityFromDB(appName);
  if (fromDb) {
    availabilityCache.set(appName, fromDb);
    return fromDb;
  }
  
  const defaultStatus: AppAvailability = {
    status: 'unknown',
    last_checked_at: null,
    response_time_ms: null
  };
  availabilityCache.set(appName, defaultStatus);
  return defaultStatus;
}

export async function getAllAvailability(): Promise<Record<string, AppAvailability>> {
  const result: Record<string, AppAvailability> = {};
  for (const app of TRACKED_APPS) {
    if (app.enabled) {
      result[app.name] = await getAvailability(app.name);
    }
  }
  return result;
}

export async function checkAvailability(appName: string, baseUrl?: string): Promise<void> {
  if (!baseUrl) return;

  const cached = await getAvailability(appName);
  const now = new Date();

  // If checked within limit, skip
  if (cached.last_checked_at && (now.getTime() - cached.last_checked_at.getTime() < PLATFORM_CONFIG.AVAILABILITY_CACHE_MINUTES * 60 * 1000) && cached.status !== 'checking') {
    return;
  }

  // If already in progress, wait for it
  if (inProgressChecks.has(appName)) {
    await inProgressChecks.get(appName);
    return;
  }

  const checkPromise = (async () => {
    cached.status = 'checking';
    availabilityCache.set(appName, cached); // Optimistic UI update

    const startTime = Date.now();
    try {
      try {
         await axios.head(baseUrl, { timeout: PLATFORM_CONFIG.HEALTH_TIMEOUT_MS });
         cached.status = 'healthy';
         cached.last_failure_reason = undefined;
      } catch (headError: any) {
         if (headError.response) {
            const status = headError.response.status;
            if ((status >= 200 && status < 400) || status === 401 || status === 403 || status === 405) {
               // Authorized/Unauthorized but reachable or Method Not Allowed
               cached.status = 'healthy';
               cached.last_failure_reason = undefined;
            } else {
               cached.status = 'offline';
               cached.last_failure_reason = `HTTP ${status}`;
            }
         } else {
             throw headError;
         }
      }
      
      const duration = Date.now() - startTime;
      cached.response_time_ms = duration;
      cached.last_checked_at = new Date();
      await saveAvailabilityToDB(appName, cached);
    } catch (error: any) {
       cached.status = 'offline';
       cached.response_time_ms = null;
       cached.last_checked_at = new Date();
       cached.last_failure_reason = error.message;
       await saveAvailabilityToDB(appName, cached);
    }
  })();

  inProgressChecks.set(appName, checkPromise);
  
  try {
    await checkPromise;
  } finally {
    inProgressChecks.delete(appName);
  }
}

export async function lazyCheckAllAvailability() {
  const appsToCheck = TRACKED_APPS.filter(app => app.enabled && app.base_url);
  
  // Implement concurrency limiter
  const maxConcurrency = PLATFORM_CONFIG.MAX_CONCURRENT_CHECKS;
  const running: Promise<void>[] = [];
  
  for (const app of appsToCheck) {
    const p = checkAvailability(app.name, app.base_url).finally(() => {
      running.splice(running.indexOf(p), 1);
    });
    running.push(p);
    
    if (running.length >= maxConcurrency) {
      await Promise.race(running);
    }
  }
  
  await Promise.allSettled(running);
}
