import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { requireAuth } from '../middleware/auth';
import { Notification } from '../models/Quest';

const router = Router();

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await Notification.find({ userId: req.user!.userId })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    res.json({ items });
  })
);

router.post(
  '/read-all',
  requireAuth,
  asyncHandler(async (req, res) => {
    await Notification.updateMany(
      { userId: req.user!.userId, isRead: false },
      { $set: { isRead: true } }
    );
    res.json({ success: true });
  })
);

export default router;
