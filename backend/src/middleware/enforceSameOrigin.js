import { env } from '../config/env.js';

export function enforceSameOrigin(req, res, next) {
  const origin = req.get('origin');
  if (origin && origin !== env.CLIENT_ORIGIN) {
    return res.status(403).json({ message: 'Request origin is not allowed' });
  }
  return next();
}
