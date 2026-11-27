const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/blogsphere';
    const conn = await mongoose.connect(mongoURI);
    console.log(`[Database] MongoDB connected successfully: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`[Database Error]: Failed to connect to MongoDB - ${error.message}`);
    // Do not exit process in development so server can still serve mock/status responses if needed
    return null;
  }
};

module.exports = connectDB;
