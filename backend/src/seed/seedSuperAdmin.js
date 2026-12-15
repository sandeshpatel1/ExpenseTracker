/**
 * Run once: npm run seed:superadmin
 * Creates the platform superadmin (signs in with just the username, no @company).
 * Reads SUPERADMIN_USERNAME / SUPERADMIN_PASSWORD from .env
 */
require('dotenv').config();
require('dns').setServers(['8.8.8.8', '1.1.1.1']);
const connectDB = require('../config/db');
const User = require('../models/User');

(async () => {
  await connectDB();
  const username = (process.env.SUPERADMIN_USERNAME || 'superadmin').toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD;
  if (!password || password.length < 8) {
    console.error('Set SUPERADMIN_PASSWORD (8+ characters) in .env first');
    process.exit(1);
  }
  if (await User.findOne({ company: null, username })) {
    console.log(`Superadmin already exists: ${username}`);
    process.exit(0);
  }
  await User.create({ name: 'Platform Superadmin', username, password, role: 'superadmin', company: null });
  console.log(`Superadmin created: ${username}`);
  process.exit(0);
})();
