
const mongoose = require('mongoose');
const env = require('./env');

const connectDatabase = async () => {
  try {
    await mongoose.connect(env.mongoUri);

    console.log('MongoDB Connected Successfully!');
    console.log(`Database: ${mongoose.connection.name}`);
  } catch (error) {
    console.error('MongoDB Connection Failed:', error.message);
    throw error;
  }
};

module.exports = { connectDatabase };
