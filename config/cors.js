// Central CORS configuration shared by Express and Socket.IO.
const DEFAULT_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
];

const parseOrigins = () => {
  const raw = process.env.CLIENT_URLS || process.env.CLIENT_URL || '';
  const fromEnv = raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

  // The deployed frontend and API usually share one host (backend serves the
  // built SPA), so the request origin is already same-origin and needs no CORS.
  const origins = [...new Set([...fromEnv, ...DEFAULT_ORIGINS])];
  return origins;
};

const allowedOrigins = parseOrigins();

const isOriginAllowed = (origin) => {
  if (!origin) return true; // curl / server-to-server / same-origin
  const normalized = origin.replace(/\/$/, '');
  if (allowedOrigins.includes('*')) return true;
  if (allowedOrigins.includes(normalized)) return true;
  // Allow Vercel preview deployments when explicitly enabled.
  if (process.env.ALLOW_VERCEL_PREVIEWS === 'true' && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)) {
    return true;
  }
  // Allow the service's own public Render URL (same-origin requests include it).
  if (process.env.RENDER_EXTERNAL_URL && normalized === process.env.RENDER_EXTERNAL_URL.replace(/\/$/, '')) {
    return true;
  }
  return false;
};

const corsOptions = {
  origin(origin, callback) {
    // Never throw here: a rejected origin simply receives no CORS headers and
    // the browser blocks the response, while same-origin/curl traffic still works.
    callback(null, isOriginAllowed(origin));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

module.exports = { allowedOrigins, isOriginAllowed, corsOptions };
