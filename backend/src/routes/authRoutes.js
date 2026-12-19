import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import User from '../models/User.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from '../validators/schemas.js';
import { clearSessionCookie, createAccessToken, SESSION_COOKIE_NAME, setSessionCookie } from '../utils/auth.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { env } from '../config/env.js';
import { emailConfigured, sendPasswordResetEmail } from '../utils/passwordResetEmail.js';

const router = Router();
const passwordResetTokenTtlMs = 15 * 60 * 1000;
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again later.' },
});
const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many password reset attempts. Please try again later.' },
});

router.get('/me', (req, res, next) => {
  if (!req.cookies?.[SESSION_COOKIE_NAME]) return res.json({ user: null });

  return authenticate(req, res, (error) => {
    if (error?.statusCode === 401) {
      clearSessionCookie(res);
      return res.json({ user: null });
    }
    if (error) return next(error);
    return res.json({ user: req.user.toJSON() });
  });
});

router.post('/register', loginLimiter, validate(registerSchema), async (req, res) => {
  const user = await User.create(req.body);
  const token = createAccessToken(user.id, user.tokenVersion);
  setSessionCookie(res, token);
  res.status(201).json({ user: user.toJSON() });
});

router.post('/login', loginLimiter, validate(loginSchema), async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password +tokenVersion');
  if (
    !user
    || !(await verifyPassword(req.body.password, user.password))
    || user.isActive === false
  ) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const token = createAccessToken(user.id, user.tokenVersion ?? 0);
  setSessionCookie(res, token);
  return res.json({ user: user.toJSON() });
});

router.post('/forgot-password', passwordResetLimiter, validate(forgotPasswordSchema), async (req, res) => {
  if (!emailConfigured) {
    return res.status(503).json({
      message: 'Password reset email is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, and SMTP_FROM.',
    });
  }

  const user = await User.findOne({ email: req.body.email }).select('name email');
  if (!user) {
    return res.json({ message: 'If an account exists for that email, a reset link will be sent.' });
  }

  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + passwordResetTokenTtlMs);
  await User.updateOne(
    { _id: user.id },
    { $set: { passwordResetTokenHash: tokenHash, passwordResetExpiresAt: expiresAt } }
  );

  const resetUrl = new URL('/reset-password', env.CLIENT_ORIGIN);
  resetUrl.searchParams.set('token', token);
  try {
    await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl: resetUrl.toString() });
  } catch (error) {
    await User.updateOne(
      { _id: user.id, passwordResetTokenHash: tokenHash },
      { $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 } }
    );
    console.error('Password reset email delivery failed:', error instanceof Error ? error.message : 'Unknown error');
    return res.status(502).json({ message: 'Unable to send the password reset email. Please try again later.' });
  }

  return res.json({ message: 'If an account exists for that email, a reset link will be sent.' });
});

router.post('/reset-password', passwordResetLimiter, validate(resetPasswordSchema), async (req, res) => {
  const tokenHash = createHash('sha256').update(req.body.token).digest('hex');
  const passwordHash = await hashPassword(req.body.newPassword);
  const user = await User.findOneAndUpdate(
    {
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
    },
    {
      $set: {
        password: passwordHash,
        passwordResetTokenHash: null,
        passwordResetExpiresAt: null,
      },
      $inc: { tokenVersion: 1 },
    },
    { returnDocument: 'after', runValidators: true }
  ).select('_id');

  if (!user) return res.status(400).json({ message: 'This password reset link is invalid or has expired.' });

  clearSessionCookie(res);
  return res.json({ message: 'Password updated. Sign in with your new password.' });
});

router.post('/logout', authenticate, async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $inc: { tokenVersion: 1 } });
  clearSessionCookie(res);
  res.json({ message: 'Signed out.' });
});

export default router;
