import { Router } from 'express';
import ExchangeRequest from '../models/ExchangeRequest.js';
import Skill from '../models/Skill.js';
import User from '../models/User.js';

const router = Router();

router.get('/', async (_req, res) => {
  const [memberCount, skillCount, activeExchanges] = await Promise.all([
    User.countDocuments(),
    Skill.countDocuments({ archivedAt: null }),
    ExchangeRequest.countDocuments({ status: 'accepted' }),
  ]);
  res.json({ memberCount, skillCount, activeExchanges });
});

export default router;
