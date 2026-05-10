export const PLATFORM_CONFIG = {
  // Intervals & Timeouts
  STALE_THRESHOLD_MINUTES: 10080, // 7 days (7 * 24 * 60) - metrics older than this are structurally stale
  AVAILABILITY_CACHE_MINUTES: 15,
  HEALTH_TIMEOUT_MS: 3000,
  
  // Concurrency & Retries
  MAX_RETRIES: 3,
  MAX_CONCURRENT_CHECKS: 3,
};
