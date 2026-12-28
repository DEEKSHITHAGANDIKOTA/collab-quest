import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { User } from '../models/User';
import {
  loginUser,
  refreshAuthTokens,
  registerUser,
  revokeRefreshToken,
  sanitizeUser,
} from '../services/auth.service';

const router = Router();

const skillSchema = z.object({
  name: z.string().min(1).max(60),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).default('INTERMEDIATE'),
  endorsements: z.number().int().min(0).default(0),
});

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  bio: z.string().max(400).optional(),
  skillsOffered: z.array(skillSchema).optional(),
  skillsWanted: z.array(z.string()).optional(),
});

router.post(
  '/register',
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const result = await registerUser(req.body);
    res.status(201).json(result);
  })
);

router.post(
  '/login',
  validateBody(z.object({ email: z.string().email(), password: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    const result = await loginUser(req.body.email, req.body.password);
    res.json(result);
  })
);

router.post(
  '/refresh',
  validateBody(z.object({ refreshToken: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    const tokens = await refreshAuthTokens(req.body.refreshToken);
    res.json(tokens);
  })
);

router.post(
  '/logout',
  requireAuth,
  asyncHandler(async (req, res) => {
    await revokeRefreshToken(req.user!.userId, req.body?.refreshToken);
    res.json({ success: true });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user!.userId);
    if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    res.json({ user: sanitizeUser(user) });
  })
);

router.patch(
  '/me',
  requireAuth,
  validateBody(
    z.object({
      name: z.string().min(2).max(100).optional(),
      bio: z.string().max(400).optional(),
      timezone: z.string().max(60).optional(),
      skillsOffered: z.array(skillSchema).optional(),
      skillsWanted: z.array(z.string()).optional(),
      availability: z
        .array(
          z.object({
            day: z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
            startHour: z.number().int().min(0).max(23),
            endHour: z.number().int().min(1).max(24),
          })
        )
        .optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const user = await User.findByIdAndUpdate(
      req.user!.userId,
      { $set: req.body },
      { new: true }
    );
    if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    res.json({ user: sanitizeUser(user) });
  })
);

export default router;
