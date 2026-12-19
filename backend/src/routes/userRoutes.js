import { Router } from 'express';
import User from '../models/User.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { notificationPreferencesSchema, profileSchema } from '../validators/schemas.js';

const router = Router();

router.get('/public', async (_req, res) => {
  const [users, total] = await Promise.all([
    User.find()
      .select('name location avatarColor joinedAt')
      .sort({ joinedAt: -1 })
      .limit(100),
    User.countDocuments(),
  ]);
  res.json({ users, total });
});

router.use(authenticate);

router.get('/me', (req, res) => {
  res.json({ user: req.user.toJSON() });
});

router.patch('/me', validate(profileSchema), async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: req.body },
    { returnDocument: 'after', runValidators: true }
  );
  res.json({ user: user.toJSON() });
});

router.get('/me/notification-preferences', (req, res) => {
  res.json({ preferences: req.user.notificationPreferences });
});

router.patch('/me/notification-preferences', validate(notificationPreferencesSchema), async (req, res) => {
  const updates = Object.fromEntries(
    Object.entries(req.body).map(([key, value]) => [`notificationPreferences.${key}`, value])
  );
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );
  if (!user) return res.status(404).json({ message: 'User not found' });
  return res.json({ preferences: user.notificationPreferences });
});

router.get('/', async (req, res) => {
  const users = await User.find({ _id: { $ne: req.user.id } })
    .select('name location avatarColor joinedAt')
    .sort({ joinedAt: -1 })
    .limit(50);
  res.json({ users });
});

export default router;
