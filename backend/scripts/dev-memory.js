// Development helper: runs the backend against an in-memory MongoDB instance
// so the app can be tested without installing MongoDB locally.
// Data is NOT persisted between restarts.
const { MongoMemoryServer } = require('mongodb-memory-server');

async function main() {
  const mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('swift_secretary_dev');
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-not-for-production';
  process.env.PORT = process.env.PORT || '5001';
  process.env.NODE_ENV = process.env.NODE_ENV || 'development';
  console.log(`In-memory MongoDB: ${process.env.MONGODB_URI}`);
  require('../server');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
