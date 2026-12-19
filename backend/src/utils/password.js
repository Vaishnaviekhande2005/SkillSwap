import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';

export const BCRYPT_SALT_ROUNDS = env.BCRYPT_SALT_ROUNDS;

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
}

export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}
