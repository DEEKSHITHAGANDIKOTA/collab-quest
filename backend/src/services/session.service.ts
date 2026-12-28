import crypto from 'crypto';
import { AppError } from '../middleware/errorHandler';
import { Quest, Review } from '../models/Quest';
import { ReminderJob } from '../models/ReminderJob';
import { Session } from '../models/Session';
import { User } from '../models/User';
import { createAndEmitNotification } from './socket.service';

export async function bookSession(
  learnerId: string,
  input: {
    mentorId: string;
    skillTopic: string;
    title: string;
    scheduledStart: string;
    durationMinutes?: number;
  }
) {
  if (learnerId === input.mentorId) {
    throw new AppError('You cannot book a session with yourself', 400, 'SELF_BOOKING');
  }

  const start = new Date(input.scheduledStart);
  if (Number.isNaN(start.getTime())) {
    throw new AppError('Invalid scheduledStart date', 400, 'INVALID_DATE');
  }
  const durationMs = (input.durationMinutes ?? 60) * 60 * 1000;
  const end = new Date(start.getTime() + durationMs);

  const mentor = await User.findById(input.mentorId);
  if (!mentor) {
    throw new AppError('Mentor not found', 404, 'MENTOR_NOT_FOUND');
  }

  // Check slot conflicts before charging credits
  const conflict = await Session.findOne({
    status: { $in: ['CONFIRMED', 'IN_PROGRESS'] },
    $or: [{ mentorId: input.mentorId }, { learnerId }],
    scheduledStart: { $lt: end },
    scheduledEnd: { $gt: start },
  });

  if (conflict) {
    throw new AppError(
      'Time slot conflicts with an existing confirmed session.',
      409,
      'SLOT_CONFLICT'
    );
  }

  // Atomic credit debit ($gte: 1 guard prevents negative balance under concurrency)
  const debitedLearner = await User.findOneAndUpdate(
    { _id: learnerId, credits: { $gte: 1 } },
    { $inc: { credits: -1 } },
    { new: true }
  );

  if (!debitedLearner) {
    throw new AppError(
      'Insufficient Skill Credits. Teach a session to earn more credits!',
      409,
      'INSUFFICIENT_CREDITS'
    );
  }

  const roomCode = crypto.randomBytes(4).toString('hex');
  const meetingLink = `https://meet.jit.si/CollabQuest-${roomCode}`;

  const session = await Session.create({
    mentorId: input.mentorId,
    learnerId,
    skillTopic: input.skillTopic,
    title: input.title,
    scheduledStart: start,
    scheduledEnd: end,
    creditsCost: 1,
    status: 'CONFIRMED',
    meetingLink,
  });

  // Schedule persistent 24h & 15m reminder jobs for both participants
  const now = Date.now();
  const reminderOffsets: Array<{ kind: '24H_BEFORE' | '15M_BEFORE'; ms: number }> = [
    { kind: '24H_BEFORE', ms: 24 * 60 * 60 * 1000 },
    { kind: '15M_BEFORE', ms: 15 * 60 * 1000 },
  ];

  const reminderDocs = [];
  for (const offset of reminderOffsets) {
    const runAt = new Date(start.getTime() - offset.ms);
    if (runAt.getTime() > now) {
      reminderDocs.push(
        { sessionId: session._id, userId: input.mentorId, kind: offset.kind, runAt },
        { sessionId: session._id, userId: learnerId, kind: offset.kind, runAt }
      );
    }
  }
  if (reminderDocs.length > 0) {
    await ReminderJob.insertMany(reminderDocs);
  }

  await createAndEmitNotification({
    userId: input.mentorId,
    type: 'SESSION_BOOKED',
    title: 'New Skill Session Booked!',
    message: `${debitedLearner.name} booked "${input.title}" (${input.skillTopic}).`,
    metadata: { sessionId: session.id },
  });

  return session.populate([
    { path: 'mentorId', select: 'name email skillsOffered avgRating' },
    { path: 'learnerId', select: 'name email' },
  ]);
}

async function syncQuestBadges(userId: string) {
  const user = await User.findById(userId);
  if (!user) return;
  const quests = await Quest.find({});
  let xpGain = 0;
  const newBadges: string[] = [];

  for (const q of quests) {
    if (user.badges.includes(q.rewardBadge)) continue;
    const progress =
      q.targetType === 'TEACH'
        ? user.sessionsTaught
        : q.targetType === 'LEARN'
        ? user.sessionsLearned
        : user.sessionsTaught + user.sessionsLearned;

    if (progress >= q.targetCount) {
      user.badges.push(q.rewardBadge);
      xpGain += q.rewardXp;
      newBadges.push(q.rewardBadge);
    }
  }

  if (xpGain > 0) {
    user.xp += xpGain;
    await user.save();
    await createAndEmitNotification({
      userId: user.id,
      type: 'QUEST_COMPLETED',
      title: 'Quest Completed!',
      message: `Unlocked badge(s): ${newBadges.join(', ')} (+${xpGain} XP)!`,
    });
  }
}

export async function completeSession(actorId: string, sessionId: string) {
  const session = await Session.findOneAndUpdate(
    {
      _id: sessionId,
      status: { $in: ['CONFIRMED', 'IN_PROGRESS'] },
      $or: [{ mentorId: actorId }, { learnerId: actorId }],
    },
    { $set: { status: 'COMPLETED', completedAt: new Date() } },
    { new: true }
  );

  if (!session) {
    throw new AppError('Active session not found or already completed', 404, 'SESSION_NOT_ELIGIBLE');
  }

  // Cancel any remaining reminders
  await ReminderJob.updateMany(
    { sessionId: session._id, status: 'PENDING' },
    { $set: { status: 'CANCELLED' } }
  );

  // Award mentor +1 Skill Credit & +50 XP; learner +30 XP
  await User.updateOne(
    { _id: session.mentorId },
    { $inc: { credits: session.creditsCost, xp: 50, sessionsTaught: 1 } }
  );
  await User.updateOne(
    { _id: session.learnerId },
    { $inc: { xp: 30, sessionsLearned: 1 } }
  );

  await syncQuestBadges(String(session.mentorId));
  await syncQuestBadges(String(session.learnerId));

  await createAndEmitNotification({
    userId: String(session.mentorId),
    type: 'CREDIT_EARNED',
    title: 'Session Completed · +1 Skill Credit!',
    message: `Earned +1 Skill Credit and +50 XP for teaching "${session.title}".`,
    metadata: { sessionId: session.id },
  });

  return session;
}

export async function cancelSession(actorId: string, sessionId: string) {
  const session = await Session.findOneAndUpdate(
    {
      _id: sessionId,
      status: 'CONFIRMED',
      $or: [{ mentorId: actorId }, { learnerId: actorId }],
    },
    { $set: { status: 'CANCELLED' } },
    { new: true }
  );

  if (!session) {
    throw new AppError('Confirmed session not found', 404, 'SESSION_NOT_FOUND');
  }

  // Refund credit to learner
  await User.updateOne({ _id: session.learnerId }, { $inc: { credits: session.creditsCost } });
  await ReminderJob.updateMany(
    { sessionId: session._id, status: 'PENDING' },
    { $set: { status: 'CANCELLED' } }
  );

  const otherId =
    String(session.mentorId) === actorId ? String(session.learnerId) : String(session.mentorId);
  await createAndEmitNotification({
    userId: otherId,
    type: 'SESSION_CANCELLED',
    title: 'Session Cancelled',
    message: `"${session.title}" was cancelled. Credits refunded to learner.`,
  });

  return session;
}

export async function submitSessionReview(
  reviewerId: string,
  sessionId: string,
  input: { rating: number; endorsedSkill?: string; comment?: string }
) {
  const session = await Session.findById(sessionId);
  if (!session) {
    throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');
  }
  if (session.status !== 'COMPLETED') {
    throw new AppError('Complete the session before reviewing', 409, 'SESSION_NOT_COMPLETED');
  }

  const isMentor = String(session.mentorId) === reviewerId;
  const isLearner = String(session.learnerId) === reviewerId;
  if (!isMentor && !isLearner) {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }
  const revieweeId = isMentor ? String(session.learnerId) : String(session.mentorId);

  const review = await Review.create({
    sessionId,
    reviewerId,
    revieweeId,
    rating: input.rating,
    endorsedSkill: input.endorsedSkill,
    comment: input.comment ?? '',
  });

  // Recalculate rating and increment skill endorsement count
  const stats = await Review.aggregate([
    { $match: { revieweeId: review.revieweeId } },
    { $group: { _id: '$revieweeId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const avgRating = Number((stats[0]?.avg ?? input.rating).toFixed(2));
  const totalReviews = stats[0]?.count ?? 1;

  await User.updateOne({ _id: revieweeId }, { $set: { avgRating, totalReviews } });

  if (input.endorsedSkill) {
    await User.updateOne(
      { _id: revieweeId, 'skillsOffered.name': input.endorsedSkill },
      { $inc: { 'skillsOffered.$.endorsements': 1, xp: 15 } }
    );
  }

  return review;
}

export function buildIcsInvite(session: {
  id: string;
  title: string;
  skillTopic: string;
  scheduledStart: Date;
  scheduledEnd: Date;
  meetingLink: string;
}): string {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Collab Quest//Skill Exchange//EN',
    'BEGIN:VEVENT',
    `UID:${session.id}@collabquest.app`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(new Date(session.scheduledStart))}`,
    `DTEND:${fmt(new Date(session.scheduledEnd))}`,
    `SUMMARY:Collab Quest: ${session.title} (${session.skillTopic})`,
    `DESCRIPTION:Join session room: ${session.meetingLink}`,
    `LOCATION:${session.meetingLink}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
