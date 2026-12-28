import mongoose, { Schema, Document } from 'mongoose';

export interface ISkillItem {
  name: string;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  endorsements: number;
}

export interface IAvailabilitySlot {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  startHour: number; // 0-23
  endHour: number;   // 1-24
}

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  bio: string;
  timezone: string;
  skillsOffered: ISkillItem[];
  skillsWanted: string[];
  availability: IAvailabilitySlot[];
  credits: number;
  xp: number;
  streakWeeks: number;
  badges: string[];
  sessionsTaught: number;
  sessionsLearned: number;
  avgRating: number;
  totalReviews: number;
  refreshTokenHashes: string[];
  createdAt: Date;
  updatedAt: Date;
}

const skillSchema = new Schema<ISkillItem>(
  {
    name: { type: String, required: true, trim: true },
    level: { type: String, enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'], default: 'INTERMEDIATE' },
    endorsements: { type: Number, default: 0 },
  },
  { _id: false }
);

const availabilitySchema = new Schema<IAvailabilitySlot>(
  {
    day: { type: String, enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], required: true },
    startHour: { type: Number, min: 0, max: 23, required: true },
    endHour: { type: Number, min: 1, max: 24, required: true },
  },
  { _id: false }
);

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    bio: { type: String, default: '' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    skillsOffered: { type: [skillSchema], default: [] },
    skillsWanted: { type: [String], default: [] },
    availability: {
      type: [availabilitySchema],
      default: [
        { day: 'Sat', startHour: 10, endHour: 18 },
        { day: 'Sun', startHour: 10, endHour: 18 },
      ],
    },
    credits: { type: Number, default: 3, min: 0 },
    xp: { type: Number, default: 50, min: 0 },
    streakWeeks: { type: Number, default: 1, min: 0 },
    badges: { type: [String], default: ['Early Explorer'] },
    sessionsTaught: { type: Number, default: 0 },
    sessionsLearned: { type: Number, default: 0 },
    avgRating: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
    refreshTokenHashes: { type: [String], default: [] },
  },
  { timestamps: true }
);

userSchema.index({ 'skillsOffered.name': 1 });
userSchema.index({ skillsWanted: 1 });
userSchema.index({ xp: -1, avgRating: -1 });
userSchema.index({ name: 'text', bio: 'text', 'skillsOffered.name': 'text', skillsWanted: 'text' });

export const User = mongoose.model<IUser>('User', userSchema);
