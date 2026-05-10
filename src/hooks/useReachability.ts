import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

export type AvailabilityStatus = 'healthy' | 'offline' | 'checking' | 'unknown';

export interface AppAvailability {
  status: AvailabilityStatus;
  last_checked_at: string | null;
  response_time_ms: number | null;
  last_failure_reason?: string;
}

export function useReachability() {
  const [availability, setAvailability] = useState<Record<string, AppAvailability>>({});
  const [loading, setLoading] = useState(true);

  const checkAvailability = useCallback(async () => {
    try {
      const res = await axios.get('/api/hub/metrics/reachability');
      setAvailability(res.data);
    } catch (e) {
      console.warn('Failed to fetch reachability');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAvailability();
  }, [checkAvailability]);

  return { availability, loading, refetch: checkAvailability };
}
