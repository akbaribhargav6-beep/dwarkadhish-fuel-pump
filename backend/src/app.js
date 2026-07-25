const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');

const env = require('./config/env');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { uploadRoot } = require('./middleware/upload');

const authRoutes = require('./modules/auth/auth.routes');
const userRoutes = require('./modules/users/users.routes');
const shiftRoutes = require('./modules/shifts/shifts.routes');
const tankRoutes = require('./modules/tanks/tanks.routes');
const nozzleRoutes = require('./modules/nozzles/nozzles.routes');
const attendanceRoutes = require('./modules/attendance/attendance.routes');
const customerRoutes = require('./modules/customers/customers.routes');
const dailyEntryRoutes = require('./modules/dailyEntries/dailyEntries.routes');
const dayBookRoutes = require('./modules/dayBook/dayBook.routes');
const inventoryRoutes = require('./modules/inventory/inventory.routes');
const dashboardRoutes = require('./modules/dashboard/dashboard.routes');
const reportsRoutes = require('./modules/reports/reports.routes');
const logsRoutes = require('./modules/logs/logs.routes');
const notificationsRoutes = require('./modules/notifications/notifications.routes');
const settingsRoutes = require('./modules/settings/settings.routes');
const expensesRoutes = require('./modules/expenses/expenses.routes');

const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(env.nodeEnv === 'development' ? 'dev' : 'combined'));

const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 1000 });
app.use('/api', apiLimiter);

app.use('/uploads', express.static(uploadRoot));

app.get('/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.get('/', (req, res) => res.json({ name: 'Dwarkadhish Fuel Station ERP API', version: '1.0.0' }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/shifts', shiftRoutes);
app.use('/api/tanks', tankRoutes);
app.use('/api/nozzles', nozzleRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/daily-entries', dailyEntryRoutes);
app.use('/api/day-book', dayBookRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/logs', logsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/expenses', expensesRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
