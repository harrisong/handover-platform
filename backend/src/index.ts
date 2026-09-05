import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { initializeFirebase } from './middleware/auth.js';
import { initializeDb } from './db/index.js';
import facilityRoutes from './routes/facility.js';
import templateRoutes from './routes/template.js';
import handoverRoutes from './routes/handover.js';
import authRoutes from './routes/auth.js';
import drugInteractionRoutes from './routes/drug-interaction.js';

dotenv.config();

function getCorsOrigin() {
  const configured = process.env.CORS_ORIGIN;
  if (configured) return configured;

  const isDev = process.env.NODE_ENV !== 'production';
  if (isDev) {
    // In development, allow localhost and 127.0.0.1 on any port
    return function (origin: string | undefined, callback: Function) {
      if (!origin) return callback(null, true);
      try {
        const url = new URL(origin);
        if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
          return callback(null, true);
        }
      } catch {}
      callback(null, true);
    };
  }

  return '*';
}

const app = express();
const PORT = process.env.PORT || 8080;

// --- Middleware ---
app.use(helmet());
app.use(cors({
  origin: getCorsOrigin(),
  credentials: true,
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// --- Health Check ---
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- API Routes ---
app.use('/api/facilities', facilityRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/handovers', handoverRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/drug-interactions', drugInteractionRoutes);

// --- Root ---
app.get('/', (_req, res) => {
  res.json({
    name: 'Nurse Handover Platform',
    version: '1.0.0',
    description: 'Multi-tenant nurse shift handover platform with Google Cloud FHIR integration',
    endpoints: {
      facilities: '/api/facilities',
      templates: '/api/templates',
      handovers: '/api/handovers',
      health: '/health',
    },
  });
});

// --- Error Handler ---
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

async function main() {
  // Initialize Firebase (for auth) — optional, falls back to dev mode
  initializeFirebase();

  // Initialize SQLite (for local fallback / facility config) — optional
  try {
    await initializeDb();
    console.log('SQLite initialized (local store)');
  } catch (e) {
    console.warn('SQLite init skipped:', (e as Error).message);
  }

  app.listen(PORT, () => {
    console.log(`Nurse Handover Backend listening on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

main().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

export default app;
