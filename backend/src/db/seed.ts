import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db';
import { Message } from '../models/Message';
import { Notification, Quest, Review } from '../models/Quest';
import { ReminderJob } from '../models/ReminderJob';
import { Session } from '../models/Session';
import { User } from '../models/User';
import { getRoomId } from '../services/socket.service';

export async function seedIfEmpty() {
  const userCount = await User.countDocuments();
  if (userCount > 0) return;

  const passwordHash = await bcrypt.hash('Demo@1234', 10);

  // 1. Weekly Quests
  await Quest.insertMany([
    {
      code: 'FIRST_MENTOR',
      title: 'Community Mentor',
      description: 'Teach at least 1 peer skill-exchange session.',
      targetType: 'TEACH',
      targetCount: 1,
      rewardXp: 100,
      rewardBadge: 'Community Mentor',
    },
    {
      code: 'CURIOUS_LEARNER',
      title: 'Lifelong Learner',
      description: 'Complete 2 learning sessions with community peers.',
      targetType: 'LEARN',
      targetCount: 2,
      rewardXp: 120,
      rewardBadge: 'Lifelong Learner',
    },
    {
      code: 'COLLAB_CHAMPION',
      title: 'Collab Champion',
      description: 'Complete 5 total skill-exchange sessions (teach or learn).',
      targetType: 'TOTAL_SESSIONS',
      targetCount: 5,
      rewardXp: 250,
      rewardBadge: 'Collab Champion',
    },
    {
      code: 'SENIOR_GUIDE',
      title: 'Master Guide',
      description: 'Teach 5 mentorship sessions with high learner ratings.',
      targetType: 'TEACH',
      targetCount: 5,
      rewardXp: 400,
      rewardBadge: 'Master Guide',
    },
  ]);

  // 2. Demo & Community Users (Simulating active 100+ user hub)
  const coreUsers = await User.insertMany([
    {
      name: 'Deekshitha G',
      email: 'alex@collabquest.dev',
      passwordHash,
      bio: 'Full-stack engineer teaching Spring Boot & React. Looking to sharpen System Design and Docker/Kubernetes.',
      skillsOffered: [
        { name: 'Spring Boot', level: 'ADVANCED', endorsements: 9 },
        { name: 'React', level: 'ADVANCED', endorsements: 11 },
        { name: 'PostgreSQL', level: 'INTERMEDIATE', endorsements: 5 },
      ],
      skillsWanted: ['System Design', 'Docker', 'GraphQL'],
      credits: 4,
      xp: 460,
      streakWeeks: 4,
      badges: ['Early Explorer', 'Community Mentor'],
      sessionsTaught: 4,
      sessionsLearned: 2,
      avgRating: 4.9,
      totalReviews: 6,
    },
    {
      name: 'Aarav Sharma',
      email: 'aarav@collabquest.dev',
      passwordHash,
      bio: 'Platform engineer helping peers with System Design, Docker, and Distributed Caching. Want to learn React + TypeScript.',
      skillsOffered: [
        { name: 'System Design', level: 'ADVANCED', endorsements: 14 },
        { name: 'Docker', level: 'ADVANCED', endorsements: 10 },
        { name: 'Redis', level: 'INTERMEDIATE', endorsements: 6 },
      ],
      skillsWanted: ['React', 'Spring Boot', 'UI/UX'],
      credits: 5,
      xp: 620,
      streakWeeks: 5,
      badges: ['Early Explorer', 'Community Mentor', 'Collab Champion'],
      sessionsTaught: 6,
      sessionsLearned: 3,
      avgRating: 4.85,
      totalReviews: 9,
    },
    {
      name: 'Priya Nair',
      email: 'priya@collabquest.dev',
      passwordHash,
      bio: 'Frontend & Figma lead. Happy to trade UI/UX and GraphQL sessions for Java & DSA mock interviews.',
      skillsOffered: [
        { name: 'UI/UX', level: 'ADVANCED', endorsements: 12 },
        { name: 'GraphQL', level: 'INTERMEDIATE', endorsements: 5 },
        { name: 'TypeScript', level: 'ADVANCED', endorsements: 8 },
      ],
      skillsWanted: ['Java', 'DSA', 'Spring Boot'],
      credits: 3,
      xp: 340,
      streakWeeks: 3,
      badges: ['Early Explorer', 'Community Mentor'],
      sessionsTaught: 3,
      sessionsLearned: 2,
      avgRating: 4.8,
      totalReviews: 5,
    },
    {
      name: 'Vikram Patel',
      email: 'vikram@collabquest.dev',
      passwordHash,
      bio: 'Competitive programmer & ML engineer. Teaching DSA, Python, and PyTorch in exchange for Cloud & React.',
      skillsOffered: [
        { name: 'DSA', level: 'ADVANCED', endorsements: 16 },
        { name: 'Python', level: 'ADVANCED', endorsements: 11 },
        { name: 'PyTorch', level: 'INTERMEDIATE', endorsements: 4 },
      ],
      skillsWanted: ['React', 'Docker', 'AWS'],
      credits: 6,
      xp: 710,
      streakWeeks: 6,
      badges: ['Early Explorer', 'Community Mentor', 'Master Guide'],
      sessionsTaught: 7,
      sessionsLearned: 2,
      avgRating: 4.95,
      totalReviews: 11,
    },
    {
      name: 'Sneha Reddy',
      email: 'sneha@collabquest.dev',
      passwordHash,
      bio: 'Cloud & DevOps mentor teaching AWS, Terraform, and CI/CD pipelines.',
      skillsOffered: [
        { name: 'AWS', level: 'ADVANCED', endorsements: 9 },
        { name: 'CI/CD', level: 'ADVANCED', endorsements: 7 },
        { name: 'Linux', level: 'INTERMEDIATE', endorsements: 4 },
      ],
      skillsWanted: ['Python', 'PostgreSQL', 'System Design'],
      credits: 4,
      xp: 390,
      streakWeeks: 2,
      badges: ['Early Explorer', 'Community Mentor'],
      sessionsTaught: 3,
      sessionsLearned: 1,
      avgRating: 4.75,
      totalReviews: 4,
    },
    {
      name: 'Rohan Verma',
      email: 'rohan@collabquest.dev',
      passwordHash,
      bio: 'Backend developer focused on Node.js, MongoDB aggregations, and REST security.',
      skillsOffered: [
        { name: 'Node.js', level: 'ADVANCED', endorsements: 8 },
        { name: 'MongoDB', level: 'ADVANCED', endorsements: 9 },
        { name: 'Socket.IO', level: 'INTERMEDIATE', endorsements: 3 },
      ],
      skillsWanted: ['Spring Boot', 'TypeScript', 'Docker'],
      credits: 3,
      xp: 280,
      streakWeeks: 2,
      badges: ['Early Explorer'],
      sessionsTaught: 2,
      sessionsLearned: 2,
      avgRating: 4.7,
      totalReviews: 4,
    },
  ]);

  // Seed 18 additional active community members for realistic leaderboard & search depth
  const extraTopics = [
    ['Java', 'Spring Boot', 'DSA'],
    ['React', 'Next.js', 'Tailwind'],
    ['Python', 'FastAPI', 'OpenCV'],
    ['SQL', 'PostgreSQL', 'System Design'],
    ['Docker', 'Kubernetes', 'AWS'],
    ['UI/UX', 'Figma', 'TypeScript'],
  ];
  const extraUsers = [];
  for (let i = 1; i <= 18; i++) {
    const pair = extraTopics[i % extraTopics.length];
    const nextPair = extraTopics[(i + 1) % extraTopics.length];
    extraUsers.push({
      name: `Peer Mentor ${i}`,
      email: `peer${i}@collabquest.dev`,
      passwordHash,
      bio: `Active peer learner exchanging ${pair[0]} & ${pair[1]} for ${nextPair[0]}.`,
      skillsOffered: [
        { name: pair[0], level: 'INTERMEDIATE' as const, endorsements: (i % 5) + 1 },
        { name: pair[1], level: 'BEGINNER' as const, endorsements: i % 3 },
      ],
      skillsWanted: [nextPair[0], nextPair[2]],
      credits: 2 + (i % 4),
      xp: 120 + i * 18,
      streakWeeks: 1 + (i % 4),
      badges: ['Early Explorer'],
      sessionsTaught: i % 4,
      sessionsLearned: (i + 1) % 3,
      avgRating: Number((4.4 + (i % 6) * 0.1).toFixed(2)),
      totalReviews: 2 + (i % 5),
    });
  }
  await User.insertMany(extraUsers);

  const [demoUser, aarav, priya] = coreUsers;

  // 3. Seed an upcoming CONFIRMED session (with pending reminders!) and a COMPLETED session
  const tomorrow = new Date(Date.now() + 26 * 60 * 60 * 1000);
  const tomorrowEnd = new Date(tomorrow.getTime() + 60 * 60 * 1000);

  const upcomingSession = await Session.create({
    mentorId: aarav._id,
    learnerId: demoUser._id,
    skillTopic: 'System Design',
    title: 'Rate Limiter & Distributed Cache Architecture Deep Dive',
    scheduledStart: tomorrow,
    scheduledEnd: tomorrowEnd,
    creditsCost: 1,
    status: 'CONFIRMED',
    meetingLink: 'https://meet.jit.si/CollabQuest-SysDesign-101',
    sharedNotes:
      '# System Design Session\n- Token Bucket vs Sliding Window\n- Redis Lua atomic scripts\n- Consistent Hashing ring',
  });

  await ReminderJob.insertMany([
    {
      sessionId: upcomingSession._id,
      userId: demoUser._id,
      kind: '24H_BEFORE',
      runAt: new Date(tomorrow.getTime() - 24 * 60 * 60 * 1000),
    },
    {
      sessionId: upcomingSession._id,
      userId: demoUser._id,
      kind: '15M_BEFORE',
      runAt: new Date(tomorrow.getTime() - 15 * 60 * 1000),
    },
  ]);

  const pastStart = new Date(Date.now() - 48 * 60 * 60 * 1000);
  const pastEnd = new Date(pastStart.getTime() + 60 * 60 * 1000);
  const pastSession = await Session.create({
    mentorId: demoUser._id,
    learnerId: priya._id,
    skillTopic: 'Spring Boot',
    title: 'Spring Security JWT & Role-Based Auth Walkthrough',
    scheduledStart: pastStart,
    scheduledEnd: pastEnd,
    creditsCost: 1,
    status: 'COMPLETED',
    meetingLink: 'https://meet.jit.si/CollabQuest-SpringJWT',
    completedAt: pastEnd,
  });

  await Review.create({
    sessionId: pastSession._id,
    reviewerId: priya._id,
    revieweeId: demoUser._id,
    rating: 5,
    endorsedSkill: 'Spring Boot',
    comment: 'Super clear explanation of JWT filter chains and refresh token rotation!',
  });

  // 4. Seed real-time chat history between Demo User and Aarav
  const roomId = getRoomId(demoUser.id, aarav.id);
  await Message.insertMany([
    {
      roomId,
      senderId: aarav._id,
      receiverId: demoUser._id,
      kind: 'TEXT',
      content: 'Hey! Excited for our System Design exchange tomorrow. Want me to cover Redis rate limiting first?',
      readBy: [aarav._id, demoUser._id],
    },
    {
      roomId,
      senderId: demoUser._id,
      receiverId: aarav._id,
      kind: 'TEXT',
      content: 'Yes please! And right after that I can walk you through React Query optimistic updates.',
      readBy: [demoUser._id, aarav._id],
    },
    {
      roomId,
      senderId: aarav._id,
      receiverId: demoUser._id,
      kind: 'CODE',
      language: 'ts',
      content: 'const key = `ratelimit:${userId}:${Math.floor(Date.now() / 60000)}`;',
      readBy: [aarav._id],
    },
  ]);

  await Notification.create({
    userId: demoUser._id,
    type: 'SESSION_REMINDER',
    title: 'Upcoming Session Scheduled',
    message: 'Your System Design session with Aarav Sharma is confirmed with 24h & 15m reminders.',
    metadata: { sessionId: upcomingSession.id },
  });

  console.log('Seeded Collab Quest community (24 users, quests, sessions, reminders, chat).');
}

if (require.main === module) {
  connectDB()
    .then(() => seedIfEmpty())
    .then(async () => {
      await disconnectDB();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed error:', err);
      await disconnectDB();
      process.exit(1);
    });
}
