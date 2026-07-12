const express = require('express');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');

// Router imports
const authRoutes = require('./routes/auth.routes');
const noteRoutes = require('./routes/note.routes');
const diagramRoutes = require('./routes/diagram.routes');
const chatRoutes = require('./routes/chat.routes');

const app = express();

// 1. Global Middleware Security Stack
app.use(helmet()); // Sets custom security headers

app.use(cors({
  origin: '*', // Allow general connection (configure specific list in production env)
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parser with size limits
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Rate limiting setup
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000, // 15 mins default
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // max 100 requests per IP
  message: {
    success: false,
    message: 'Too many requests from this client. Please try again after 15 minutes.'
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});
app.use('/api', limiter);

// 2. Swagger Documentation Endpoint
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Expose uploaded note files statically
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 3. API Routers
app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/diagrams', diagramRoutes);
app.use('/api/chat', chatRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'UP',
    timestamp: new Date().toISOString()
  });
});

// 4. Handle Route Not Found (404)
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.originalUrl} not found on this server.`
  });
});

// 5. Global Exception Error-Handling Middleware
app.use((err, req, res, next) => {
  console.error('💥 Server Error Exception:', err.stack);
  
  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error.'
  });
});

module.exports = app;
