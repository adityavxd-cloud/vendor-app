const express = require('express');
const authRoutes = require('./routes/auth');
const vendorRoutes = require('./routes/vendor');
const serviceRoutes = require('./routes/services');
const locationRoutes = require('./routes/location');
const dashboardRoutes = require('./routes/dashboard');
const vendorController = require('./controllers/vendorController');
const { authRequired } = require('./middleware/auth');

const app = express();

app.disable('x-powered-by');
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

const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
