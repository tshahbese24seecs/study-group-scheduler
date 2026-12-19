import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

import { loadUser } from './middleware/auth.js';
import { requireCsrfHeader } from './middleware/csrf.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import apiRouter from './routes/index.js';
import { env } from './config/env.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  // Helmet with a permissive CSP (so Vite dev served from another origin still
  // works). In production the client is served from this origin, so default
  // self-only applies.
  app.use(
    helmet({
      contentSecurityPolicy: env.isProduction ? undefined : false,
      crossOriginEmbedderPolicy: false
    })
  );
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());
  app.use(loadUser);

  // Health check — mounted before CSRF so uptime pings don't need the header.
  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  app.use('/api', requireCsrfHeader, apiRouter);
  app.use('/api', notFound);

  // Serve the built client in production (and locally after `npm run build`).
  serveClient(app);

  app.use(errorHandler);
  return app;
}

function serveClient(app) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const dist = path.resolve(here, '..', '..', 'client', 'dist');
  const indexFile = path.join(dist, 'index.html');
  if (!fs.existsSync(indexFile)) return;

  app.use(express.static(dist));
  // SPA fallback — Express 5 uses the named-wildcard syntax below.
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(indexFile);
  });
}
