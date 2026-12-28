import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '../config/env';
import { verifyAccessToken } from '../middleware/auth';
import { Message } from '../models/Message';
import { Notification } from '../models/Quest';
import { Session } from '../models/Session';

let io: SocketIOServer | null = null;
const onlineSockets = new Map<string, Set<string>>();

export function getRoomId(userA: string, userB: string): string {
  return [userA, userB].sort().join('__');
}

export function isUserOnline(userId: string): boolean {
  return (onlineSockets.get(userId)?.size ?? 0) > 0;
}

export function getOnlineUserIds(): string[] {
  return Array.from(onlineSockets.keys());
}

export async function createAndEmitNotification(params: {
  userId: string;
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}) {
  const notif = await Notification.create({
    userId: params.userId,
    type: params.type,
    title: params.title,
    message: params.message,
    metadata: params.metadata ?? {},
  });
  if (io) {
    io.to(`user:${params.userId}`).emit('notification:new', notif);
  }
  return notif;
}

export function initSocket(server: http.Server): SocketIOServer {
  const origins = env.CLIENT_ORIGIN.split(',').map((s) => s.trim());
  io = new SocketIOServer(server, {
    cors: {
      origin: origins.includes('*') ? true : origins,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (token) {
      try {
        const user = verifyAccessToken(token);
        socket.data.userId = user.userId;
      } catch {
        // allow anonymous socket
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string | undefined;
    if (userId) {
      socket.join(`user:${userId}`);
      if (!onlineSockets.has(userId)) {
        onlineSockets.set(userId, new Set());
      }
      onlineSockets.get(userId)!.add(socket.id);
      io?.emit('presence:update', { onlineUserIds: getOnlineUserIds() });
    }

    socket.on('chat:join', ({ peerId }: { peerId: string }) => {
      if (!userId || !peerId) return;
      socket.join(`chat:${getRoomId(userId, peerId)}`);
    });

    socket.on(
      'chat:send',
      async (payload: { receiverId: string; content: string; kind?: 'TEXT' | 'CODE'; language?: string }) => {
        if (!userId || !payload.receiverId || !payload.content?.trim()) return;
        const roomId = getRoomId(userId, payload.receiverId);
        const msg = await Message.create({
          roomId,
          senderId: userId,
          receiverId: payload.receiverId,
          kind: payload.kind ?? 'TEXT',
          content: payload.content.trim(),
          language: payload.language,
          readBy: [userId],
        });
        const populated = await msg.populate('senderId', 'name');
        io?.to(`chat:${roomId}`).emit('chat:message', populated);
        io?.to(`user:${payload.receiverId}`).emit('chat:message', populated);
      }
    );

    socket.on('chat:typing', ({ receiverId, isTyping }: { receiverId: string; isTyping: boolean }) => {
      if (!userId || !receiverId) return;
      const roomId = getRoomId(userId, receiverId);
      socket.to(`chat:${roomId}`).emit('chat:typing', { senderId: userId, isTyping });
    });

    socket.on('session:notes:join', ({ sessionId }: { sessionId: string }) => {
      if (!userId || !sessionId) return;
      socket.join(`session:${sessionId}`);
    });

    socket.on(
      'session:notes:update',
      async ({ sessionId, sharedNotes }: { sessionId: string; sharedNotes: string }) => {
        if (!userId || !sessionId) return;
        await Session.updateOne(
          { _id: sessionId, $or: [{ mentorId: userId }, { learnerId: userId }] },
          { $set: { sharedNotes } }
        );
        socket.to(`session:${sessionId}`).emit('session:notes:synced', { sessionId, sharedNotes });
      }
    );

    socket.on('disconnect', () => {
      if (userId && onlineSockets.has(userId)) {
        const set = onlineSockets.get(userId)!;
        set.delete(socket.id);
        if (set.size === 0) {
          onlineSockets.delete(userId);
        }
        io?.emit('presence:update', { onlineUserIds: getOnlineUserIds() });
      }
    });
  });

  return io;
}
