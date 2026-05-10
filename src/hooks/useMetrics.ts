import { useState, useEffect, useCallback } from 'react';
import { DashboardData } from '../types';

export function useMetrics(from: string, to: string, seedCounter?: number) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(`/api/hub/metrics?from=${from}&to=${to}`);
      if (!resp.ok) {
        throw new Error('Failed to fetch metrics');
      }
      const json = await resp.json();
      setData(json);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics, seedCounter]);

  return { data, loading, error, refetch: fetchMetrics };
}
