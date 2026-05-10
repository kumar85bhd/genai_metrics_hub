import express from 'express';
import dotenv from 'dotenv';
import metricsRouter from './routes/metrics.js';
import { initScheduler } from './services/scheduler.js';
import { litellmRouter } from './routes/litellm.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use((req, res, next) => {
  console.log(`[REQ] ${req.method} ${req.url}`);
  next();
});

// Routes
app.use('/api/hub/metrics', metricsRouter);
app.use('/api/litellm', litellmRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Redirect root to /genai-metric/hub globally
app.get('/', (req, res) => {
  res.redirect('/genai-metric/hub');
});

// Root path info
// (removed, let Vite handle root)

// Vite middleware for development or static serving for production
if (process.env.NODE_ENV !== 'production') {
  import('vite').then(async (vite) => {
    const viteServer = await vite.createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    // Let vite handle the base path defined in vite.config.ts
    app.use(viteServer.middlewares);
  });
} else {
  import('path').then((path) => {
    const distPath = path.resolve(process.cwd(), 'dist');
    // Map base path for production
    app.use('/genai-metric', express.static(distPath));
    app.get(/\/genai-metric\/.*/, (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  });
}

// Start scheduler
initScheduler();

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
  console.log('Press Ctrl+C to stop');
});
