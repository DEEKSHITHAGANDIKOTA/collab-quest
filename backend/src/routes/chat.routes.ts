import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/errorHandler';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { Message } from '../models/Message';
import { User } from '../models/User';
import { getRoomId, isUserOnline } from '../services/socket.service';

const router = Router();

router.get(
  '/conversations',
  requireAuth,
  asyncHandler(async (req, res) => {
    const uid = req.user!.userId;
    const msgs = await Message.find({
      $or: [{ senderId: uid }, { receiverId: uid }],
    })
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    const peerMap = new Map<string, { lastMessage: unknown; unreadCount: number }>();
    for (const m of msgs) {
      const peerId = String(m.senderId) === uid ? String(m.receiverId) : String(m.senderId);
      const isUnread =
        String(m.receiverId) === uid && !m.readBy.some((id) => String(id) === uid);
      if (!peerMap.has(peerId)) {
        peerMap.set(peerId, { lastMessage: m, unreadCount: isUnread ? 1 : 0 });
      } else if (isUnread) {
        peerMap.get(peerId)!.unreadCount += 1;
      }
    }

    const peerIds = Array.from(peerMap.keys());
    const peers = await User.find({ _id: { $in: peerIds } })
      .select('name skillsOffered avgRating')
      .lean();

    const items = peers.map((p) => ({
      peer: { ...p, online: isUserOnline(String(p._id)) },
      ...peerMap.get(String(p._id))!,
    }));

    res.json({ items });
  })
);

router.get(
  '/messages/:peerId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const uid = req.user!.userId;
    const peerId = String(req.params.peerId);
    const roomId = getRoomId(uid, peerId);

    // Mark incoming messages as read
    await Message.updateMany(
      { roomId, receiverId: uid, readBy: { $ne: uid } },
      { $addToSet: { readBy: uid } }
    );

    const messages = await Message.find({ roomId })
      .populate('senderId', 'name')
      .sort({ createdAt: 1 })
      .limit(100)
      .lean();

    res.json({ items: messages });
  })
);

router.post(
  '/messages/:peerId',
  requireAuth,
  validateBody(
    z.object({
      content: z.string().min(1).max(2000),
      kind: z.enum(['TEXT', 'CODE']).default('TEXT'),
      language: z.string().max(30).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const uid = req.user!.userId;
    const peerId = String(req.params.peerId);
    const roomId = getRoomId(uid, peerId);

    const msg = await Message.create({
      roomId,
      senderId: uid,
      receiverId: peerId,
      kind: req.body.kind,
      content: req.body.content,
      language: req.body.language,
      readBy: [uid],
    });
    const populated = await msg.populate('senderId', 'name');
    res.status(201).json({ message: populated });
  })
);

export default router;
