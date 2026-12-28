import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IReminderJob extends Document {
  sessionId: Types.ObjectId;
  userId: Types.ObjectId;
  kind: '24H_BEFORE' | '15M_BEFORE';
  runAt: Date;
  status: 'PENDING' | 'SENT' | 'CANCELLED' | 'FAILED';
  attempts: number;
  sentAt?: Date;
}

const reminderJobSchema = new Schema<IReminderJob>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: 'Session', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: ['24H_BEFORE', '15M_BEFORE'], required: true },
    runAt: { type: Date, required: true },
    status: { type: String, enum: ['PENDING', 'SENT', 'CANCELLED', 'FAILED'], default: 'PENDING' },
    attempts: { type: Number, default: 0 },
    sentAt: { type: Date },
  },
  { timestamps: true }
);

reminderJobSchema.index({ status: 1, runAt: 1 });

export const ReminderJob = mongoose.model<IReminderJob>('ReminderJob', reminderJobSchema);
