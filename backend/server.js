const app = require('./src/app');
const env = require('./src/config/env');
const { connectDatabase } = require('./src/config/db');
const { seedServices } = require('./src/services/seedServices');

async function main() {
  await connectDatabase();
  await seedServices();

  app.listen(env.port, () => {
    console.log(`Swift Secretary backend listening on http://localhost:${env.port}`);
    console.log(`Environment: ${env.nodeEnv}`);
  });
}

main().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
