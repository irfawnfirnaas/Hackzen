// Load environment configurations
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const app = require('./app');
const connectDB = require('./config/db');

// Catch uncaught exceptions globally before any execution
process.on('uncaughtException', (err) => {
  console.error('💥 Uncaught Exception! Shutting down server...');
  console.error(err.name, err.message, err.stack);
  process.exit(1);
});

// Connect to Database
connectDB();

// Bind Server Port
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`🚀 EduVision API Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  console.log(`📑 Swagger Documentation available at http://localhost:${PORT}/api-docs`);
});

// Handle unhandled promise rejections globally
process.on('unhandledRejection', (err) => {
  console.error('💥 Unhandled Rejection! Shutting down server gracefully...');
  console.error(err.name, err.message);
  server.close(() => {
    process.exit(1);
  });
});
