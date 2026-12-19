import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function createAccessToken(userId, tokenVersion = 0) {
  return jwt.sign({ sub: userId.toString(), tokenVersion }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}

export const SESSION_COOKIE_NAME = 'skillswap_session';

const sessionCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api',
};

export function setSessionCookie(res, token) {
  const payload = jwt.decode(token);
  if (!payload || typeof payload !== 'object' || typeof payload.exp !== 'number') {
    throw new Error('Cannot set a session cookie without a token expiration.');
  }

  res.cookie(SESSION_COOKIE_NAME, token, {
    ...sessionCookieOptions,
    maxAge: Math.max(0, payload.exp * 1000 - Date.now()),
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions);
}
