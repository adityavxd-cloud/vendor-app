const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const authRoutes = require('./routes/auth');
const vendorRoutes = require('./routes/vendor');
const serviceRoutes = require('./routes/services');
const locationRoutes = require('./routes/location');
const dashboardRoutes = require('./routes/dashboard');
const employeeRoutes = require('./routes/employee');
const adminRoutes = require('./routes/admin');
const vendorController = require('./controllers/vendorController');
const { authRequired } = require('./middleware/auth');

const app = express();

app.disable('x-powered-by');
app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser clients (no Origin) and configured/dev origins.
    if (!origin || env.corsOrigins.includes(origin) || /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: false,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Authenticated file downloads for uploaded photos/documents.
app.get('/api/files/:filename', authRequired, vendorController.serveFile);

app.get('/api/health', (_req, res) => res.json({ success: true, status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/vendor', vendorRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/location', locationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/employee', employeeRoutes);
app.use('/api/admin', adminRoutes);

const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
