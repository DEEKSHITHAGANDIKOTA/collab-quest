import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { ReminderJob } from '../models/ReminderJob';
import { Session } from '../models/Session';
import {
  bookSession,
  buildIcsInvite,
  cancelSession,
  completeSession,
  submitSessionReview,
} from '../services/session.service';

const router = Router();

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const uid = req.user!.userId;
    const sessions = await Session.find({
      $or: [{ mentorId: uid }, { learnerId: uid }],
    })
      .populate('mentorId', 'name email skillsOffered avgRating')
      .populate('learnerId', 'name email')
      .sort({ scheduledStart: -1 })
      .lean();

    const reminders = await ReminderJob.find({ userId: uid }).lean();
    res.json({ items: sessions, reminders });
  })
);

router.post(
  '/',
  requireAuth,
  validateBody(
    z.object({
      mentorId: z.string().min(1),
      skillTopic: z.string().min(2).max(80),
      title: z.string().min(3).max(160),
      scheduledStart: z.string().min(1),
      durationMinutes: z.coerce.number().int().min(30).max(180).default(60),
    })
  ),
  asyncHandler(async (req, res) => {
    const session = await bookSession(req.user!.userId, req.body);
    res.status(201).json({ session });
  })
);

router.post(
  '/:id/complete',
  requireAuth,
  asyncHandler(async (req, res) => {
    const session = await completeSession(req.user!.userId, String(req.params.id));
    res.json({ session });
  })
);

router.post(
  '/:id/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    const session = await cancelSession(req.user!.userId, String(req.params.id));
    res.json({ session });
  })
);

router.post(
  '/:id/review',
  requireAuth,
  validateBody(
    z.object({
      rating: z.coerce.number().int().min(1).max(5),
      endorsedSkill: z.string().max(60).optional(),
      comment: z.string().max(400).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const review = await submitSessionReview(req.user!.userId, String(req.params.id), req.body);
    res.status(201).json({ review });
  })
);

router.get(
  '/:id/ics',
  asyncHandler(async (req, res) => {
    const session = await Session.findById(String(req.params.id));
    if (!session) throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');

    const ics = buildIcsInvite({
      id: session.id,
      title: session.title,
      skillTopic: session.skillTopic,
      scheduledStart: session.scheduledStart,
      scheduledEnd: session.scheduledEnd,
      meetingLink: session.meetingLink,
    });

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="collab-quest-${session.id}.ics"`);
    res.send(ics);
  })
);

export default router;
