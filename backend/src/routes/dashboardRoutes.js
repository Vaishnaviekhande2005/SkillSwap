import { Router } from 'express';
import ExchangeRequest from '../models/ExchangeRequest.js';
import Skill from '../models/Skill.js';
import User from '../models/User.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.get('/', authenticate, async (req, res) => {
  const userId = req.user.id;
  const [skillsTaught, pendingIncoming, requestsSent, activeExchanges, memberCount, recentRequests, newMembers] =
    await Promise.all([
      Skill.countDocuments({ userId, archivedAt: null }),
      ExchangeRequest.countDocuments({ toUserId: userId, status: 'pending' }),
      ExchangeRequest.countDocuments({ fromUserId: userId }),
      ExchangeRequest.countDocuments({
        $or: [{ fromUserId: userId }, { toUserId: userId }],
        status: 'accepted',
      }),
      User.countDocuments(),
      ExchangeRequest.find({ $or: [{ fromUserId: userId }, { toUserId: userId }] })
        .populate('skillId')
        .populate('fromUserId', 'name location avatarColor')
        .populate('toUserId', 'name location avatarColor')
        .sort({ createdAt: -1 })
        .limit(6),
      User.find({ _id: { $ne: userId } })
        .select('name location avatarColor joinedAt')
        .sort({ joinedAt: -1 })
        .limit(3),
    ]);

  const recentActivity = recentRequests.map((request) => {
    const incoming = request.toUserId.id === userId;
    return {
      ...request.toJSON(),
      direction: incoming ? 'incoming' : 'outgoing',
      skill: request.skillId?.toJSON(),
      otherUser: (incoming ? request.fromUserId : request.toUserId)?.toJSON(),
    };
  });

  res.json({
    stats: { skillsTaught, pendingIncoming, requestsSent, activeExchanges, memberCount },
    recentActivity,
    newMembers,
  });
});

export default router;
