import User from '../models/User.js';
import { clearSessionCookie, SESSION_COOKIE_NAME, verifyAccessToken } from '../utils/auth.js';

export async function authenticate(req, res, next) {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (!token) {
    return next(Object.assign(new Error('Authentication required'), { statusCode: 401 }));
  }

  try {
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub).select('+tokenVersion');
    if (!user) {
      return next(Object.assign(new Error('Authentication required'), { statusCode: 401 }));
    }
    if (user.isActive === false) {
      clearSessionCookie(res);
      return next(Object.assign(new Error('This account is inactive'), { statusCode: 401 }));
    }
    if (payload.tokenVersion !== (user.tokenVersion ?? 0)) {
      return next(Object.assign(new Error('Invalid or expired token'), { statusCode: 401 }));
    }
    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(Object.assign(new Error('Invalid or expired token'), { statusCode: 401 }));
    }
    return next(error);
  }
}
