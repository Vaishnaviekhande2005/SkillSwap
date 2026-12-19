import mongoose from 'mongoose';
import { connectDatabase } from '../src/config/db.js';
import User from '../src/models/User.js';

const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim();
const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

try {
  if (!name || name.length < 2 || name.length > 80) {
    throw new Error('BOOTSTRAP_ADMIN_NAME must be 2 to 80 characters.');
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new Error('BOOTSTRAP_ADMIN_EMAIL must be a valid email address.');
  }
  if (!password || password.length < 12 || password.length > 128) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must be 12 to 128 characters.');
  }

  await connectDatabase();
  if (await User.exists({ role: 'admin' })) {
    throw new Error('An administrator already exists; bootstrap is a one-time operation.');
  }
  if (await User.exists({ email })) {
    throw new Error('That email is already registered; no account was changed.');
  }

  const admin = await User.create({ name, email, password, role: 'admin' });
  console.info(`Initial administrator created for ${admin.email}. Remove bootstrap credentials from the environment.`);
} catch (error) {
  console.error(`Unable to create initial administrator: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}
