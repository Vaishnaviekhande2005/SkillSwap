import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import ExchangeRequest from '../models/ExchangeRequest.js';
import Skill from '../models/Skill.js';
import User from '../models/User.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { validate } from '../middleware/validate.js';
import {
  adminAccountStatusSchema,
  adminLoginSchema,
  adminRequestsQuerySchema,
  adminSkillsQuerySchema,
  adminUsersQuerySchema,
} from '../validators/schemas.js';
import { clearSessionCookie, createAccessToken, setSessionCookie } from '../utils/auth.js';
import { verifyPassword } from '../utils/password.js';

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again later.' },
});

function parseQuery(schema, query, res) {
  const parsed = schema.safeParse(query);
  if (!parsed.success) {
    res.status(400).json({
      message: 'Invalid query parameters',
      errors: parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return null;
  }
  return parsed.data;
}

function pageResult(items, total, page, limit) {
  return {
    items,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.post('/auth/login', loginLimiter, validate(adminLoginSchema), async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password +tokenVersion');
  if (!user || !(await verifyPassword(req.body.password, user.password)) || user.isActive === false) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  if (user.role !== 'admin') {
    return res.status(403).json({ message: 'Administrator access required' });
  }

  setSessionCookie(res, createAccessToken(user.id, user.tokenVersion ?? 0));
  return res.json({ user: user.toJSON() });
});

router.get('/auth/me', authenticate, requireAdmin, (req, res) => {
  res.json({ user: req.user.toJSON() });
});

router.post('/auth/logout', authenticate, requireAdmin, async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $inc: { tokenVersion: 1 } });
  clearSessionCookie(res);
  res.json({ message: 'Signed out.' });
});

router.use(authenticate, requireAdmin);

router.get('/dashboard', async (_req, res) => {
  const [
    totalUsers,
    activeUsers,
    listedSkills,
    archivedSkills,
    totalRequests,
    pendingRequests,
    acceptedRequests,
    rejectedRequests,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: { $ne: false } }),
    Skill.countDocuments({ archivedAt: null }),
    Skill.countDocuments({ archivedAt: { $ne: null } }),
    ExchangeRequest.countDocuments(),
    ExchangeRequest.countDocuments({ status: 'pending' }),
    ExchangeRequest.countDocuments({ status: 'accepted' }),
    ExchangeRequest.countDocuments({ status: 'rejected' }),
  ]);

  res.json({
    stats: {
      totalUsers,
      activeUsers,
      listedSkills,
      archivedSkills,
      totalRequests,
      pendingRequests,
      acceptedRequests,
      rejectedRequests,
    },
  });
});

router.get('/users', async (req, res) => {
  const query = parseQuery(adminUsersQuerySchema, req.query, res);
  if (!query) return;

  const filter = {};
  if (query.status === 'active') filter.isActive = { $ne: false };
  if (query.status === 'inactive') filter.isActive = false;
  if (query.search) {
    filter.$or = [
      { $text: { $search: query.search } },
      { email: { $regex: `^${escapeRegex(query.search.toLowerCase())}` } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('name email role isActive bio location avatarColor joinedAt')
      .sort({ joinedAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    User.countDocuments(filter),
  ]);

  res.json(pageResult(users, total, query.page, query.limit));
});

router.get('/users/:id', async (req, res) => {
  const user = await User.findById(req.params.id)
    .select('name email role isActive bio location avatarColor joinedAt notificationPreferences');
  if (!user) return res.status(404).json({ message: 'User not found' });
  return res.json({ user });
});

router.patch('/users/:id/status', validate(adminAccountStatusSchema), async (req, res) => {
  const { isActive } = req.body;
  if (!isActive && req.params.id === req.user.id) {
    return res.status(400).json({ message: 'You cannot deactivate your own account' });
  }

  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ message: 'User not found' });
  if (!isActive && target.role === 'admin') {
    return res.status(409).json({ message: 'Administrator accounts cannot be deactivated here' });
  }
  if (target.isActive === isActive) return res.json({ user: target });

  const update = { $set: { isActive } };
  if (!isActive) update.$inc = { tokenVersion: 1 };
  const user = await User.findOneAndUpdate(
    { _id: target.id },
    update,
    { returnDocument: 'after', runValidators: true }
  ).select('name email role isActive bio location avatarColor joinedAt');

  return res.json({ user });
});

router.get('/skills', async (req, res) => {
  const query = parseQuery(adminSkillsQuerySchema, req.query, res);
  if (!query) return;

  const filter = {};
  if (query.status === 'listed') filter.archivedAt = null;
  if (query.status === 'archived') filter.archivedAt = { $ne: null };
  if (query.search) filter.$text = { $search: query.search };

  const [skills, total] = await Promise.all([
    Skill.find(filter)
      .populate('userId', 'name email')
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    Skill.countDocuments(filter),
  ]);

  const items = skills.map((skill) => ({
    ...skill.toJSON(),
    owner: skill.userId?.toJSON() ?? null,
  }));
  res.json(pageResult(items, total, query.page, query.limit));
});

router.patch('/skills/:id/archive', async (req, res) => {
  const skill = await Skill.findOneAndUpdate(
    { _id: req.params.id, archivedAt: null },
    { $set: { archivedAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (!skill) {
    const exists = await Skill.exists({ _id: req.params.id });
    return res.status(exists ? 409 : 404).json({
      message: exists ? 'This skill is already archived' : 'Skill not found',
    });
  }

  const pendingRequests = await ExchangeRequest.updateMany(
    { skillId: skill.id, status: 'pending' },
    { $set: { status: 'rejected', resolutionReason: 'skill_archived' } }
  );
  return res.json({
    skill,
    pendingRequestsClosed: pendingRequests.modifiedCount,
  });
});

router.get('/requests', async (req, res) => {
  const query = parseQuery(adminRequestsQuerySchema, req.query, res);
  if (!query) return;

  const filter = query.status === 'all' ? {} : { status: query.status };
  const [requests, total] = await Promise.all([
    ExchangeRequest.find(filter)
      .populate('skillId')
      .populate('fromUserId', 'name email')
      .populate('toUserId', 'name email')
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    ExchangeRequest.countDocuments(filter),
  ]);

  const items = requests.map((request) => ({
    request: request.toJSON(),
    skill: request.skillId?.toJSON() ?? null,
    requester: request.fromUserId?.toJSON() ?? null,
    recipient: request.toUserId?.toJSON() ?? null,
  }));
  return res.json(pageResult(items, total, query.page, query.limit));
});

export default router;
