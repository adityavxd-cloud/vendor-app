const app = require('./app');
const { connectDatabase, mongoose } = require('./config/db');
const { seedServices } = require('./services/seedServices');

// Vercel serverless entry: keep a single mongoose connection across warm
// invocations and connect lazily on cold starts.
let dbPromise = null;

function ensureDatabase() {
  if (mongoose.connection.readyState === 1) return dbPromise || Promise.resolve();
  if (!dbPromise) {
    dbPromise = connectDatabase()
      .then(() => seedServices())
      .catch((error) => {
        dbPromise = null;
        throw error;
      });
  }
  return dbPromise;
}

module.exports = async function handler(req, res) {
  try {
    await ensureDatabase();
  } catch (error) {
    console.error('Database connection failed:', error.message);
    return res.status(503).json({ success: false, message: 'Database unavailable' });
  }
  return app(req, res);
};
