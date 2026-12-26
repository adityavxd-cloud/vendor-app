// Creates (or promotes) an admin user. Run once:
//   node scripts/create-admin.js admin@example.com "Admin Name" "Password@123"
// Requires MONGODB_URI + JWT_SECRET env (uses backend/.env).
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const User = require('../src/models/User');
const env = require('../src/config/env');

async function main() {
  const [email, name, password] = process.argv.slice(2);
  if (!email || !name || !password || password.length < 8) {
    console.error('Usage: node scripts/create-admin.js <email> <name> <password(min 8)>');
    process.exit(1);
  }
  await mongoose.connect(env.mongoUri);
  const normalized = email.toLowerCase();
  let user = await User.findOne({ email: normalized });
  if (user) {
    user.role = 'admin';
    user.name = name;
    user.passwordHash = password;
    user.isActive = true;
    await user.save();
    console.log(`Admin updated: ${normalized}`);
  } else {
    user = await User.create({ name, email: normalized, passwordHash: password, role: 'admin' });
    console.log(`Admin created: ${normalized}`);
  }
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
