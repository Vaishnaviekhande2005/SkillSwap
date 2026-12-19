import { Router } from 'express';
import Skill from '../models/Skill.js';
import ExchangeRequest from '../models/ExchangeRequest.js';
import User from '../models/User.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { skillSchema } from '../validators/schemas.js';
import { CATEGORIES, LEVELS } from '../utils/skillOptions.js';

const router = Router();

router.get('/mine', authenticate, async (req, res) => {
  const skills = await Skill.find({ userId: req.user.id, archivedAt: null }).sort({ createdAt: -1 });
  res.json({ skills });
});

router.get('/', async (req, res) => {
  const search = String(req.query.search ?? req.query.q ?? '').trim();
  const { category, level } = req.query;
  if (search.length > 100) {
    return res.status(400).json({ message: 'Search query must be 100 characters or fewer' });
  }
  if (category && !CATEGORIES.includes(category)) {
    return res.status(400).json({ message: 'Invalid category filter' });
  }
  if (level && !LEVELS.includes(level)) {
    return res.status(400).json({ message: 'Invalid level filter' });
  }

  const filter = { archivedAt: null };
  if (category) filter.category = category;
  if (level) filter.level = level;

  let skills;
  if (search) {
    const [matchingSkills, matchingUsers] = await Promise.all([
      Skill.find({ ...filter, $text: { $search: search } })
        .sort({ createdAt: -1 })
        .limit(100),
      User.find({ $text: { $search: search } })
        .select('_id')
        .limit(100),
    ]);
    const teacherSkills = matchingUsers.length
      ? await Skill.find({ ...filter, userId: { $in: matchingUsers.map((user) => user._id) } })
        .sort({ createdAt: -1 })
        .limit(100)
      : [];
    const uniqueSkills = new Map(
      [...matchingSkills, ...teacherSkills].map((skill) => [skill.id, skill])
    );
    skills = [...uniqueSkills.values()]
      .sort((left, right) => right.createdAt - left.createdAt)
      .slice(0, 100);
  } else {
    skills = await Skill.find(filter).sort({ createdAt: -1 }).limit(100);
  }

  res.json({ skills });
});

router.get('/:id', async (req, res) => {
  const skill = await Skill.findOne({ _id: req.params.id, archivedAt: null });
  if (!skill) return res.status(404).json({ message: 'Skill not found' });
  return res.json({ skill });
});

router.post('/', authenticate, validate(skillSchema), async (req, res) => {
  const skill = await Skill.create({ ...req.body, userId: req.user.id });
  res.status(201).json({ skill });
});

router.patch('/:id', authenticate, validate(skillSchema), async (req, res) => {
  const skill = await Skill.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id, archivedAt: null },
    { $set: req.body },
    { returnDocument: 'after', runValidators: true }
  );
  if (!skill) return res.status(404).json({ message: 'Skill not found' });
  return res.json({ skill });
});

router.delete('/:id', authenticate, async (req, res) => {
  const skill = await Skill.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id, archivedAt: null },
    { $set: { archivedAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (!skill) return res.status(404).json({ message: 'Skill not found' });
  const pendingRequests = await ExchangeRequest.updateMany(
    { skillId: skill.id, status: 'pending' },
    { $set: { status: 'rejected', resolutionReason: 'skill_archived' } }
  );
  return res.json({
    message: 'Skill archived',
    pendingRequestsClosed: pendingRequests.modifiedCount,
  });
});

export default router;
