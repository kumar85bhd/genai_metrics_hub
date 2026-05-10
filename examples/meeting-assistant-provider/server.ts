import express from 'express';
import { MetricsRegistry, MetricsResponseBuilder, createMetricsRouter } from '../../packages/genai-metrics-sdk/src/index.js';

const app = express();
const PORT = 3001;

// 1. Initialize Registry
const registry = new MetricsRegistry();

// 2. Register Metrics
registry.registerMany([
  'meetings_recorded',
  'summaries_generated',
  'mom_generated',
  'errors'
]);

// 3. Initialize Response Builder
const builder = new MetricsResponseBuilder('Meeting Assistant Provider', registry);

// 4. Expose Standardized Metrics Endpoint via Router
app.use(
  '/metrics',
  createMetricsRouter(builder, async ({ from, to }) => {
    // Generate some mock metrics for the given period
    return {
      meetings_recorded: 200,
      summaries_generated: 190,
      mom_generated: 150,
      errors: 4,
      unsupported_metric: 10 // Will be skipped by SDK!
    };
  })
);

if (process.env.RUN_MOCK_PROVIDER === 'true') {
  app.listen(PORT, () => {
    console.log(`Example Meeting Assistant Provider running on http://localhost:${PORT}`);
    console.log(`Metrics endpoint available at http://localhost:${PORT}/metrics?from=2026-04-01&to=2026-04-07`);
  });
}

export default app;
