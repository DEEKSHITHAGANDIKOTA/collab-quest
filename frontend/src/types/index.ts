export interface SkillItem {
  name: string;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  endorsements: number;
}

export interface AvailabilitySlot {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  startHour: number;
  endHour: number;
}

export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  bio: string;
  timezone: string;
  skillsOffered: SkillItem[];
  skillsWanted: string[];
  availability: AvailabilitySlot[];
  credits: number;
  xp: number;
  streakWeeks: number;
  badges: string[];
  sessionsTaught: number;
  sessionsLearned: number;
  avgRating: number;
  totalReviews: number;
}

export interface MatchPeer extends UserProfile {
  online: boolean;
  theyCanTeachMe: string[];
  iCanTeachThem: string[];
  isMutualMatch: boolean;
  matchScore: number;
}

export interface SessionItem {
  _id: string;
  mentorId: { _id: string; name: string; email: string; avgRating?: number };
  learnerId: { _id: string; name: string; email: string };
  skillTopic: string;
  title: string;
  scheduledStart: string;
  scheduledEnd: string;
  creditsCost: number;
  status: 'REQUESTED' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  meetingLink: string;
  sharedNotes: string;
}

export interface ChatMessage {
  _id: string;
  roomId: string;
  senderId: { _id: string; name: string } | string;
  receiverId: string;
  kind: 'TEXT' | 'CODE';
  content: string;
  language?: string;
  createdAt: string;
}

export interface QuestItem {
  _id: string;
  code: string;
  title: string;
  description: string;
  targetType: 'TEACH' | 'LEARN' | 'TOTAL_SESSIONS';
  targetCount: number;
  rewardXp: number;
  rewardBadge: string;
  currentProgress: number;
  completed: boolean;
}

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}
