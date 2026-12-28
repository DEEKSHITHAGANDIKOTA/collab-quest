import mongoose, { Schema, Document, Types } from 'mongoose';

export type SessionStatus = 'REQUESTED' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface ISession extends Document {
  mentorId: Types.ObjectId;
  learnerId: Types.ObjectId;
  skillTopic: string;
  title: string;
  scheduledStart: Date;
  scheduledEnd: Date;
  creditsCost: number;
  status: SessionStatus;
  meetingLink: string;
  sharedNotes: string;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    mentorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    learnerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    skillTopic: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    scheduledStart: { type: Date, required: true },
    scheduledEnd: { type: Date, required: true },
    creditsCost: { type: Number, default: 1, min: 1 },
    status: {
      type: String,
      enum: ['REQUESTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
      default: 'CONFIRMED',
    },
    meetingLink: { type: String, required: true },
    sharedNotes: { type: String, default: '# Session Notes\n- Goals for today:\n- Key takeaways:\n' },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

sessionSchema.index({ mentorId: 1, scheduledStart: 1, scheduledEnd: 1 });
sessionSchema.index({ learnerId: 1, scheduledStart: 1 });

export const Session = mongoose.model<ISession>('Session', sessionSchema);
