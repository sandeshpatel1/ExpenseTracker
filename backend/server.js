require('dotenv').config();

const dns = require('dns');

// Fix MongoDB Atlas SRV DNS resolution
dns.setServers(['8.8.8.8', '1.1.1.1']);

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const rateLimit = require('express-rate-limit');

const connectDB = require('./src/config/db');
const { errorHandler, notFound } = require('./src/middleware/errorHandler');
const { auditWriteActions } = require('./src/middleware/auditLogger');

// Routes
const authRoutes = require('./src/routes/authRoutes');
const companyRoutes = require('./src/routes/companyRoutes');
const userRoutes = require('./src/routes/userRoutes');
const impersonationRoutes = require('./src/routes/impersonationRoutes');
const entryRoutes = require('./src/routes/entryRoutes');
const expenseRoutes = require('./src/routes/expenseRoutes');
const trashRoutes = require('./src/routes/trashRoutes');

const app = express();

// --------------------------------------------------
// Core Middleware
// --------------------------------------------------

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || '*',
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(mongoSanitize());

// Sees every request's final outcome (req.user, query params, response
// status) once the whole chain has run - logs superadmin write actions
// made while managing a center. Must be mounted before the routers below so
// its res.on('finish') listener is registered before any response sends.
app.use(auditWriteActions);

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// --------------------------------------------------
// Rate Limiting
// --------------------------------------------------

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts, please try again later.',
  },
});

app.use('/api/auth', authLimiter);

// --------------------------------------------------
// Health Check
// --------------------------------------------------

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'API is running',
  });
});

// --------------------------------------------------
// API Routes
// --------------------------------------------------

app.use('/api/auth', authRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/users', userRoutes);
app.use('/api/impersonation', impersonationRoutes);
app.use('/api/entries', entryRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/trash', trashRoutes);

// --------------------------------------------------
// 404 + Error Handler
// These MUST be registered last
// --------------------------------------------------

app.use(notFound);
app.use(errorHandler);

// --------------------------------------------------
// Start Server
// --------------------------------------------------

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(
        `Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
      );
    });
  })
  .catch((error) => {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  });

module.exports = app;