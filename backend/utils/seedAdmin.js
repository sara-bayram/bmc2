const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');

async function ensureSeedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) return;
  const exists = await Admin.findOne({ email: email.toLowerCase() });
  if (exists) return;
  const hash = await bcrypt.hash(password, 10);
  await Admin.create({
    first_name: process.env.SEED_ADMIN_FIRST_NAME || 'System',
    last_name: process.env.SEED_ADMIN_LAST_NAME || 'Admin',
    email: email.toLowerCase(),
    password: hash,
  });
  console.log('Seed admin created:', email);
}

module.exports = { ensureSeedAdmin };
