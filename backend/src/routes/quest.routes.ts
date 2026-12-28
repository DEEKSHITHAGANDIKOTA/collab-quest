import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { optionalAuth } from '../middleware/auth';
import { Quest } from '../models/Quest';
import { User } from '../models/User';

const router = Router();

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const quests = await Quest.find({}).lean();
    const user = req.user ? await User.findById(req.user.userId).lean() : null;

    const items = quests.map((q) => {
      const currentProgress = user
        ? q.targetType === 'TEACH'
          ? user.sessionsTaught
          : q.targetType === 'LEARN'
          ? user.sessionsLearned
          : user.sessionsTaught + user.sessionsLearned
        : 0;
      const completed = user ? user.badges.includes(q.rewardBadge) || currentProgress >= q.targetCount : false;
      return {
        ...q,
        currentProgress: Math.min(q.targetCount, currentProgress),
        completed,
      };
    });

    res.json({ items });
  })
);

export default router;
