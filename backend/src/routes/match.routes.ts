import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { optionalAuth } from '../middleware/auth';
import { findSkillMatches, getLeaderboard } from '../services/match.service';

const router = Router();

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const items = await findSkillMatches(req.user?.userId, {
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
      skill: typeof req.query.skill === 'string' ? req.query.skill : undefined,
      level: typeof req.query.level === 'string' ? req.query.level : undefined,
    });
    res.json({ items, total: items.length });
  })
);

router.get(
  '/leaderboard',
  asyncHandler(async (_req, res) => {
    const items = await getLeaderboard();
    res.json({ items });
  })
);

export default router;
