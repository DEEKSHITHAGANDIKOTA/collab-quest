import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IQuest extends Document {
  code: string;
  title: string;
  description: string;
  targetType: 'TEACH' | 'LEARN' | 'TOTAL_SESSIONS';
  targetCount: number;
  rewardXp: number;
  rewardBadge: string;
}

const questSchema = new Schema<IQuest>({
  code: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  targetType: { type: String, enum: ['TEACH', 'LEARN', 'TOTAL_SESSIONS'], required: true },
  targetCount: { type: Number, required: true, min: 1 },
  rewardXp: { type: Number, required: true, min: 10 },
  rewardBadge: { type: String, required: true },
});

export const Quest = mongoose.model<IQuest>('Quest', questSchema);

export interface IReview extends Document {
  sessionId: Types.ObjectId;
  reviewerId: Types.ObjectId;
  revieweeId: Types.ObjectId;
  rating: number;
  endorsedSkill?: string;
  comment: string;
  createdAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: 'Session', required: true },
    reviewerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    revieweeId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    endorsedSkill: { type: String },
    comment: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

reviewSchema.index({ sessionId: 1, reviewerId: 1 }, { unique: true });
export const Review = mongoose.model<IReview>('Review', reviewSchema);

export interface INotification extends Document {
  userId: Types.ObjectId;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
