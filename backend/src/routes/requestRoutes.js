import { Router } from 'express';
import ExchangeRequest from '../models/ExchangeRequest.js';
import Skill from '../models/Skill.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { requestSchema, requestStatusSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', async (req, res) => {
  const filter = {
    $or: [{ fromUserId: req.user.id }, { toUserId: req.user.id }],
  };
  if (req.query.status) {
    if (!['pending', 'accepted', 'rejected'].includes(req.query.status)) {
      return res.status(400).json({ message: 'Invalid request status filter' });
    }
    filter.status = req.query.status;
  }
  if (req.query.direction === 'incoming') filter.$or = [{ toUserId: req.user.id }];
  else if (req.query.direction === 'outgoing') filter.$or = [{ fromUserId: req.user.id }];
  else if (req.query.direction && req.query.direction !== 'all') {
    return res.status(400).json({ message: 'Direction must be incoming, outgoing or all' });
  }

  const requests = await ExchangeRequest.find(filter)
    .populate('skillId')
    .populate('fromUserId', 'name location avatarColor')
    .populate('toUserId', 'name location avatarColor')
    .sort({ createdAt: -1 })
    .limit(100);

  const results = requests.map((request) => {
    const incoming = request.toUserId.id === req.user.id;
    return {
      ...request.toJSON(),
      direction: incoming ? 'incoming' : 'outgoing',
      skill: request.skillId?.toJSON(),
      otherUser: (incoming ? request.fromUserId : request.toUserId)?.toJSON(),
    };
  });

  return res.json({ requests: results });
});

router.post('/', validate(requestSchema), async (req, res) => {
  const skill = await Skill.findOne({ _id: req.body.skillId, archivedAt: null });
  if (!skill) return res.status(404).json({ message: 'Skill not found' });
  if (skill.userId.toString() === req.user.id) {
    return res.status(400).json({ message: 'You cannot request your own skill' });
  }

  const existing = await ExchangeRequest.findOne({
    skillId: skill.id,
    fromUserId: req.user.id,
    status: 'pending',
  });
  if (existing) {
    return res.status(409).json({ message: 'You already have a pending request for this skill' });
  }

  const exchangeRequest = await ExchangeRequest.create({
    skillId: skill.id,
    fromUserId: req.user.id,
    toUserId: skill.userId,
    message: req.body.message,
  });
  const skillIsStillActive = await Skill.exists({ _id: skill.id, archivedAt: null });
  if (!skillIsStillActive) {
    await ExchangeRequest.updateOne(
      { _id: exchangeRequest.id, status: 'pending' },
      { $set: { status: 'rejected', resolutionReason: 'skill_archived' } }
    );
    return res.status(409).json({ message: 'This skill has been archived' });
  }
  return res.status(201).json({ request: exchangeRequest });
});

router.patch('/:id/status', validate(requestStatusSchema), async (req, res) => {
  const exchangeRequest = await ExchangeRequest.findOneAndUpdate(
    {
      _id: req.params.id,
      toUserId: req.user.id,
      status: 'pending',
    },
    { $set: { status: req.body.status } },
    { returnDocument: 'after', runValidators: true }
  );
  if (exchangeRequest) return res.json({ request: exchangeRequest });

  const existingRequest = await ExchangeRequest.exists({
    _id: req.params.id,
    toUserId: req.user.id,
  });
  if (!existingRequest) return res.status(404).json({ message: 'Exchange request not found' });
  return res.status(409).json({ message: 'This request has already been answered' });
});

export default router;
