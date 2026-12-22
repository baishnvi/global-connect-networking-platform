require('dotenv').config();

const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const connectDB = require('./config/db');
const connectCloudinary = require('./config/cloudinary');
const { corsOptions, allowedOrigins } = require('./config/cors');
const { app, httpServer } = require('./config/socket');

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

// Render (and most PaaS providers) terminate TLS at a proxy.
app.set('trust proxy', 1);
app.disable('x-powered-by');

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Uploaded files (used when Cloudinary is not configured)
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir, { maxAge: '7d' }));

// ---------------------------------------------------------------------------
// Health check (useful for Render health checks and deployment verification)
// ---------------------------------------------------------------------------
app.get('/api/health', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: 'ok',
    env: NODE_ENV,
    db: states[mongoose.connection.readyState] || 'unknown',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// ---------------------------------------------------------------------------
// API routes
// ---------------------------------------------------------------------------
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/posts', require('./routes/postRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/jobs', require('./routes/jobRoutes'));
app.use('/api/search', require('./routes/searchRoutes'));

// Unknown API route -> JSON 404 (never fall through to the SPA HTML)
app.use('/api', (req, res) => {
  res.status(404).json({ message: `API route not found: ${req.method} ${req.originalUrl}` });
});

// ---------------------------------------------------------------------------
// Serve the built React app (single-service deployment on Render)
// ---------------------------------------------------------------------------
const frontendDist = path.join(__dirname, 'frontend', 'dist');
const indexHtml = path.join(frontendDist, 'index.html');

if (fs.existsSync(indexHtml)) {
  app.use(express.static(frontendDist, { index: false, maxAge: isProduction ? '1h' : 0 }));
  // SPA fallback for client-side routes (excluding API/uploads).
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    return res.sendFile(indexHtml);
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      message: 'Global Connect API is running.',
      health: '/api/health',
      hint: 'Build the frontend with `npm run build` to serve the app from this server.',
    });
  });
}

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------
// 404 for anything else
app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

// Central error handler
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image is too large (max 5 MB)' : err.message;
    return res.status(400).json({ message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid identifier' });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors)[0]?.message || 'Invalid input' });
  }

  console.error('Unhandled error:', err);
  return res.status(err.status || 500).json({
    message: isProduction ? 'Internal server error' : err.message || 'Internal server error',
  });
});

// ---------------------------------------------------------------------------
// Startup
// ---------------------------------------------------------------------------
const start = async () => {
  if (!process.env.JWT_SECRET) {
    console.error('FATAL: JWT_SECRET is not set. Authentication cannot work without it.');
    process.exit(1);
  }
  if (!process.env.MONGO_URI) {
    console.error('FATAL: MONGO_URI is not set. The API cannot start without a database.');
    process.exit(1);
  }

  try {
    await connectDB();
  } catch (error) {
    console.error('FATAL: MongoDB connection failed:', error.message);
    process.exit(1);
  }

  connectCloudinary();
  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    console.warn('Cloudinary is not configured - uploaded images will be stored in ./uploads (ephemeral on Render).');
  }

  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT} (${NODE_ENV})`);
    console.log(`CORS allowed origins: ${allowedOrigins.join(', ')}`);
    if (fs.existsSync(indexHtml)) console.log('Serving frontend from frontend/dist');
  });
};

// Fail loudly instead of hanging on unhandled rejections.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  process.exit(1);
});

start();

module.exports = app;
