import express from 'express';
import dotenv from 'dotenv';
import metricsRouter from './routes/metrics.js';
import { initScheduler } from './services/scheduler.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());

// Routes
app.use('/api/metrics', metricsRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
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
    app.use(viteServer.middlewares);
  });
} else {
  import('path').then((path) => {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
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
