const Service = require('../models/Service');
const { SERVICE_CATALOG } = require('./serviceCatalog');

async function seedServices() {
  for (const service of SERVICE_CATALOG) {
    await Service.updateOne(
      { id: service.id },
      { $set: { name: service.name, description: service.description, isActive: true } },
      { upsert: true },
    );
  }
  console.log(`Service catalog seeded (${SERVICE_CATALOG.length} services)`);
}

module.exports = { seedServices };

// Allow `node src/services/seedServices.js` for manual seeding.
if (require.main === module) {
  require('../config/db').connectDatabase()
    .then(seedServices)
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
