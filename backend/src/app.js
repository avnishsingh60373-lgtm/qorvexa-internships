const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const { uploadsDir } = require('./middleware/upload');
const { csrfTokenHandler, verifyCsrf } = require('./middleware/csrf');
const { globalApiLimiter } = require('./middleware/rateLimit');
const { observabilityMiddleware } = require('./middleware/observability');
const brotliMiddleware = require('./middleware/compress');
const wafGuard = require('./middleware/wafGuard');
const { handleRazorpayWebhook } = require('./services/paymentGateway');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const studentRoutes = require('./routes/student');
const adminRoutes = require('./routes/admin');

const app = express();
app.set('trust proxy', 1);
app.use(observabilityMiddleware);
app.use(wafGuard);
app.use(brotliMiddleware);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    noSniff: true,
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || origin === env.frontendUrl) return callback(null, true);
      if (
        env.nodeEnv !== 'production' &&
        /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+):3000$/.test(
          origin
        )
      ) {
        return callback(null, true);
      }
      const corsErr = new Error('Not allowed by CORS');
      corsErr.status = 403;
      return callback(corsErr);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
  })
);

// Razorpay webhook MUST use raw body for HMAC verification and runs outside CSRF
app.post(
  '/api/webhooks/razorpay',
  globalApiLimiter,
  express.raw({ type: 'application/json', limit: '256kb' }),
  async (req, res, next) => {
    try {
      const signature = req.headers['x-razorpay-signature'];
      const result = await handleRazorpayWebhook(req.body, signature);
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  }
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Serve uploaded UPI QR and signature images (non-SVG image files only, cached 7 days)
app.use(
  '/uploads',
  express.static(uploadsDir, { dotfiles: 'ignore', index: false, maxAge: '7d', etag: true })
);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Qorvexa Internships API' });
});

app.use('/api', globalApiLimiter);

app.get('/api/csrf-token', csrfTokenHandler);

// Enforce CSRF on all mutating /api requests
app.use('/api', verifyCsrf);

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/admin', adminRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

app.use(errorHandler);

module.exports = app;
