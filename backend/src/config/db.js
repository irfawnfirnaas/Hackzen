const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const connStr = process.env.MONGO_URI || 'mongodb://localhost:27017/eduvision_db';
    
    // Configure Mongoose connection options for stability
    const options = {
      autoIndex: true, // Auto-build indexes in dev (disable in production scaling)
    };

    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(connStr, options);

    console.log(`📡 MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
