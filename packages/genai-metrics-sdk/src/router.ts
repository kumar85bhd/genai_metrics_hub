import express, { Router, Request, Response } from 'express';
import { MetricsResponseBuilder } from './builder.js';

export type MetricsProviderContext = {
  from: string;
  to: string;
};

export type FetchMetricsHandler = (context: MetricsProviderContext) => Promise<Record<string, number>>;

export function createMetricsRouter(builder: MetricsResponseBuilder, fetchHandler: FetchMetricsHandler): Router {
  const router = express.Router();

  router.get('/', async (req: Request, res: Response) => {
    const { from, to } = req.query;

    if (!from || !to) {
      res.status(400).json({ error: 'Missing from or to parameters' });
      return;
    }

    try {
      const rawMetrics = await fetchHandler({ 
        from: from as string, 
        to: to as string 
      });
      
      const response = builder.build(from as string, to as string, rawMetrics);
      res.json(response);
    } catch (err: any) {
      console.error('Metrics fetch error:', err);
      res.status(500).json({ error: 'Failed to generate metrics', details: err.message });
    }
  });
  
  router.get('/config', (req: Request, res: Response) => {
     res.status(501).json({ message: "Auto-discovery config endpoint not implemented yet" });
  });

  return router;
}
